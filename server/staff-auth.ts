import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt } from "drizzle-orm";
import type { Request, Response } from "express";
import { parse } from "cookie";
import { getDb } from "./db";
import { staffAccounts, staffSessions } from "../drizzle/schema";

const scrypt = promisify(scryptCallback);
export const SESSION_COOKIE = "rutina_session";
const SESSION_DAYS = 14;
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export type StaffPrincipal = {
  id: number;
  email: string;
  name: string;
  role: "admin" | "trainer";
  active: boolean;
  mustChangePassword: boolean;
  csrfToken: string;
  sessionHash: string;
};

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = await scrypt(password, salt, 64) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function createStaffSession(staffId: number, response: Response) {
  const db = await getDb();
  if (!db) throw new Error("La base de datos no está disponible");
  const token = randomBytes(32).toString("base64url");
  const tokenHash = sha256(token);
  const csrfToken = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(staffSessions).values({ tokenHash, staffId, csrfToken, expiresAt });
  response.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
  return csrfToken;
}

export function clearStaffCookie(response: Response) {
  response.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: true, sameSite: "none", path: "/" });
}

export async function getStaffFromRequest(request: Request): Promise<StaffPrincipal | null> {
  const token = parse(request.headers.cookie ?? "")[SESSION_COOKIE];
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  const sessionHash = sha256(token);
  const rows = await db.select({ session: staffSessions, staff: staffAccounts })
    .from(staffSessions)
    .innerJoin(staffAccounts, eq(staffSessions.staffId, staffAccounts.id))
    .where(and(eq(staffSessions.tokenHash, sessionHash), gt(staffSessions.expiresAt, new Date()), eq(staffAccounts.active, true)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.staff.id,
    email: row.staff.email,
    name: row.staff.name,
    role: row.staff.role,
    active: row.staff.active,
    mustChangePassword: row.staff.mustChangePassword,
    csrfToken: row.session.csrfToken,
    sessionHash,
  };
}
