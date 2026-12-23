import type { ClientProfile, ExerciseRecord, Goal, RoutineExercise, RoutineRecord, TrainingDay } from "./rutinapro";

export const SPLITS = ["Automático", "Full body", "Torso / pierna", "Push / pull / legs", "Superior / inferior / full body"] as const;
export type SplitOption = (typeof SPLITS)[number];
export interface GenerationOptions { priorityMuscles?: string[]; volume?: "bajo" | "estándar" | "alto" }

function normalizeExerciseText(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, " ").trim();
}

export function isExerciseAllowed(exercise: ExerciseRecord, profile: ClientProfile, options: { allowInactive?: boolean; allowHigherLevel?: boolean } = {}): boolean {
  if (exercise.active === false && !options.allowInactive) return false;
  const levelRank = { principiante: 0, intermedio: 1, avanzado: 2 };
  if (levelRank[exercise.level] > levelRank[profile.level] && !options.allowHigherLevel) return false;
  const needed = exercise.equipment.filter(item => item !== "peso corporal");
  if (needed.length && !needed.some(item => profile.equipment.includes(item))) return false;
  const restrictions = profile.limitations.map(normalizeExerciseText).filter(Boolean);
  if (exercise.contraindications.map(normalizeExerciseText).filter(Boolean).some(region =>
    restrictions.some(limit => region.includes(limit) || limit.includes(region)))) return false;
  const identifiers = [exercise.name, exercise.slug].map(normalizeExerciseText);
  if (profile.avoidExercises.map(normalizeExerciseText).filter(Boolean).some(name => identifiers.includes(name))) return false;
  return true;
}

export function getCompatibleAlternatives(exercise: Pick<RoutineExercise, "primaryMuscle" | "movementPattern">, profile: ClientProfile, library: ExerciseRecord[]): ExerciseRecord[] {
  return library.filter(item =>
    item.primaryMuscle === exercise.primaryMuscle
    && item.movementPattern === exercise.movementPattern
    && isExerciseAllowed(item, profile)
  );
}

const prescription: Record<Goal, { sets: number; reps: string; rest: number }> = {
  "pérdida de grasa": { sets: 3, reps: "10–15", rest: 75 },
  hipertrofia: { sets: 4, reps: "8–12", rest: 90 },
  fuerza: { sets: 4, reps: "3–5", rest: 180 },
  resistencia: { sets: 3, reps: "15–20", rest: 45 },
  "salud general": { sets: 3, reps: "8–12", rest: 75 },
  "rehabilitación suave": { sets: 2, reps: "10–15 controladas", rest: 60 },
};

function defaultSplit(days: number, level: string): string {
  if (days <= 3) return "Full body";
  if (days === 4) return "Torso / pierna";
  if (days === 5 && level === "principiante") return "Superior / inferior / full body";
  return "Push / pull / legs";
}

function dayFocus(split: string, index: number): { name: string; focus: string; patterns: string[] } {
  const full = [
    { name: "Día A", focus: "Cuerpo completo · énfasis sentadilla", patterns: ["sentadilla", "empuje", "tirón", "bisagra", "core"] },
    { name: "Día B", focus: "Cuerpo completo · énfasis bisagra", patterns: ["bisagra", "tirón", "empuje", "sentadilla", "core"] },
    { name: "Día C", focus: "Cuerpo completo · estabilidad", patterns: ["empuje", "sentadilla", "tirón", "core", "aislamiento"] },
  ];
  if (split === "Full body" || split === "Automático") return full[index % full.length];
  if (split === "Torso / pierna") return index % 2 === 0
    ? { name: `Torso ${Math.floor(index / 2) + 1}`, focus: "Torso equilibrado", patterns: ["empuje", "tirón", "empuje", "tirón", "core"] }
    : { name: `Pierna ${Math.floor(index / 2) + 1}`, focus: "Pierna · sentadilla y bisagra", patterns: ["sentadilla", "bisagra", "sentadilla", "aislamiento", "core"] };
  if (split === "Push / pull / legs") return [
    { name: "Empuje", focus: "Pecho · hombro · tríceps", patterns: ["empuje", "empuje", "empuje", "aislamiento", "core"] },
    { name: "Tirón", focus: "Espalda · bíceps", patterns: ["tirón", "tirón", "tirón", "bisagra", "aislamiento"] },
    { name: "Pierna", focus: "Pierna completa", patterns: ["sentadilla", "bisagra", "sentadilla", "aislamiento", "core"] },
  ][index % 3];
  return [
    { name: "Superior", focus: "Torso equilibrado", patterns: ["empuje", "tirón", "empuje", "tirón", "core"] },
    { name: "Inferior", focus: "Pierna · sentadilla y bisagra", patterns: ["sentadilla", "bisagra", "sentadilla", "aislamiento", "core"] },
    { name: "Full body", focus: "Cuerpo completo", patterns: ["bisagra", "empuje", "sentadilla", "tirón", "core"] },
  ][index % 3];
}

function toRoutineExercise(exercise: ExerciseRecord, profile: ClientProfile, volume: GenerationOptions["volume"] = "estándar"): RoutineExercise {
  const base = prescription[profile.goal];
  const volumeOffset = volume === "alto" ? 1 : volume === "bajo" ? -1 : 0;
  const perExerciseSets = Math.max(2, Math.min(6, (profile.sessionMinutes <= 30 ? base.sets - 1 : base.sets) + volumeOffset));
  return { exerciseSlug: exercise.slug, name: exercise.name, primaryMuscle: exercise.primaryMuscle, movementPattern: exercise.movementPattern, sets: perExerciseSets, reps: base.reps, restSeconds: base.rest, note: "Dejar 2–3 repeticiones en reserva; técnica estable." };
}

export function generateRoutine(profile: ClientProfile, library: ExerciseRecord[], requestedSplit?: string, seed = 0, options: GenerationOptions = {}): RoutineRecord {
  const available = library.filter(exercise => isExerciseAllowed(exercise, profile));
  const split = !requestedSplit || requestedSplit === "Automático" ? defaultSplit(profile.daysPerWeek, profile.level) : requestedSplit;
  const days: TrainingDay[] = [];
  const used = new Set<string>();
  for (let dayIndex = 0; dayIndex < profile.daysPerWeek; dayIndex++) {
    const focus = dayFocus(split, dayIndex);
    const targets = profile.sessionMinutes <= 30 ? focus.patterns.slice(0, 3) : profile.sessionMinutes <= 45 ? focus.patterns.slice(0, 4) : focus.patterns;
    const exercises = targets.flatMap((pattern, position) => {
      const matches = available.filter(item => item.movementPattern === pattern && !used.has(item.slug));
      const fallback = available.filter(item => !used.has(item.slug) && item.movementPattern !== "cardio");
      const priorities = options.priorityMuscles ?? [];
      const prioritize = (items: ExerciseRecord[]) => items.sort((a,b) => {
        const score = (item: ExerciseRecord) => priorities.some(group => item.primaryMuscle === group || item.secondaryMuscles.includes(group)) ? 1 : 0;
        return score(b) - score(a);
      });
      const pool = prioritize(matches.length ? matches : fallback);
      if (!pool.length) return [];
      const selected = pool[((seed + dayIndex * 3 + position) % pool.length + pool.length) % pool.length];
      used.add(selected.slug);
      return [toRoutineExercise(selected, profile, options.volume)];
    });
    days.push({ id: `${Date.now()}-${dayIndex}`, name: focus.name, focus: focus.focus, warmup: "5–8 min de cardio suave + movilidad dinámica según el día.", exercises, cooldown: "3–5 min a ritmo suave y respiración cómoda." });
  }
  const date = new Date();
  const progression = [
    { week: 1, focus: "Base", guidance: "Encontrar una carga cómoda y registrar repeticiones con técnica estable." },
    { week: 2, focus: "Repeticiones", guidance: "Añadir 1 repetición por serie dentro del rango, manteniendo la misma carga." },
    { week: 3, focus: "Carga", guidance: "Si se completó el rango con control, aumentar ligeramente la carga y reiniciar el rango." },
    { week: 4, focus: "Consolidación", guidance: "Mantener la técnica; reducir algo el volumen si hace falta y revisar sensaciones con el entrenador." },
  ];
  const id = `rutina-${Date.now()}-${seed}`;
  return { id, groupId: id, clientId: profile.id, title: `${split} · ${profile.goal}`, split, goal: profile.goal, generatedAt: date.toISOString(), version: 1, days, progression, reviewed: false };
}

export function replaceDay(routine: RoutineRecord, profile: ClientProfile, library: ExerciseRecord[], dayId: string, seed: number): RoutineRecord {
  const dayIndex = routine.days.findIndex(day => day.id === dayId);
  if (dayIndex < 0 || dayIndex >= profile.daysPerWeek) return routine;
  const replacement = generateRoutine(profile, library, routine.split, seed).days[dayIndex];
  if (!replacement) return routine;
  return { ...routine, version: routine.version + 1, generatedAt: new Date().toISOString(), days: routine.days.map(day => day.id === dayId ? { ...replacement, id: day.id, name: day.name } : day) };
}
