import { relations } from "drizzle-orm";
import {
  personalRoutineDays,
  personalRoutineExercises,
  personalRoutines,
  personalTrainingSessions,
} from "./schema";

export const personalRoutinesRelations = relations(personalRoutines, ({ many }) => ({
  days: many(personalRoutineDays),
  completedSessions: many(personalTrainingSessions),
}));

export const personalRoutineDaysRelations = relations(personalRoutineDays, ({ one, many }) => ({
  routine: one(personalRoutines, {
    fields: [personalRoutineDays.routineId],
    references: [personalRoutines.id],
  }),
  exercises: many(personalRoutineExercises),
}));

export const personalRoutineExercisesRelations = relations(personalRoutineExercises, ({ one }) => ({
  day: one(personalRoutineDays, {
    fields: [personalRoutineExercises.dayId],
    references: [personalRoutineDays.id],
  }),
}));

export const personalTrainingSessionsRelations = relations(personalTrainingSessions, ({ one }) => ({
  routine: one(personalRoutines, {
    fields: [personalTrainingSessions.routineId],
    references: [personalRoutines.id],
  }),
}));
