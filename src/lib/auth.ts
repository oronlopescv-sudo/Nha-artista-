import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { q, one } from '@/lib/db';

export type Role = 'admin' | 'artist' | 'fan';

export type SessionUser = {
  id: number;
  email: string;
  name: string;
  role: Role;
  status: string;
};

const COOKIE = 'nha_session';
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 dias

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: number): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  await q(
    `INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, now() + interval '30 days')`,
    [token, userId],
  );
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE_S,
    path: '/',
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await q('DELETE FROM sessions WHERE id = $1', [token]);
  }
  jar.delete(COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const row = await one<SessionUser & { sessionStatus: string }>(
    `SELECT u.id, u.email, u.name, u.role, u.status
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [token],
  );
  if (!row) return null;
  if (row.status !== 'active') return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role, status: row.status };
}

export type Guard = { ok: true; user: SessionUser } | { ok: false };

export async function requireUser(): Promise<Guard> {
  const user = await getSessionUser();
  return user ? { ok: true, user } : { ok: false };
}

export async function requireRole(role: Role | Role[]): Promise<Guard> {
  const user = await getSessionUser();
  if (!user) return { ok: false };
  const roles = Array.isArray(role) ? role : [role];
  return roles.includes(user.role) ? { ok: true, user } : { ok: false };
}

export async function adminCreateUser(email: string, password: string, name: string, role: Role) {
  const hash = await hashPassword(password);
  const row = await one<{ id: number }>(
    `INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id`,
    [email.trim().toLowerCase(), hash, name, role],
  );
  if (!row) throw new Error('criar utilizador falhou');
  return row.id;
}
