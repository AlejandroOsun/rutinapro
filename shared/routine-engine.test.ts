import { describe, expect, it } from "vitest";
import { EXERCISE_CATALOG } from "./exercises";
import { generateRoutine, getCompatibleAlternatives, isExerciseAllowed, replaceDay } from "./routine-engine";
import type { ClientProfile, ExerciseRecord } from "./rutinapro";

const profile: ClientProfile = {
  id: "client", trainerId: 1, name: "Prueba", goal: "salud general",
  level: "principiante", daysPerWeek: 3, sessionMinutes: 60,
  equipment: ["peso corporal", "mancuernas"], limitations: [], avoidExercises: [],
  notes: "", createdAt: "2026-01-01", updatedAt: "2026-01-01",
};

const exercise = (overrides: Partial<ExerciseRecord> = {}): ExerciseRecord => ({
  slug: "press-inclinado", name: "Press inclinado", primaryMuscle: "Pecho",
  secondaryMuscles: [], movementPattern: "empuje", equipment: ["mancuernas"],
  level: "principiante", contraindications: ["hombro"], description: "", active: true,
  ...overrides,
});

describe("compatibilidad del ejercicio", () => {
  it("rechaza ejercicios inactivos, de nivel superior o sin material", () => {
    expect(isExerciseAllowed(exercise({ active: false }), profile)).toBe(false);
    expect(isExerciseAllowed(exercise({ level: "avanzado" }), profile)).toBe(false);
    expect(isExerciseAllowed(exercise({ equipment: ["barra"] }), profile)).toBe(false);
  });

  it("normaliza restricciones y omite entradas vacías", () => {
    expect(isExerciseAllowed(exercise(), { ...profile, limitations: [" HÓMBRO "] })).toBe(false);
    expect(isExerciseAllowed(exercise(), { ...profile, limitations: ["", "  "] })).toBe(true);
  });

  it("reconoce nombres y slugs prohibidos", () => {
    expect(isExerciseAllowed(exercise(), { ...profile, avoidExercises: ["PRESS INCLINADO"] })).toBe(false);
    expect(isExerciseAllowed(exercise(), { ...profile, avoidExercises: ["press-inclinado"] })).toBe(false);
  });

  it("limita las sustituciones al patrón, músculo y perfil compatibles", () => {
    const client = { ...profile, limitations: ["hombro"], equipment: ["mancuernas"] as ClientProfile["equipment"] };
    const compatible = exercise({ slug: "press-mancuernas", name: "Press con mancuernas", contraindications: ["rodilla"] });
    const library = [
      compatible,
      exercise({ slug: "press-barra", equipment: ["barra"], contraindications: ["rodilla"] }),
      exercise({ slug: "press-hombro", primaryMuscle: "Hombros", contraindications: ["rodilla"] }),
      exercise({ slug: "curl-biceps", primaryMuscle: "Bíceps", movementPattern: "aislamiento", contraindications: [] }),
    ];

    expect(getCompatibleAlternatives(exercise(), client, library)).toEqual([compatible]);
  });
});

describe("generación y sustitución", () => {
  it("genera una propuesta desde el catálogo compartido respetando el perfil", () => {
    const client = { ...profile, equipment: ["peso corporal"] as const, limitations: ["rodilla"], avoidExercises: ["Plancha frontal"] };
    const routine = generateRoutine(client, EXERCISE_CATALOG);
    const selected = routine.days.flatMap(day => day.exercises.map(item => item.exerciseSlug));

    expect(routine.days).toHaveLength(client.daysPerWeek);
    expect(selected.length).toBeGreaterThan(0);
    expect(selected.every(slug => {
      const source = EXERCISE_CATALOG.find(item => item.slug === slug);
      return source !== undefined && isExerciseAllowed(source, client);
    })).toBe(true);
    expect(selected).not.toContain("plancha-frontal");
  });

  it("excluye ejercicios prohibidos incluso al usar alternativas", () => {
    const library = [exercise(), exercise({ slug: "plancha", name: "Plancha", movementPattern: "core" })];
    const client = { ...profile, avoidExercises: ["press-inclinado"] };
    const routine = generateRoutine(client, library, "Full body", -1);
    const slugs = routine.days.flatMap(day => day.exercises.map(item => item.exerciseSlug));
    expect(slugs).not.toContain("press-inclinado");
    expect(slugs).toContain("plancha");
  });

  it("deja sesiones vacías cuando no hay opciones compatibles", () => {
    const routine = generateRoutine({ ...profile, avoidExercises: ["Press inclinado"] }, [exercise()]);
    expect(routine.days.every(day => day.exercises.length === 0)).toBe(true);
  });

  it("conserva la rutina si el día solicitado no existe", () => {
    const routine = generateRoutine(profile, [exercise()]);
    expect(replaceDay(routine, profile, [exercise()], "inexistente", 0)).toBe(routine);
  });

  it("incrementa la versión y conserva el identificador del día sustituido", () => {
    const routine = generateRoutine(profile, [exercise()]);
    const updated = replaceDay(routine, profile, [exercise()], routine.days[0].id, 1);
    expect(updated.version).toBe(routine.version + 1);
    expect(updated.days[0].id).toBe(routine.days[0].id);
    expect(updated.days.slice(1)).toEqual(routine.days.slice(1));
  });
});
