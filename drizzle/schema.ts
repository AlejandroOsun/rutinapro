import {
  boolean,
  foreignKey,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import type { WorkspaceData } from "../shared/rutinapro";

/** Legacy platform-user table retained by the starter; RutinaPro uses staffAccounts. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const staffAccounts = mysqlTable("staff_accounts", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  role: mysqlEnum("role", ["admin", "trainer"]).default("trainer").notNull(),
  passwordHash: varchar("passwordHash", { length: 180 }).notNull(),
  active: boolean("active").default(true).notNull(),
  mustChangePassword: boolean("mustChangePassword").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const staffSessions = mysqlTable("staff_sessions", {
  id: int("id").autoincrement().primaryKey(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  staffId: int("staffId").notNull(),
  csrfToken: varchar("csrfToken", { length: 64 }).notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const trainerWorkspaces = mysqlTable("trainer_workspaces", {
  id: int("id").autoincrement().primaryKey(),
  staffId: int("staffId").notNull().unique(),
  payload: json("payload").$type<WorkspaceData>().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const exercises = mysqlTable("exercises", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 190 }).notNull().unique(),
  name: varchar("name", { length: 190 }).notNull(),
  primaryMuscle: varchar("primaryMuscle", { length: 64 }).notNull(),
  secondaryMuscles: json("secondaryMuscles").$type<string[]>().notNull(),
  movementPattern: varchar("movementPattern", { length: 32 }).notNull(),
  equipment: json("equipment").$type<string[]>().notNull(),
  level: mysqlEnum("level", ["principiante", "intermedio", "avanzado"]).default("principiante").notNull(),
  contraindications: json("contraindications").$type<string[]>().notNull(),
  description: text("description").notNull(),
  videoUrl: varchar("videoUrl", { length: 600 }),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const brandSettings = mysqlTable("brand_settings", {
  id: int("id").primaryKey(),
  gymName: varchar("gymName", { length: 160 }).notNull(),
  logoUrl: varchar("logoUrl", { length: 600 }),
  accentColor: varchar("accentColor", { length: 16 }).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ownerId is a future personal-account scope, intentionally unrelated to trainer/staff identities.
export const personalRoutines = mysqlTable("personal_routines", {
  id: varchar("id", { length: 100 }).primaryKey(),
  ownerId: varchar("ownerId", { length: 190 }).notNull(),
  split: varchar("split", { length: 80 }).notNull(),
  generatedAt: timestamp("generatedAt").notNull(),
  progression: json("progression").$type<{ week: number; focus: string; guidance: string }[]>().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  ownerGeneratedAtIndex: index("personal_routines_owner_generated_at_idx").on(table.ownerId, table.generatedAt),
  ownerIdUnique: uniqueIndex("personal_routines_owner_id_unique").on(table.ownerId, table.id),
}));

export const personalRoutineDays = mysqlTable("personal_routine_days", {
  id: varchar("id", { length: 64 }).primaryKey(),
  routineId: varchar("routineId", { length: 100 }).notNull().references(() => personalRoutines.id, { onDelete: "cascade" }),
  position: int("position").notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  focus: varchar("focus", { length: 255 }).notNull(),
  warmup: text("warmup").notNull(),
  cooldown: text("cooldown").notNull(),
}, table => ({
  routinePositionUnique: uniqueIndex("personal_routine_days_routine_position_unique").on(table.routineId, table.position),
}));

export const personalRoutineExercises = mysqlTable("personal_routine_exercises", {
  id: varchar("id", { length: 64 }).primaryKey(),
  dayId: varchar("dayId", { length: 64 }).notNull().references(() => personalRoutineDays.id, { onDelete: "cascade" }),
  position: int("position").notNull(),
  exerciseSlug: varchar("exerciseSlug", { length: 190 }).notNull(),
  name: varchar("name", { length: 190 }).notNull(),
  primaryMuscle: varchar("primaryMuscle", { length: 64 }).notNull(),
  movementPattern: varchar("movementPattern", { length: 32 }).notNull(),
  sets: int("sets").notNull(),
  reps: varchar("reps", { length: 64 }).notNull(),
  restSeconds: int("restSeconds").notNull(),
}, table => ({
  dayPositionUnique: uniqueIndex("personal_routine_exercises_day_position_unique").on(table.dayId, table.position),
}));

export const personalTrainingSessions = mysqlTable("personal_training_sessions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  ownerId: varchar("ownerId", { length: 190 }).notNull(),
  routineId: varchar("routineId", { length: 100 }),
  dayId: varchar("dayId", { length: 64 }).notNull(),
  dayName: varchar("dayName", { length: 120 }).notNull(),
  completedAt: timestamp("completedAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({
  ownerCompletedAtIndex: index("personal_training_sessions_owner_completed_at_idx").on(table.ownerId, table.completedAt),
  routineIdIndex: index("personal_training_sessions_routine_id_idx").on(table.routineId),
  ownerRoutineForeignKey: foreignKey({
    name: "personal_training_sessions_owner_routine_fk",
    columns: [table.ownerId, table.routineId],
    foreignColumns: [personalRoutines.ownerId, personalRoutines.id],
  }).onDelete("restrict"),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type StaffAccount = typeof staffAccounts.$inferSelect;
