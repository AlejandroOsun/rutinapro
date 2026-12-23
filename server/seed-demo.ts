import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { brandSettings, exercises, staffAccounts, trainerWorkspaces } from "../drizzle/schema";
import { EXERCISE_CATALOG } from "../shared/exercises";
import { generateRoutine } from "../shared/routine-engine";
import type { ClientProfile, WorkspaceData } from "../shared/rutinapro";
import { getDb } from "./db";
import { hashPassword } from "./staff-auth";

const catalogForSeed = EXERCISE_CATALOG.map(item => ({ ...item, videoUrl: null, active: true }));

async function main() {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_URL no está disponible.");
  const existingExercises = await db.select({ id: exercises.id }).from(exercises).limit(1);
  if (!existingExercises.length) {
    for (let index = 0; index < catalogForSeed.length; index += 40) {
      await db.insert(exercises).values(catalogForSeed.slice(index, index + 40));
    }
  }
  const existingBrand = await db.select({ id: brandSettings.id }).from(brandSettings).where(eq(brandSettings.id, 1)).limit(1);
  if (!existingBrand.length) await db.insert(brandSettings).values({ id: 1, gymName: "Nodo Norte Training", logoUrl: null, accentColor: "#c8f169" });

  const current = await db.select({ id: staffAccounts.id }).from(staffAccounts).limit(1);
  if (current.length) {
    console.log("Ya existen cuentas internas; no se sobrescriben cuentas ni espacios guardados.");
    console.log(`Catálogo activo: ${existingExercises.length ? "presente" : catalogForSeed.length + " ejercicios añadidos"}.`);
    return;
  }
  const temporaryPassword = randomBytes(15).toString("base64url");
  const passwordHash = await hashPassword(temporaryPassword);
  const people = [
    { email: "admin@rutinapro.local", name: "Administración", role: "admin" as const },
    { email: "lucia@rutinapro.local", name: "Lucía Moreno", role: "trainer" as const },
    { email: "marco@rutinapro.local", name: "Marco Vidal", role: "trainer" as const },
  ];
  for (const person of people) await db.insert(staffAccounts).values({ ...person, passwordHash, active: true, mustChangePassword: true });
  const accounts = await db.select({ id: staffAccounts.id, email: staffAccounts.email }).from(staffAccounts);
  const luciaId = accounts.find(person => person.email === "lucia@rutinapro.local")!.id;
  const marcoId = accounts.find(person => person.email === "marco@rutinapro.local")!.id;
  const now = new Date().toISOString();
  const profile = (id: string, trainerId: number, values: Partial<ClientProfile> & Pick<ClientProfile, "name" | "goal" | "level">): ClientProfile => ({
    id, trainerId, goal: values.goal, level: values.level, name: values.name, daysPerWeek: values.daysPerWeek ?? 3, sessionMinutes: values.sessionMinutes ?? 60,
    equipment: values.equipment ?? ["máquinas", "mancuernas", "peso corporal", "cardio"], limitations: values.limitations ?? [], avoidExercises: values.avoidExercises ?? [], notes: values.notes ?? "", createdAt: now, updatedAt: now,
    age: values.age, sex: values.sex, heightCm: values.heightCm, weightKg: values.weightKg,
  });
  const luciaClients: ClientProfile[] = [
    profile("cliente-sonia", luciaId, { name: "Sonia R.", goal: "hipertrofia", level: "intermedio", daysPerWeek: 4, sessionMinutes: 60, equipment: ["máquinas", "mancuernas", "poleas", "cardio"], age: 32, sex: "Mujer", limitations: ["hombro"] }),
    profile("cliente-alex", luciaId, { name: "Alex M.", goal: "fuerza", level: "principiante", daysPerWeek: 3, sessionMinutes: 45, equipment: ["barra", "mancuernas", "peso corporal"], age: 27, sex: "Hombre" }),
    profile("cliente-mateo", luciaId, { name: "Mateo G.", goal: "pérdida de grasa", level: "intermedio", daysPerWeek: 2, sessionMinutes: 45, equipment: ["máquinas", "cardio", "peso corporal"], age: 41, limitations: ["rodilla"], notes: "Prefiere sesiones de bajo impacto." }),
  ];
  const marcoClients: ClientProfile[] = [
    profile("cliente-clara", marcoId, { name: "Clara P.", goal: "resistencia", level: "principiante", daysPerWeek: 3, sessionMinutes: 45, equipment: ["máquinas", "cardio", "peso corporal"], age: 36 }),
    profile("cliente-nico", marcoId, { name: "Nico L.", goal: "salud general", level: "intermedio", daysPerWeek: 2, sessionMinutes: 30, equipment: ["mancuernas", "peso corporal", "cardio"], limitations: ["espalda baja"] }),
  ];
  const makeWorkspace = (clients: ClientProfile[], targets: number[]): WorkspaceData => ({
    clients,
    routines: targets.map((index, n) => { const id = `rutina-muestra-${clients[index].id}`; return { ...generateRoutine(clients[index], catalogForSeed, undefined, n + 1), id, groupId: id, version: 1, generatedAt: new Date(Date.now() - n * 7 * 86400000).toISOString() }; }),
    templates: [],
  });
  await db.insert(trainerWorkspaces).values([
    { staffId: luciaId, payload: makeWorkspace(luciaClients, [0, 1]) },
    { staffId: marcoId, payload: makeWorkspace(marcoClients, [0]) },
  ]);
  console.log("Muestra inicial creada: 1 administrador, 2 entrenadores, 5 clientes y 3 rutinas.");
  console.log(`Contraseña temporal única para las tres cuentas: ${temporaryPassword}`);
  console.log("Obligatorio cambiarla al iniciar sesión. La contraseña no se mostrará de nuevo.");
}

main().then(() => process.exit(0)).catch(error => { console.error(error); process.exit(1); });
