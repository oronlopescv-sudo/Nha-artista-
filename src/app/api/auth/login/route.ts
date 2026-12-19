import { q, one } from '@/lib/db';
import { hashPassword, verifyPassword, createSession, destroySession, getSessionUser } from '@/lib/auth';
import { logActivity } from '@/lib/notif';
import { apiUser, readJson, json, errJson } from '@/lib/api';
import { slugify } from '@/lib/format';
import crypto from 'node:crypto';
import { ipOf, rateLimit } from '@/lib/rate-limit';
import { NextResponse } from 'next/server';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** 429 com cabeçalho padrão — usado quando o IP abusa do endpoint. */
function tooMany(retryAfterS = 60) {
  return NextResponse.json(
    { error: 'Demasiadas tentativas. Aguarda um pouco e tenta de novo.' },
    { status: 429, headers: { 'Retry-After': String(retryAfterS) } },
  );
}

export async function POST(req: Request) {
  const ip = ipOf(req);
  const body = await readJson<Record<string, unknown>>(req);
  const action = String(body.action ?? 'login');

  // entradas públicas protegidas: login 10/min, registos e repor 5/10min, pedidos de reset 3/10min
  if (action === 'login' && !rateLimit(`login:${ip}`, 10, 60_000)) return tooMany();
  if (action.startsWith('register') && !rateLimit(`reg:${ip}`, 5, 600_000)) return tooMany();
  if (action === 'forgot' && !rateLimit(`forgot:${ip}`, 3, 600_000)) return tooMany();
  if (action === 'reset' && !rateLimit(`reset:${ip}`, 5, 600_000)) return tooMany();

  if (action === 'login') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!EMAIL_RE.test(email) || password.length < 6) {
      return errJson('Email ou passe incorretos. Verifica e tenta outra vez.', 401);
    }
    const user = await one<{ id: number; password_hash: string; status: string; role: string; name: string }>(
      `SELECT id, password_hash, status, role, name FROM users WHERE lower(btrim(email)) = $1`,
      [email],
    );
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return errJson('Email ou passe incorretos. Verifica e tenta outra vez.', 401);
    }
    if (user.status !== 'active') {
      return errJson('A conta está suspensa. Fala com a equipa Nhá Artista.', 403);
    }
    await createSession(user.id);
    await logActivity(user.id, user.role, 'login', email);
    return json({ ok: true, role: user.role, name: user.name });
  }

  if (action === 'logout') {
    const u = await getSessionUser();
    const a = await apiUser();
    if (a.ok) await logActivity(a.user.id, a.user.role, 'logout', a.user.email);
    await destroySession();
    return json({ ok: true });
  }

  if (action === 'register-fan') {
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (name.length < 2 || !EMAIL_RE.test(email)) {
      return errJson('Diz o teu nome e um email válido.');
    }
    if (password.length < 8) {
      return errJson('A passe precisa de pelo menos 8 caracteres.', 422);
    }
    const dup = await one(`SELECT id FROM users WHERE lower(btrim(email)) = $1`, [email]);
    if (dup) return errJson('Já existe conta com este email. Entra em vez de registar.', 409);
    const hash = await hashPassword(password);
    const row = await one<{ id: number }>(
      `INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, 'fan') RETURNING id`,
      [email, hash, name],
    );
    if (!row) return errJson('Não foi possível criar a conta. Tenta outra vez.', 500);
    await createSession(row.id);
    await logActivity(row.id, 'fan', 'registar', email);
    return json({ ok: true, role: 'fan' });
  }

  if (action === 'register-artist') {
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const artisticName = String(body.artisticName ?? '').trim();
    const country = String(body.country ?? '').trim();
    const categoryId = Number(body.categoryId ?? 0) || null;
    const tagline = String(body.tagline ?? '').trim().slice(0, 140);
    const bio = String(body.bio ?? '').trim().slice(0, 4000);

    if (!name || !EMAIL_RE.test(email) || artisticName.length < 2) {
      return errJson('Preenche nome, email válido e nome artístico.');
    }
    if (password.length < 8) return errJson('A passe precisa de pelo menos 8 caracteres.', 422);
    if (!bio || !country) return errJson('Diz o teu país e escreve uma pequena biografia.');

    const dup = await one(`SELECT id FROM users WHERE lower(btrim(email)) = $1`, [email]);
    if (dup) return errJson('Já existe conta com este email. Entra em vez de registar.', 409);

    const slug0 = slugify(artisticName);
    const taken = await one(`SELECT id FROM artists WHERE slug = $1`, [slug0]);
    const finalSlug = taken ? `${slug0}-${crypto.randomBytes(2).toString('hex')}` : slug0;

    const hash = await hashPassword(password);
    const created = await one<{ id: number }>(
      `INSERT INTO users (email, password_hash, name, role)
       VALUES ($1, $2, $3, 'artist') RETURNING id`,
      [email, hash, name],
    );
    if (!created) return errJson('Não foi possível criar a conta. Tenta outra vez.', 500);
    await q(
      `INSERT INTO artists (user_id, artistic_name, slug, country, category_id, tagline, bio, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
      [created.id, artisticName, finalSlug, country, categoryId, tagline, bio],
    );
    await createSession(created.id);
    await logActivity(created.id, 'artist', 'registar-artista', `artistic_name=${artisticName}`);
    return json({ ok: true, role: 'artist', pending: true });
  }

  if (action === 'forgot') {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return errJson('Diz o teu email.');
    const user = await one<{ id: number }>(`SELECT id FROM users WHERE lower(btrim(email)) = $1`, [email]);
    if (user) {
      const token = crypto.randomBytes(24).toString('hex');
      await q(
        `INSERT INTO password_resets (user_id, token, expires_at) VALUES ($1, $2, now() + interval '2 hours')`,
        [user.id, token],
      );
      const { sendMail } = await import('@/lib/mail');
      await sendMail({
        to: email,
        subject: 'Repor passe — Nhá Artista',
        html: `<p style="margin:0 0 12px">Recebeu um pedido para repor a passe. Se foi tu, usa o botão abaixo (expira em 2 horas):</p><p style="margin:0 0 12px"><a href="${process.env.APP_URL ?? ''}/recuperar-passe/${token}" style="color:#d4a63f">Abrir página para repor a passe →</a></p><p style="margin:0">Se não pediste isto, ignora o email.</p>`,
      });
      await logActivity(user.id, 'system', 'pedir-repor-passe', email);
    }
    return json({ ok: true });
  }

  if (action === 'reset') {
    const token = String(body.token ?? '');
    const password = String(body.password ?? '');
    if (password.length < 8) return errJson('A passe precisa de pelo menos 8 caracteres.', 422);
    const row = await one<{ id: number }>(
      `SELECT id FROM password_resets WHERE token = $1 AND expires_at > now() AND used_at IS NULL`,
      [token],
    );
    if (!row) return errJson('O pedido expirou ou já não é válido. Pede outra vez.', 400);
    const hash = await hashPassword(password);
    await q(`UPDATE password_resets SET used_at = now() WHERE id = $1`, [row.id]);
    await q(`DELETE FROM sessions WHERE user_id = (SELECT user_id FROM password_resets WHERE id = $1)`, [row.id]);
    await q(`UPDATE users SET password_hash = $1 WHERE id = (SELECT user_id FROM password_resets WHERE id = $2)`, [hash, row.id]);
    await logActivity(null, 'system', 'passe-reposta', '');
    return json({ ok: true });
  }

  return errJson('Ação desconhecida.', 404);
}
