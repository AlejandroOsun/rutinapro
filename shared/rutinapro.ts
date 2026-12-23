export type StaffRole = "admin" | "trainer";
export type Goal = "pérdida de grasa" | "hipertrofia" | "fuerza" | "resistencia" | "salud general" | "rehabilitación suave";
export type Level = "principiante" | "intermedio" | "avanzado";
export type Equipment = "máquinas" | "mancuernas" | "barra" | "poleas" | "kettlebells" | "peso corporal" | "cardio";
export type MovementPattern = "empuje" | "tirón" | "bisagra" | "sentadilla" | "core" | "aislamiento" | "cardio" | "carga";

export interface ClientProfile {
  id: string;
  trainerId: number;
  name: string;
  age?: number;
  sex?: string;
  heightCm?: number;
  weightKg?: number;
  goal: Goal;
  level: Level;
  daysPerWeek: number;
  sessionMinutes: 30 | 45 | 60 | 90;
  equipment: Equipment[];
  limitations: string[];
  avoidExercises: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExerciseRecord {
  id?: number;
  slug: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  movementPattern: MovementPattern;
  equipment: Equipment[];
  level: Level;
  contraindications: string[];
  description: string;
  videoUrl?: string | null;
  active?: boolean;
}

export interface RoutineExercise {
  exerciseSlug: string;
  name: string;
  primaryMuscle: string;
  movementPattern: MovementPattern;
  sets: number;
  reps: string;
  restSeconds: number;
  note: string;
}

export interface TrainingDay {
  id: string;
  name: string;
  focus: string;
  warmup: string;
  exercises: RoutineExercise[];
  cooldown: string;
}

export interface RoutineRecord {
  id: string;
  groupId?: string;
  clientId: string;
  title: string;
  split: string;
  goal: Goal;
  generatedAt: string;
  version: number;
  days: TrainingDay[];
  progression: { week: number; focus: string; guidance: string }[];
  reviewed: boolean;
}

export interface RoutineTemplate {
  id: string;
  name: string;
  createdAt: string;
  days: TrainingDay[];
  split: string;
}

export interface WorkspaceData {
  clients: ClientProfile[];
  routines: RoutineRecord[];
  templates: RoutineTemplate[];
}

export interface BrandConfig {
  gymName: string;
  logoUrl: string;
  accentColor: string;
}

export const EMPTY_WORKSPACE: WorkspaceData = { clients: [], routines: [], templates: [] };
