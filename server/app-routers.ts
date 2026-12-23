import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { brandSettings, exercises, staffAccounts, staffSessions, trainerWorkspaces } from "../drizzle/schema";
import { EMPTY_WORKSPACE, type ExerciseRecord, type WorkspaceData } from "../shared/rutinapro";
import { isExerciseAllowed } from "../shared/routine-engine";
import { clearStaffCookie, createStaffSession, hashPassword, verifyPassword } from "./staff-auth";
import { getDb } from "./db";
import { publicProcedure, router, staffAdminProcedure, staffMutationProcedure, staffProcedure, staffSessionProcedure } from "./_core/trpc";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const publicStaff = (staff: { id: number; email: string; name: string; role: string; mustChangePassword: boolean }) => ({ id: staff.id, email: staff.email, name: staff.name, role: staff.role, mustChangePassword: staff.mustChangePassword });
const empty = (): WorkspaceData => structuredClone(EMPTY_WORKSPACE);
const readPayload = (payload: unknown): WorkspaceData => typeof payload === "string" ? JSON.parse(payload) : payload as WorkspaceData;
const createTempPassword = () => randomBytes(15).toString("base64url");
const exerciseInput = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().min(2).max(190), name: z.string().min(2).max(190), primaryMuscle: z.string().min(2).max(64),
  secondaryMuscles: z.array(z.string().max(64)).max(12), movementPattern: z.enum(["empuje", "tirón", "bisagra", "sentadilla", "core", "aislamiento", "cardio", "carga"]),
  equipment: z.array(z.enum(["máquinas", "mancuernas", "barra", "poleas", "kettlebells", "peso corporal", "cardio"])).min(1),
  level: z.enum(["principiante", "intermedio", "avanzado"]), contraindications: z.array(z.string().max(64)).max(20), description: z.string().min(5).max(2000), videoUrl: z.string().url().max(600).optional().or(z.literal("")),
});
const goalSchema = z.enum(["pérdida de grasa", "hipertrofia", "fuerza", "resistencia", "salud general", "rehabilitación suave"]);
const levelSchema = z.enum(["principiante", "intermedio", "avanzado"]);
const equipmentSchema = z.enum(["máquinas", "mancuernas", "barra", "poleas", "kettlebells", "peso corporal", "cardio"]);
const movementSchema = z.enum(["empuje", "tirón", "bisagra", "sentadilla", "core", "aislamiento", "cardio", "carga"]);
const clientSchema = z.object({
  id: z.string().min(1).max(120), trainerId: z.number().int().positive(), name: z.string().trim().min(1).max(120),
  age: z.number().int().min(12).max(110).optional(), sex: z.string().max(40).optional(), heightCm: z.number().min(80).max(250).optional(), weightKg: z.number().min(25).max(350).optional(),
  goal: goalSchema, level: levelSchema, daysPerWeek: z.number().int().min(2).max(6), sessionMinutes: z.union([z.literal(30), z.literal(45), z.literal(60), z.literal(90)]),
  equipment: z.array(equipmentSchema).max(7), limitations: z.array(z.string().min(1).max(64)).max(20), avoidExercises: z.array(z.string().min(1).max(120)).max(50), notes: z.string().max(2000),
  createdAt: z.string().datetime(), updatedAt: z.string().datetime(),
});
const plannedExerciseSchema = z.object({ exerciseSlug: z.string().min(1).max(190), name: z.string().min(1).max(190), primaryMuscle: z.string().min(1).max(64), movementPattern: movementSchema, sets: z.number().int().min(1).max(10), reps: z.string().min(1).max(64), restSeconds: z.number().int().min(0).max(600), note: z.string().max(500) });
const trainingDaySchema = z.object({ id: z.string().min(1).max(120), name: z.string().min(1).max(120), focus: z.string().max(240), warmup: z.string().max(1000), exercises: z.array(plannedExerciseSchema).max(20), cooldown: z.string().max(1000) });
const routineSchema = z.object({ id: z.string().min(1).max(120), groupId: z.string().min(1).max(120).optional(), clientId: z.string().min(1).max(120), title: z.string().min(1).max(190), split: z.string().min(1).max(100), goal: goalSchema, generatedAt: z.string().datetime(), version: z.number().int().min(1).max(10000), days: z.array(trainingDaySchema).min(1).max(6), progression: z.array(z.object({ week: z.number().int().min(1).max(4), focus: z.string().max(240), guidance: z.string().max(1000) })).length(4), reviewed: z.boolean() });
const templateSchema = z.object({ id: z.string().min(1).max(120), name: z.string().min(1).max(190), createdAt: z.string().datetime(), days: z.array(trainingDaySchema).min(1).max(6), split: z.string().min(1).max(100) });
const workspacePayloadSchema = z.object({ clients: z.array(clientSchema).max(500), routines: z.array(routineSchema).max(1000), templates: z.array(templateSchema).max(250) });

export const sessionRouter = router({
  me: publicProcedure.query(({ ctx }) => ctx.staff ? { staff: publicStaff(ctx.staff), csrfToken: ctx.staff.csrfToken } : { staff: null, csrfToken: null }),
  login: publicProcedure.input(z.object({ email: z.string().email().max(320), password: z.string().min(1).max(200) })).mutation(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "La base de datos no está disponible." });
    const account = (await db.select().from(staffAccounts).where(eq(staffAccounts.email, input.email.trim().toLowerCase())).limit(1))[0];
    const passwordOk = account ? await verifyPassword(input.password, account.passwordHash) : false;
    if (!account || !account.active || !passwordOk) throw new TRPCError({ code: "UNAUTHORIZED", message: "Email o contraseña incorrectos." });
    await db.delete(staffSessions).where(eq(staffSessions.staffId, account.id));
    const csrfToken = await createStaffSession(account.id, ctx.res);
    return { staff: publicStaff(account), csrfToken };
  }),
  logout: staffMutationProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (db) await db.delete(staffSessions).where(eq(staffSessions.tokenHash, ctx.staff.sessionHash));
    clearStaffCookie(ctx.res);
    return { success: true };
  }),
  changePassword: staffMutationProcedure.input(z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(12).max(200) })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const account = (await db.select().from(staffAccounts).where(eq(staffAccounts.id, ctx.staff.id)).limit(1))[0];
    if (!account || !await verifyPassword(input.currentPassword, account.passwordHash)) throw new TRPCError({ code: "UNAUTHORIZED", message: "La contraseña actual no coincide." });
    await db.update(staffAccounts).set({ passwordHash: await hashPassword(input.newPassword), mustChangePassword: false }).where(eq(staffAccounts.id, account.id));
    return { success: true };
  }),
});

export const workspaceRouter = router({
  get: staffProcedure.query(async ({ ctx }) => {
    if (ctx.staff.role !== "trainer") return empty();
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de datos no disponible." });
    const row = (await db.select().from(trainerWorkspaces).where(eq(trainerWorkspaces.staffId, ctx.staff.id)).limit(1))[0];
    return row ? readPayload(row.payload) : empty();
  }),
  save: staffProcedure.input(z.object({ payload: workspacePayloadSchema })).mutation(async ({ ctx, input }) => {
    if (ctx.staff.role !== "trainer") throw new TRPCError({ code: "FORBIDDEN", message: "Solo los entrenadores gestionan sus propias fichas." });
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de datos no disponible." });
    const raw = input.payload;
    if (JSON.stringify(raw).length > 1_500_000) throw new TRPCError({ code: "BAD_REQUEST", message: "Los datos de la ficha superan el límite permitido." });
    const previousRow = (await db.select({ id: trainerWorkspaces.id, payload: trainerWorkspaces.payload }).from(trainerWorkspaces).where(eq(trainerWorkspaces.staffId, ctx.staff.id)).limit(1))[0];
    const previousWorkspace = previousRow ? readPayload(previousRow.payload) : empty();
    const previousByGroup = new Map<string, WorkspaceData["routines"]>();
    for (const prior of previousWorkspace.routines) {
      const groupId = prior.groupId ?? prior.id;
      previousByGroup.set(groupId, [...(previousByGroup.get(groupId) ?? []), prior]);
    }
    const clientIds = new Set(raw.clients.map(client => client.id));
    if (raw.clients.length > 500 || raw.routines.length > 1000 || raw.templates.length > 250) throw new TRPCError({ code: "BAD_REQUEST", message: "Se ha superado el límite de elementos." });
    if (new Set(raw.routines.map(routine => routine.id)).size !== raw.routines.length) throw new TRPCError({ code: "BAD_REQUEST", message: "Cada versión de rutina debe tener un identificador propio." });
    if (raw.routines.some(routine => !clientIds.has(routine.clientId))) throw new TRPCError({ code: "BAD_REQUEST", message: "La rutina debe pertenecer a un cliente de tu espacio." });
    const catalog = await db.select().from(exercises);
    const exercisesBySlug = new Map(catalog.map(item => [item.slug, item]));
    const clientsById = new Map(raw.clients.map(client => [client.id, client]));
    for (const routine of raw.routines) {
      const client = clientsById.get(routine.clientId);
      if (!client || !Array.isArray(routine.days)) throw new TRPCError({ code: "BAD_REQUEST", message: "La rutina no tiene una ficha de cliente válida." });
      const groupId = routine.groupId ?? routine.id;
      const priorVersions = previousByGroup.get(groupId) ?? [];
      const unchangedHistoricalRecord = previousWorkspace.routines.some(prior => prior.id === routine.id && JSON.stringify(prior) === JSON.stringify(routine));
      if (unchangedHistoricalRecord) continue;
      const previouslyUsed = new Set(priorVersions.flatMap(prior => prior.days.flatMap(day => day.exercises.map(item => item.exerciseSlug))));
      for (const day of routine.days) for (const planned of day.exercises ?? []) {
        const source = exercisesBySlug.get(planned.exerciseSlug);
        if (!source || !isExerciseAllowed(source as unknown as ExerciseRecord, client, { allowInactive: previouslyUsed.has(planned.exerciseSlug) })) throw new TRPCError({ code: "BAD_REQUEST", message: `Ejercicio no compatible con la ficha: ${planned.name}.` });
        if (!Number.isInteger(planned.sets) || planned.sets < 1 || planned.sets > 10 || !Number.isInteger(planned.restSeconds) || planned.restSeconds < 0 || planned.restSeconds > 600 || typeof planned.reps !== "string" || planned.reps.length > 64 || typeof planned.note !== "string" || planned.note.length > 500) throw new TRPCError({ code: "BAD_REQUEST", message: "Revisa series, repeticiones, descanso y nota técnica." });
      }
    }
    const payload: WorkspaceData = {
      clients: raw.clients.map(client => ({ ...client, trainerId: ctx.staff.id })),
      routines: raw.routines,
      templates: raw.templates,
    };
    if (previousRow) await db.update(trainerWorkspaces).set({ payload }).where(eq(trainerWorkspaces.staffId, ctx.staff.id));
    else await db.insert(trainerWorkspaces).values({ staffId: ctx.staff.id, payload });
    return { saved: true, updatedAt: new Date().toISOString() };
  }),
});

export const exerciseRouter = router({
  list: staffProcedure.input(z.object({ includeInactive: z.boolean().optional() }).optional()).query(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const query = input?.includeInactive && ctx.staff.role === "admin" ? db.select().from(exercises) : db.select().from(exercises).where(eq(exercises.active, true));
    return await query.orderBy(exercises.primaryMuscle, exercises.name);
  }),
  save: staffAdminProcedure.input(exerciseInput).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const { id, ...fields } = input;
    const values = { ...fields, videoUrl: input.videoUrl || null, active: true };
    if (id) await db.update(exercises).set(values).where(eq(exercises.id, id));
    else {
      const existing = (await db.select({ id: exercises.id }).from(exercises).where(eq(exercises.slug, input.slug)).limit(1))[0];
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "Ya existe un ejercicio con ese nombre." });
      await db.insert(exercises).values(values);
    }
    return { saved: true };
  }),
  setActive: staffAdminProcedure.input(z.object({ slug: z.string().min(1), active: z.boolean() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await db.update(exercises).set({ active: input.active }).where(eq(exercises.slug, input.slug));
    return { success: true };
  }),
});

export const adminRouter = router({
  staff: staffAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const result = await db.select({ id: staffAccounts.id, name: staffAccounts.name, email: staffAccounts.email, role: staffAccounts.role, active: staffAccounts.active, mustChangePassword: staffAccounts.mustChangePassword, createdAt: staffAccounts.createdAt }).from(staffAccounts).orderBy(desc(staffAccounts.createdAt));
    return result;
  }),
  createTrainer: staffAdminProcedure.input(z.object({ name: z.string().min(2).max(160), email: z.string().email().max(320) })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const email = input.email.trim().toLowerCase();
    const existing = (await db.select({ id: staffAccounts.id }).from(staffAccounts).where(eq(staffAccounts.email, email)).limit(1))[0];
    if (existing) throw new TRPCError({ code: "CONFLICT", message: "Ya existe una cuenta con ese email." });
    const temporaryPassword = createTempPassword();
    await db.insert(staffAccounts).values({ email, name: input.name.trim(), role: "trainer", passwordHash: await hashPassword(temporaryPassword), active: true, mustChangePassword: true });
    const created = (await db.select({ id: staffAccounts.id }).from(staffAccounts).where(eq(staffAccounts.email, email)).limit(1))[0];
    if (created) await db.insert(trainerWorkspaces).values({ staffId: created.id, payload: empty() });
    return { email, temporaryPassword };
  }),
  setActive: staffAdminProcedure.input(z.object({ staffId: z.number().int().positive(), active: z.boolean() })).mutation(async ({ ctx, input }) => {
    if (ctx.staff.id === input.staffId && !input.active) throw new TRPCError({ code: "BAD_REQUEST", message: "No puedes desactivar tu propia cuenta." });
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await db.update(staffAccounts).set({ active: input.active }).where(and(eq(staffAccounts.id, input.staffId), eq(staffAccounts.role, "trainer")));
    if (!input.active) await db.delete(staffSessions).where(eq(staffSessions.staffId, input.staffId));
    return { success: true };
  }),
  deleteTrainer: staffAdminProcedure.input(z.object({ staffId: z.number().int().positive() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const target = (await db.select({ id: staffAccounts.id }).from(staffAccounts).where(and(eq(staffAccounts.id, input.staffId), eq(staffAccounts.role, "trainer"))).limit(1))[0];
    if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "No se encontró el entrenador." });
    await db.delete(staffSessions).where(eq(staffSessions.staffId, input.staffId));
    await db.delete(trainerWorkspaces).where(eq(trainerWorkspaces.staffId, input.staffId));
    await db.delete(staffAccounts).where(eq(staffAccounts.id, input.staffId));
    return { deleted: true };
  }),
  resetPassword: staffAdminProcedure.input(z.object({ staffId: z.number().int().positive() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const temporaryPassword = createTempPassword();
    const result = await db.update(staffAccounts).set({ passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true }).where(and(eq(staffAccounts.id, input.staffId), eq(staffAccounts.role, "trainer")));
    await db.delete(staffSessions).where(eq(staffSessions.staffId, input.staffId));
    return { temporaryPassword, result };
  }),
  brand: staffProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const row = (await db.select().from(brandSettings).where(eq(brandSettings.id, 1)).limit(1))[0];
    return row ? { gymName: row.gymName, logoUrl: row.logoUrl ?? "", accentColor: row.accentColor } : { gymName: "Nodo Norte Training", logoUrl: "", accentColor: "#c8f169" };
  }),
  updateBrand: staffAdminProcedure.input(z.object({ gymName: z.string().min(2).max(160), logoUrl: z.string().max(600).optional().or(z.literal("")), accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/) })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const values = { id: 1, gymName: input.gymName.trim(), logoUrl: input.logoUrl || null, accentColor: input.accentColor };
    const existing = (await db.select({ id: brandSettings.id }).from(brandSettings).where(eq(brandSettings.id, 1)).limit(1))[0];
    if (existing) await db.update(brandSettings).set(values).where(eq(brandSettings.id, 1)); else await db.insert(brandSettings).values(values);
    return { saved: true };
  }),
  usage: staffAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const staff = await db.select({ id: staffAccounts.id, name: staffAccounts.name, email: staffAccounts.email, active: staffAccounts.active, role: staffAccounts.role }).from(staffAccounts).where(eq(staffAccounts.role, "trainer"));
    const workspaces = await db.select({ staffId: trainerWorkspaces.staffId, payload: trainerWorkspaces.payload }).from(trainerWorkspaces);
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return { trainers: staff.map(person => {
      const payload = workspaces.find(item => item.staffId === person.id);
      const data = payload ? readPayload(payload.payload) : empty();
      const routinesTotal = new Set(data.routines.map(routine => routine.groupId ?? routine.id)).size;
      const routinesThisMonth = new Set(data.routines.filter(routine => routine.generatedAt.startsWith(monthKey)).map(routine => routine.groupId ?? routine.id)).size;
      return { ...person, routinesTotal, routinesThisMonth };
    }), month: monthKey };
  }),
});
