import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import db from "./db.js";

const JWT_SECRET = process.env.SESSION_SECRET || "blueprint-secret-change-me";
const TOKEN_EXPIRY = "7d";

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function signToken(payload: object): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function verifyToken(token: string): Record<string, unknown> | null {
  try {
    return jwt.verify(token, JWT_SECRET) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function isPasswordSet(): boolean {
  const row = db.prepare("SELECT id FROM auth WHERE id = 1").get();
  return !!row;
}

export function getPasswordHash(): string | null {
  const row = db.prepare("SELECT password_hash FROM auth WHERE id = 1").get() as { password_hash: string } | undefined;
  return row?.password_hash ?? null;
}

export function setPassword(password: string): void {
  const hash = hashPassword(password);
  db.prepare(`
    INSERT INTO auth (id, password_hash) VALUES (1, ?)
    ON CONFLICT(id) DO UPDATE SET password_hash = excluded.password_hash
  `).run(hash);
}
