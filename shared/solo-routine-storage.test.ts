import { describe, expect, it } from "vitest";
import { EXERCISE_CATALOG } from "./exercises";
import { generateRoutine } from "./routine-engine";
import {
  deleteSoloRoutine,
  loadCompletedSoloSessions,
  loadSavedSoloRoutines,
  recordCompletedSoloSession,
  saveRoutineEditIfAlreadyStored,
  saveSoloRoutine,
  SOLO_ROUTINES_STORAGE_KEY,
  SOLO_SESSIONS_STORAGE_KEY,
  toSavedSoloRoutine,
} from "./solo-routine-storage";
import type { ClientProfile } from "./rutinapro";

const profile: ClientProfile = {
  id: "perfil-privado",
  trainerId: 0,
  name: "Nombre privado",
  goal: "rehabilitación suave",
  level: "principiante",
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: ["peso corporal", "mancuernas"],
  limitations: ["limitación física privada"],
  avoidExercises: ["ejercicio privado"],
  notes: "dato clínico privado",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    getValue: (key: string) => values.get(key),
  };
}

describe("almacenamiento de rutinas personales", () => {
  it("persiste solo los datos necesarios de la rutina y omite el perfil privado", () => {
    const storage = createMemoryStorage();
    const routine = generateRoutine(profile, EXERCISE_CATALOG);

    saveSoloRoutine(storage, routine);

    const serialized = storage.getValue(SOLO_ROUTINES_STORAGE_KEY) ?? "";
    expect(serialized).not.toContain("clientId");
    expect(serialized).not.toContain("goal");
    expect(serialized).not.toContain("equipment");
    expect(serialized).not.toContain("limitations");
    expect(serialized).not.toContain("avoidExercises");
    expect(serialized).not.toContain(profile.name);
    expect(serialized).not.toContain(profile.limitations[0]);
    expect(serialized).not.toContain(profile.avoidExercises[0]);
    expect(serialized).not.toContain(profile.notes);
    expect(loadSavedSoloRoutines(storage)).toHaveLength(1);
  });

  it("guarda, consulta y elimina una rutina por id", () => {
    const storage = createMemoryStorage();
    const routine = generateRoutine(profile, EXERCISE_CATALOG);

    const saved = saveSoloRoutine(storage, routine);
    expect(saved).toHaveLength(1);
    expect(saveSoloRoutine(storage, routine)).toHaveLength(1);
    expect(loadSavedSoloRoutines(storage)[0].id).toBe(routine.id);
    expect(deleteSoloRoutine(storage, routine.id)).toEqual([]);
    expect(loadSavedSoloRoutines(storage)).toEqual([]);
  });

  it("mantiene la vista previa fuera del almacenamiento hasta pulsar Guardar", () => {
    const storage = createMemoryStorage();
    const preview = toSavedSoloRoutine(generateRoutine(profile, EXERCISE_CATALOG));

    expect(loadSavedSoloRoutines(storage)).toEqual([]);
    expect(saveRoutineEditIfAlreadyStored(storage, preview)).toBeNull();
    expect(loadSavedSoloRoutines(storage)).toEqual([]);

    saveSoloRoutine(storage, preview);
    expect(loadSavedSoloRoutines(storage)).toEqual([preview]);
  });

  it("autoguarda ediciones solo cuando la rutina ya está guardada", () => {
    const storage = createMemoryStorage();
    const preview = toSavedSoloRoutine(generateRoutine(profile, EXERCISE_CATALOG));
    const exercise = preview.days[0].exercises[0];
    const edited = {
      ...preview,
      days: preview.days.map((day, dayIndex) => dayIndex === 0 ? {
        ...day,
        exercises: day.exercises.map((item, index) => index === 0 ? { ...item, sets: item.sets + 1 } : item),
      } : day),
    };

    expect(saveRoutineEditIfAlreadyStored(storage, edited)).toBeNull();
    saveSoloRoutine(storage, preview);

    const savedEdits = saveRoutineEditIfAlreadyStored(storage, edited);
    expect(savedEdits).toHaveLength(1);
    expect(loadSavedSoloRoutines(storage)[0].days[0].exercises[0]).toMatchObject({
      exerciseSlug: exercise.exerciseSlug,
      sets: exercise.sets + 1,
    });
  });

  it("conserva las ediciones de rutina y guarda solo el registro de sesión completada", () => {
    const storage = createMemoryStorage();
    const routine = generateRoutine(profile, EXERCISE_CATALOG);
    const saved = saveSoloRoutine(storage, routine)[0];
    const firstExercise = saved.days[0].exercises[0];
    const edited = {
      ...saved,
      days: saved.days.map((day, index) => index === 0 ? {
        ...day,
        exercises: day.exercises.map((exercise, exerciseIndex) => exerciseIndex === 0
          ? { ...exercise, sets: 5, reps: "6-8", restSeconds: 120 }
          : exercise),
      } : day),
    };

    saveSoloRoutine(storage, edited);
    expect(loadSavedSoloRoutines(storage)[0].days[0].exercises[0]).toMatchObject({
      exerciseSlug: firstExercise.exerciseSlug,
      sets: 5,
      reps: "6-8",
      restSeconds: 120,
    });

    const session = {
      id: "sesion-1",
      routineId: saved.id,
      dayId: saved.days[0].id,
      dayName: saved.days[0].name,
      completedAt: "2026-02-01T10:00:00.000Z",
    };
    recordCompletedSoloSession(storage, session);
    expect(loadCompletedSoloSessions(storage)).toEqual([session]);
    const serialized = storage.getValue(SOLO_SESSIONS_STORAGE_KEY) ?? "";
    expect(serialized).not.toContain("goal");
    expect(serialized).not.toContain("limitations");
    expect(serialized).not.toContain("equipment");
    expect(serialized).not.toContain(profile.notes);
    expect(storage.getValue(SOLO_ROUTINES_STORAGE_KEY)).toContain('"sets":5');
  });
});
