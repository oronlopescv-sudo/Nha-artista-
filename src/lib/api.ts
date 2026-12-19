import { NextResponse } from 'next/server';
import { getSessionUser, type Role, type SessionUser } from '@/lib/auth';

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function errJson(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export type Authed = { ok: true; user: SessionUser } | { ok: false; res: NextResponse };

export async function apiUser(): Promise<Authed> {
  const user = await getSessionUser();
  if (!user) return { ok: false, res: errJson('Sessão necessária. Entra para continuar.', 401) };
  return { ok: true, user };
}

export async function apiRole(role: Role | Role[]): Promise<Authed> {
  const a = await apiUser();
  if (!a.ok) return a;
  const roles = Array.isArray(role) ? role : [role];
  if (!roles.includes(a.user.role)) {
    return { ok: false, res: errJson('Sem permissão para esta ação.', 403) };
  }
  return a;
}

/** Leitor JSON tolerante a Content-Type errado. */
export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}
