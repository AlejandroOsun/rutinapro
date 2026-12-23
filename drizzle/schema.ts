import {
  boolean,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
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

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type StaffAccount = typeof staffAccounts.$inferSelect;
