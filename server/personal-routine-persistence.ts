import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import {
  personalRoutineDays,
  personalRoutineExercises,
  personalRoutines,
  personalTrainingSessions,
} from "../drizzle/schema";
import {
  completedSoloSessionSchema,
  savedSoloRoutineSchema,
} from "../shared/solo-routine-storage";
import type { CompletedSoloSession, SavedSoloRoutine } from "../shared/solo-routine-storage";
import { getDb } from "./db";

type Database = NonNullable<Awaited<ReturnType<typeof getDb>>>;
type PersonalRoutineRow = typeof personalRoutines.$inferSelect;

// Persistence primitives only; this module is deliberately not exposed by a router.
export type PersistedPersonalTrainingSession = Omit<CompletedSoloSession, "routineId"> & {
  routineId: string | null;
};

export type PersonalRoutineWriteSet = {
  routine: {
    id: string;
    ownerId: string;
    split: string;
    generatedAt: Date;
    progression: SavedSoloRoutine["progression"];
  };
  days: {
    id: string;
    routineId: string;
    position: number;
    name: string;
    focus: string;
    warmup: string;
    cooldown: string;
  }[];
  exercises: {
    id: string;
    dayId: string;
    position: number;
    exerciseSlug: string;
    name: string;
    primaryMuscle: string;
    movementPattern: SavedSoloRoutine["days"][number]["exercises"][number]["movementPattern"];
    sets: number;
    reps: string;
    restSeconds: number;
  }[];
};

function requireOwnerId(ownerId: string): void {
  if (!ownerId.trim()) throw new Error("Personal routine ownerId is required");
}

async function requireDatabase(): Promise<Database> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db;
}

export function toPersonalRoutineWriteSet(
  ownerId: string,
  input: SavedSoloRoutine,
  createId: () => string = randomUUID,
): PersonalRoutineWriteSet {
  requireOwnerId(ownerId);
  const routine = savedSoloRoutineSchema.parse(input);
  const days = routine.days.map((day, position) => ({
    id: createId(),
    routineId: routine.id,
    position,
    name: day.name,
    focus: day.focus,
    warmup: day.warmup,
    cooldown: day.cooldown,
  }));
  const exercises = routine.days.flatMap((day, dayIndex) =>
    day.exercises.map((exercise, position) => ({
      id: createId(),
      dayId: days[dayIndex].id,
      position,
      exerciseSlug: exercise.exerciseSlug,
      name: exercise.name,
      primaryMuscle: exercise.primaryMuscle,
      movementPattern: exercise.movementPattern,
      sets: exercise.sets,
      reps: exercise.reps,
      restSeconds: exercise.restSeconds,
    }))
  );

  return {
    routine: {
      id: routine.id,
      ownerId,
      split: routine.split,
      generatedAt: new Date(routine.generatedAt),
      progression: routine.progression,
    },
    days,
    exercises,
  };
}

async function hydrateRoutine(db: Database, row: PersonalRoutineRow): Promise<SavedSoloRoutine> {
  const days = await db.select().from(personalRoutineDays)
    .where(eq(personalRoutineDays.routineId, row.id))
    .orderBy(asc(personalRoutineDays.position));
  const exerciseRows = days.length
    ? await db.select().from(personalRoutineExercises)
      .where(inArray(personalRoutineExercises.dayId, days.map(day => day.id)))
      .orderBy(asc(personalRoutineExercises.position))
    : [];
  return savedSoloRoutineSchema.parse({
    id: row.id,
    split: row.split,
    generatedAt: row.generatedAt.toISOString(),
    days: days.map(day => ({
      id: day.id,
      name: day.name,
      focus: day.focus,
      warmup: day.warmup,
      cooldown: day.cooldown,
      exercises: exerciseRows.filter(exercise => exercise.dayId === day.id).map(exercise => ({
        exerciseSlug: exercise.exerciseSlug,
        name: exercise.name,
        primaryMuscle: exercise.primaryMuscle,
        movementPattern: exercise.movementPattern,
        sets: exercise.sets,
        reps: exercise.reps,
        restSeconds: exercise.restSeconds,
      })),
    })),
    progression: row.progression,
  });
}

export async function savePersonalRoutine(ownerId: string, input: SavedSoloRoutine): Promise<void> {
  const rows = toPersonalRoutineWriteSet(ownerId, input);
  const db = await requireDatabase();
  await db.transaction(async tx => {
    const existing = await tx.select({ id: personalRoutines.id }).from(personalRoutines)
      .where(and(eq(personalRoutines.ownerId, ownerId), eq(personalRoutines.id, rows.routine.id)))
      .limit(1);
    if (existing.length) {
      await tx.update(personalRoutines).set({
        split: rows.routine.split,
        generatedAt: rows.routine.generatedAt,
        progression: rows.routine.progression,
        updatedAt: new Date(),
      }).where(and(eq(personalRoutines.ownerId, ownerId), eq(personalRoutines.id, rows.routine.id)));
      await tx.delete(personalRoutineDays).where(eq(personalRoutineDays.routineId, rows.routine.id));
    } else {
      await tx.insert(personalRoutines).values(rows.routine);
    }
    if (rows.days.length) await tx.insert(personalRoutineDays).values(rows.days);
    if (rows.exercises.length) await tx.insert(personalRoutineExercises).values(rows.exercises);
  });
}

export async function getPersonalRoutine(ownerId: string, routineId: string): Promise<SavedSoloRoutine | undefined> {
  requireOwnerId(ownerId);
  const db = await requireDatabase();
  const row = (await db.select().from(personalRoutines)
    .where(and(eq(personalRoutines.ownerId, ownerId), eq(personalRoutines.id, routineId)))
    .limit(1))[0];
  return row ? hydrateRoutine(db, row) : undefined;
}

export async function listPersonalRoutines(ownerId: string): Promise<SavedSoloRoutine[]> {
  requireOwnerId(ownerId);
  const db = await requireDatabase();
  const rows = await db.select().from(personalRoutines)
    .where(eq(personalRoutines.ownerId, ownerId))
    .orderBy(desc(personalRoutines.generatedAt));
  return Promise.all(rows.map(row => hydrateRoutine(db, row)));
}

export async function deletePersonalRoutine(ownerId: string, routineId: string): Promise<boolean> {
  requireOwnerId(ownerId);
  const db = await requireDatabase();
  return db.transaction(async tx => {
    const existing = await tx.select({ id: personalRoutines.id }).from(personalRoutines)
      .where(and(eq(personalRoutines.ownerId, ownerId), eq(personalRoutines.id, routineId)))
      .limit(1);
    if (!existing.length) return false;
    await tx.update(personalTrainingSessions).set({ routineId: null })
      .where(and(eq(personalTrainingSessions.ownerId, ownerId), eq(personalTrainingSessions.routineId, routineId)));
    await tx.delete(personalRoutineDays).where(eq(personalRoutineDays.routineId, routineId));
    await tx.delete(personalRoutines)
      .where(and(eq(personalRoutines.ownerId, ownerId), eq(personalRoutines.id, routineId)));
    return true;
  });
}

export async function recordPersonalTrainingSession(ownerId: string, input: CompletedSoloSession): Promise<void> {
  requireOwnerId(ownerId);
  const session = completedSoloSessionSchema.parse(input);
  const db = await requireDatabase();
  const routine = (await db.select({ id: personalRoutines.id }).from(personalRoutines)
    .where(and(eq(personalRoutines.ownerId, ownerId), eq(personalRoutines.id, session.routineId)))
    .limit(1))[0];
  if (!routine) throw new Error("Personal routine does not belong to this owner");
  const day = (await db.select({ id: personalRoutineDays.id }).from(personalRoutineDays)
    .where(and(eq(personalRoutineDays.routineId, routine.id), eq(personalRoutineDays.id, session.dayId)))
    .limit(1))[0];
  if (!day) throw new Error("Completed session day does not belong to this routine");
  await db.insert(personalTrainingSessions).values({
    id: session.id,
    ownerId,
    routineId: session.routineId,
    dayId: session.dayId,
    dayName: session.dayName,
    completedAt: new Date(session.completedAt),
  });
}

export async function listPersonalTrainingSessions(ownerId: string): Promise<PersistedPersonalTrainingSession[]> {
  requireOwnerId(ownerId);
  const db = await requireDatabase();
  const rows = await db.select().from(personalTrainingSessions)
    .where(eq(personalTrainingSessions.ownerId, ownerId))
    .orderBy(desc(personalTrainingSessions.completedAt));
  return rows.map(row => ({
    id: row.id,
    routineId: row.routineId,
    dayId: row.dayId,
    dayName: row.dayName,
    completedAt: row.completedAt.toISOString(),
  }));
}
