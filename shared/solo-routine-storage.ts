import { z } from "zod";
import type { RoutineRecord } from "./rutinapro";

export const SOLO_ROUTINES_STORAGE_KEY = "rutinapro.solo-routines.v1";
export const SOLO_SESSIONS_STORAGE_KEY = "rutinapro.solo-sessions.v1";

const movementPatternSchema = z.enum(["empuje", "tirón", "bisagra", "sentadilla", "core", "aislamiento", "cardio", "carga"]);
const savedExerciseSchema = z.object({
  exerciseSlug: z.string(),
  name: z.string(),
  primaryMuscle: z.string(),
  movementPattern: movementPatternSchema,
  sets: z.number().int().positive(),
  reps: z.string(),
  restSeconds: z.number().int().nonnegative(),
});
const savedDaySchema = z.object({
  id: z.string(),
  name: z.string(),
  focus: z.string(),
  warmup: z.string(),
  exercises: z.array(savedExerciseSchema),
  cooldown: z.string(),
});

export const savedSoloRoutineSchema = z.object({
  id: z.string(),
  split: z.string(),
  generatedAt: z.string().datetime(),
  days: z.array(savedDaySchema),
  progression: z.array(z.object({
    week: z.number().int().positive(),
    focus: z.string(),
    guidance: z.string(),
  })),
});

export const completedSoloSessionSchema = z.object({
  id: z.string(),
  routineId: z.string(),
  dayId: z.string(),
  dayName: z.string(),
  completedAt: z.string().datetime(),
});

export type SavedSoloRoutine = z.infer<typeof savedSoloRoutineSchema>;
export type CompletedSoloSession = z.infer<typeof completedSoloSessionSchema>;
export type RoutineStorage = Pick<Storage, "getItem" | "setItem">;

export function toSavedSoloRoutine(routine: RoutineRecord | SavedSoloRoutine): SavedSoloRoutine {
  return savedSoloRoutineSchema.parse({
    id: routine.id,
    split: routine.split,
    generatedAt: routine.generatedAt,
    days: routine.days.map(day => ({
      id: day.id,
      name: day.name,
      focus: day.focus,
      warmup: day.warmup,
      exercises: day.exercises.map(exercise => ({
        exerciseSlug: exercise.exerciseSlug,
        name: exercise.name,
        primaryMuscle: exercise.primaryMuscle,
        movementPattern: exercise.movementPattern,
        sets: exercise.sets,
        reps: exercise.reps,
        restSeconds: exercise.restSeconds,
      })),
      cooldown: day.cooldown,
    })),
    progression: routine.progression.map(week => ({
      week: week.week,
      focus: week.focus,
      guidance: week.guidance,
    })),
  });
}

export function loadSavedSoloRoutines(storage: RoutineStorage): SavedSoloRoutine[] {
  const serialized = storage.getItem(SOLO_ROUTINES_STORAGE_KEY);
  if (serialized === null) return [];
  return z.array(savedSoloRoutineSchema).parse(JSON.parse(serialized));
}

function writeSoloRoutine(storage: RoutineStorage, routine: SavedSoloRoutine, existing: SavedSoloRoutine[]): SavedSoloRoutine[] {
  const next = [routine, ...existing.filter(item => item.id !== routine.id)];
  storage.setItem(SOLO_ROUTINES_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function saveSoloRoutine(storage: RoutineStorage, routine: RoutineRecord | SavedSoloRoutine): SavedSoloRoutine[] {
  const saved = toSavedSoloRoutine(routine);
  return writeSoloRoutine(storage, saved, loadSavedSoloRoutines(storage));
}

export function saveRoutineEditIfAlreadyStored(storage: RoutineStorage, routine: SavedSoloRoutine): SavedSoloRoutine[] | null {
  const existing = loadSavedSoloRoutines(storage);
  if (!existing.some(item => item.id === routine.id)) return null;
  return writeSoloRoutine(storage, routine, existing);
}

export function deleteSoloRoutine(storage: RoutineStorage, routineId: string): SavedSoloRoutine[] {
  const next = loadSavedSoloRoutines(storage).filter(item => item.id !== routineId);
  storage.setItem(SOLO_ROUTINES_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function loadCompletedSoloSessions(storage: RoutineStorage): CompletedSoloSession[] {
  const serialized = storage.getItem(SOLO_SESSIONS_STORAGE_KEY);
  if (serialized === null) return [];
  return z.array(completedSoloSessionSchema).parse(JSON.parse(serialized));
}

export function recordCompletedSoloSession(storage: RoutineStorage, session: CompletedSoloSession): CompletedSoloSession[] {
  const completed = completedSoloSessionSchema.parse(session);
  const next = [completed, ...loadCompletedSoloSessions(storage).filter(item => item.id !== completed.id)];
  storage.setItem(SOLO_SESSIONS_STORAGE_KEY, JSON.stringify(next));
  return next;
}
