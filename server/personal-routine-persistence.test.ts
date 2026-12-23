import { getTableName } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/mysql-core";
import { describe, expect, it } from "vitest";
import { EXERCISE_CATALOG } from "../shared/exercises";
import { generateRoutine } from "../shared/routine-engine";
import { toSavedSoloRoutine } from "../shared/solo-routine-storage";
import type { ClientProfile } from "../shared/rutinapro";
import {
  personalRoutineDays,
  personalRoutineExercises,
  personalRoutines,
  personalTrainingSessions,
} from "../drizzle/schema";
import { toPersonalRoutineWriteSet } from "./personal-routine-persistence";

const profile: ClientProfile = {
  id: "perfil-sensible",
  trainerId: 0,
  name: "Nombre de demostración",
  goal: "salud general",
  level: "principiante",
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: ["peso corporal", "mancuernas"],
  limitations: ["restricción privada"],
  avoidExercises: ["ejercicio privado"],
  notes: "nota sensible",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

describe("persistencia de rutinas personales en servidor", () => {
  it("define relaciones relacionales para rutinas, días, ejercicios y sesiones", () => {
    expect(getTableConfig(personalRoutines).foreignKeys).toHaveLength(0);
    const dayForeignKey = getTableConfig(personalRoutineDays).foreignKeys[0].reference();
    const exerciseForeignKey = getTableConfig(personalRoutineExercises).foreignKeys[0].reference();
    const sessionForeignKey = getTableConfig(personalTrainingSessions).foreignKeys[0].reference();
    expect(getTableName(dayForeignKey.foreignTable)).toBe("personal_routines");
    expect(getTableName(exerciseForeignKey.foreignTable)).toBe("personal_routine_days");
    expect(getTableName(sessionForeignKey.foreignTable)).toBe("personal_routines");
    expect(sessionForeignKey.columns.map(column => column.name)).toEqual(["ownerId", "routineId"]);
    expect(getTableConfig(personalRoutineDays).indexes).toHaveLength(1);
    expect(getTableConfig(personalRoutineExercises).indexes).toHaveLength(1);
    expect(getTableConfig(personalTrainingSessions).indexes).toHaveLength(2);
  });

  it("serializa las relaciones y excluye datos del perfil", () => {
    const routine = toSavedSoloRoutine(generateRoutine(profile, EXERCISE_CATALOG));
    let id = 0;
    const rows = toPersonalRoutineWriteSet("personal-owner-1", routine, () => `row-${++id}`);
    const dayIds = new Set(rows.days.map(day => day.id));

    expect(rows.routine).toMatchObject({
      id: routine.id,
      ownerId: "personal-owner-1",
      split: routine.split,
    });
    expect(rows.days.every(day => day.routineId === routine.id)).toBe(true);
    expect(rows.exercises.every(exercise => dayIds.has(exercise.dayId))).toBe(true);
    expect(rows.exercises.map(exercise => exercise.position)).toEqual(
      routine.days.flatMap(day => day.exercises.map((_, index) => index)),
    );

    const serialized = JSON.stringify(rows);
    for (const sensitive of ["goal", "level", "equipment", "limitations", "avoidExercises", "notes", profile.name, ...profile.limitations, ...profile.avoidExercises, profile.notes]) {
      expect(serialized).not.toContain(sensitive);
    }
  });

  it("requiere un identificador de propietario antes de crear filas", () => {
    const routine = toSavedSoloRoutine(generateRoutine(profile, EXERCISE_CATALOG));
    expect(() => toPersonalRoutineWriteSet("  ", routine)).toThrow("ownerId is required");
  });
});
