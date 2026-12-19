import { one, q, tx } from '@/lib/db';
import { apiUser, readJson, json, errJson } from '@/lib/api';
import { getCommissionRate, splitPrice, getSetting } from '@/lib/settings';
import { bookingRef } from '@/lib/format';
import { notify, logActivity } from '@/lib/notif';
import { rateLimit, tooMany } from '@/lib/rate-limit';

type Body = {
  action: string;
  password?: string;
  experienceId?: number;
  slotId?: number | null;
  brief?: string;
  fanName?: string;
  fanContact?: string;
  bookingId?: number;
  rating?: number;
  comment?: string;
  artistId?: number;
  notificationId?: number;
  all?: boolean;
  kind?: string;
  targetId?: number;
  reason?: string;
  payMethod?: 'stripe' | 'manual';
  avatarName?: string;
};

export async function POST(req: Request) {
  const auth = await apiUser();
  if (!auth.ok) return auth.res;
  const user = auth.user;
  const body = await readJson<Body>(req);

  // ações do fã: reservas e denúncias têm limites apertados, o resto um teto geral
  const a = body.action;
  if (a === 'reservar' && !rateLimit(`reservar:${user.id}`, 10, 600_000)) return tooMany();
  if (a === 'report' && !rateLimit(`report:${user.id}`, 5, 600_000)) return tooMany();
  if (a === 'favorito' && !rateLimit(`fav:${user.id}`, 30, 60_000)) return tooMany();
  if (a && !rateLimit(`conta:${user.id}`, 60, 60_000)) return tooMany();

  /* ------------------------------- criar reserva ------------------------------ */
  if (body.action === 'reservar') {
    const expId = Number(body.experienceId ?? 0);
    const brief = String(body.brief ?? '').trim().slice(0, 2000);
    const fanName = String(body.fanName ?? '').trim().slice(0, 120);
    const fanContact = String(body.fanContact ?? '').trim().slice(0, 160);

    const exp = await one<{
      id: number; artist_id: number; status: string; kind: string; title: string; booking_mode: string; price_cents: number; duration_min: number; user_id: number; artist_status: string; artistic_name: string;
    }>(
      `SELECT e.id, e.artist_id, e.status, e.kind, e.title, e.booking_mode, e.price_cents, e.duration_min,
              a.user_id, a.status AS artist_status, a.artistic_name
       FROM experiences e JOIN artists a ON a.id = e.artist_id
       WHERE e.id = $1`,
      [expId],
    );
    if (!exp) return errJson('O serviço não existe.', 404);
    if (exp.status !== 'active' || exp.artist_status !== 'approved') {
      return errJson('Este serviço não está disponível para contratação.', 409);
    }
    if (exp.user_id === user.id) return errJson('Não podes contratar os teus próprios serviços.', 409);

    if (exp.booking_mode === 'slot') {
      const slotId = Number(body.slotId ?? 0);
      if (!slotId) return errJson('Escolhe uma data e hora para a encomenda.');
      const slot = await one<{ id: number; artista_id: number }>(
        `SELECT id, artist_id AS artista_id FROM availability WHERE id = $1 AND booked_by IS NULL AND starts_at > now()`,
        [slotId],
      );
      if (!slot) return errJson('Esse horário já não está disponível. Escolhe outro.', 409);
      if (slot.artista_id !== exp.artist_id) return errJson('Esse horário não pertence a este artista.', 400);
      const booked = await one(`SELECT id FROM availability WHERE id = $1 AND booked_by IS NOT NULL`, [slotId]);
      if (booked) return errJson('Esse horário já foi ocupado. Escolhe outro.', 409);
    }

    if (exp.kind === 'custom_video' && brief.length < 10) {
      return errJson('Escreve as instruções para o vídeo personalizado (pelo menos 10 caracteres).');
    }

    const rate = await getCommissionRate();
    const { commissionCents, payoutCents } = splitPrice(exp.price_cents, rate);

    const result = await tx(async (c) => {
      let scheduledAt: string | null = null;
      if (body.slotId) {
        const r = await c.query(
          `UPDATE availability SET booked_by = $1 WHERE id = $2 AND booked_by IS NULL AND starts_at > now() RETURNING starts_at`,
          [user.id, body.slotId],
        );
        if (r.rowCount === 0) throw new Error('O horário acabou de ser ocupado. Volta atrás e escolhe outro.');
        scheduledAt = (r.rows[0] as { starts_at: string }).starts_at;
      }
      const ref = bookingRef();
      const b = await c.query(
        `INSERT INTO bookings (reference, experience_id, artist_id, fan_id, fan_name, fan_contact, brief, scheduled_at, price_cents, commission_cents, payout_cents, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending_payment') RETURNING id`,
        [ref, exp.id, exp.artist_id, user.id, fanName || user.name, fanContact, brief, scheduledAt, exp.price_cents, commissionCents, payoutCents],
      );
      const method = body.payMethod === 'manual' ? 'manual' : 'stripe';
      if (method === 'manual') {
        const dup = await c.query(`SELECT 1 FROM payments WHERE booking_id = $1 AND method = 'manual' AND status IN ('pending','paid')`, [b.rows[0].id]);
        if (dup.rowCount === 0) {
          await c.query(
            `INSERT INTO payments (booking_id, method, amount_cents, status) VALUES ($1, 'manual', $2, 'pending')`,
            [b.rows[0].id, exp.price_cents],
          );
        }
      } else {
        await c.query(
          `INSERT INTO payments (booking_id, method, amount_cents, status) VALUES ($1, 'stripe', $2, 'pending')`,
          [b.rows[0].id, exp.price_cents],
        );
      }
      await c.query(
        `INSERT INTO activity_log (actor_id, actor_role, action, detail) VALUES ($1, $2, 'encomendar', $3)`,
        [user.id, user.role, `booking=${ref} exp=${exp.id}`],
      );
      return { bookingId: b.rows[0].id as number, ref };
    });

    // aviso ao artista: reserva criada (aguarda pagamento)
    await notify({
      userId: exp.user_id,
      kind: 'encomendar',
      title: `Nova encomenda aguarda pagamento — ${exp.title}`,
      body: `${user.name} pediu «${exp.title}». Fica visível quando o pagamento chegar.`,
      link: '/painel/reservas',
    });

    return json({ ok: true, bookingId: result.bookingId, reference: result.ref });
  }

  /* ------------------------------- pagar (stripe/manual) ------------------------------- */
  if (body.action === 'pagar') {
    const bookingId = Number(body.bookingId ?? 0);
    const bk = await one<{ id: number; fan_id: number; reference: string; price_cents: number; status: string; title: string; artistic_name: string }>(
      `SELECT b.id, b.fan_id, b.reference, b.price_cents, b.status, e.title, a.artistic_name
       FROM bookings b JOIN experiences e ON e.id = b.experience_id JOIN artists a ON a.id = b.artist_id
       WHERE b.id = $1`,
      [bookingId],
    );
    if (!bk || bk.fan_id !== user.id) return errJson('Encomenda não encontrada.', 404);
    if (bk.status !== 'pending_payment') return errJson('Esta encomenda não precisa de pagamento.', 409);

    if (body.payMethod === 'manual') {
      const existing = await one(`SELECT id FROM payments WHERE booking_id = $1 AND method = 'manual' AND status IN ('pending','paid')`, [bk.id]);
      if (!existing) {
        await q(`INSERT INTO payments (booking_id, method, amount_cents, status) VALUES ($1, 'manual', $2, 'pending')`, [bk.id, bk.price_cents]);
      }
      await logActivity(user.id, user.role, 'pagamento-manual-pedido', `booking=${bk.reference}`);
      return json({ ok: true, manual: true, message: 'Pedido registado. A equipa confirma o recebimento e a encomenda fica paga.' });
    }

    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) return errJson('Pagamento online indisponível neste momento. Usa a opção de transferência.', 503);
    const Stripe = (await import('stripe')).default;
    const stripe = new Stripe(key);
    const base = process.env.APP_URL ?? 'http://localhost:3008';
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: bk.price_cents,
            product_data: { name: `Nhá Artista — ${bk.title}` },
          },
        },
      ],
      metadata: { booking_id: String(bk.id) },
      success_url: `${base}/conta/reservas?pagado=${bk.id}`,
      cancel_url: `${base}/conta/reservas?cancelado=1`,
    });
    await q(
      `INSERT INTO payments (booking_id, method, external_id, amount_cents, status)
       VALUES ($1, 'stripe', $2, $3, 'pending')
       ON CONFLICT (method, external_id) WHERE external_id IS NOT NULL DO NOTHING`,
      [bk.id, session.id, bk.price_cents],
    );
    return json({ ok: true, url: session.url });
  }

  /* ------------------------------- cancelar reserva ------------------------------- */
  if (body.action === 'cancelar') {
    const bookingId = Number(body.bookingId ?? 0);
    const bk = await one<{ id: number; fan_id: number; status: string; reference: string; artist_user: number; slot_id: number | null; title: string }>(
      `SELECT b.id, b.fan_id, b.status, b.reference, b.artist_id, a.user_id AS artist_user, e.title
        FROM bookings b JOIN artists a ON a.id = b.artist_id JOIN experiences e ON e.id = b.experience_id
        WHERE b.id = $1`,
      [bookingId],
    );
    if (!bk || bk.fan_id !== user.id) return errJson('Encomenda não encontrada.', 404);
    if (!['pending_payment', 'paid', 'confirmed'].includes(bk.status)) {
      return errJson('Esta encomenda já não pode ser cancelada.', 409);
    }
    await tx(async (c) => {
      if (bk.status !== 'pending_payment') {
        await c.query(`UPDATE payments SET status = 'refunded' WHERE booking_id = $1 AND status = 'paid'`, [bk.id]);
        await c.query(
          `INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note) VALUES ($1, (SELECT artist_id FROM bookings WHERE id = $1), 'refund', (SELECT price_cents FROM bookings WHERE id = $1), 'Reembolso — cancelamento do fã')`,
          [bk.id],
        );
      }
      await c.query(`UPDATE bookings SET status = $2, updated_at = now() WHERE id = $1`, [bk.id, bk.status === 'pending_payment' ? 'cancelled' : 'refunded']);
      await c.query(`UPDATE availability SET booked_by = NULL WHERE booked_by = (SELECT fan_id FROM bookings WHERE id = $1) AND starts_at = (SELECT scheduled_at FROM bookings WHERE id = $1)`, [bk.id]);
      await c.query(`DELETE FROM payouts WHERE booking_id = $1 AND status = 'pending'`, [bk.id]);
    });
    await notify({
      userId: bk.artist_user,
      kind: 'cancelar',
      title: `Encomenda ${bk.status === 'pending_payment' ? 'cancelada' : 'cancelada com reembolso'} — ${bk.title}`,
      body: `${user.name} cancelou a encomenda ${bk.reference}.`,
      link: '/painel/reservas',
    });
    await logActivity(user.id, user.role, 'cancelar-encomenda', `booking=${bk.reference}`);
    return json({ ok: true });
  }

  /* ------------------------------- avaliar ------------------------------- */
  if (body.action === 'avaliar') {
    const bookingId = Number(body.bookingId ?? 0);
    const rating = Math.max(1, Math.min(5, Number(body.rating ?? 0)));
    const comment = String(body.comment ?? '').trim().slice(0, 1200);
    const bk = await one<{ fan_id: number; artist_id: number; status: string; artist_user: number; title: string }>(
      `SELECT b.fan_id, b.artist_id, b.status, a.user_id AS artist_user, e.title
       FROM bookings b JOIN artists a ON a.id = b.artist_id JOIN experiences e ON e.id = b.experience_id
       WHERE b.id = $1`,
      [bookingId],
    );
    if (!bk || bk.fan_id !== user.id) return errJson('Encomenda não encontrada.', 404);
    if (bk.status !== 'completed') return errJson('Só podes avaliar contratações concluídas.', 409);
    const dup = await one(`SELECT id FROM reviews WHERE booking_id = $1`, [bookingId]);
    if (dup) return errJson('Já avaliaste esta contratação.', 409);
    await q(
      `INSERT INTO reviews (booking_id, artist_id, fan_id, rating, comment) VALUES ($1, $2, $3, $4, $5)`,
      [bookingId, bk.artist_id, user.id, rating, comment],
    );
    await notify({
      userId: bk.artist_user,
      kind: 'avaliar',
      title: `Nova avaliação (${rating}★) — ${bk.title}`,
      body: comment ? `"${comment.slice(0, 120)}"` : 'Vê no painel.',
      link: '/painel/avaliacoes',
    });
    await logActivity(user.id, user.role, 'avaliar', `booking=${bookingId} rating=${rating}`);
    return json({ ok: true });
  }

  /* ------------------------------- favoritos ------------------------------- */
  if (body.action === 'favorito') {
    const artistId = Number(body.artistId ?? 0);
    const a = await one<{ user_ok: string }>(
      `SELECT 'ok' AS user_ok FROM artists a WHERE a.id = $1 AND a.status = 'approved'`,
      [artistId],
    );
    if (!a) return errJson('Artista não encontrado.', 404);
    const dup = await one(`SELECT artist_id FROM favorites WHERE fan_id = $1 AND artist_id = $2`, [user.id, artistId]);
    if (dup) {
      await q(`DELETE FROM favorites WHERE fan_id = $1 AND artist_id = $2`, [user.id, artistId]);
      return json({ ok: true, favorito: false });
    }
    await q(`INSERT INTO favorites (fan_id, artist_id) VALUES ($1, $2)`, [user.id, artistId]);
    return json({ ok: true, favorito: true });
  }

  /* ------------------------------- notificações lidas ------------------------------- */
  if (body.action === 'ler-noti') {
    if (body.all) {
      await q(`UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`, [user.id]);
    } else {
      await q(`UPDATE notifications SET read_at = now() WHERE user_id = $1 AND id = $2`, [user.id, Number(body.notificationId ?? 0)]);
    }
    return json({ ok: true });
  }

  /* ------------------------------- denúncia ------------------------------- */
  if (body.action === 'report') {
    const kind = String(body.kind ?? '');
    const targetId = Number(body.targetId ?? 0);
    const reason = String(body.reason ?? '').trim().slice(0, 1000);
    if (!['artist', 'user', 'review', 'work'].includes(kind) || !targetId || reason.length < 5) {
      return errJson('Falta a razão da denúncia (pelo menos 5 caracteres).');
    }
    await q(
      `INSERT INTO reports (reporter_id, kind, target_id, reason) VALUES ($1, $2, $3, $4)`,
      [user.id, kind, targetId, reason],
    );
    await logActivity(user.id, user.role, 'denuncia-recebida', `${kind}#${targetId}`);
    return json({ ok: true });
  }

  /* ------------------------------- definições de conta ------------------------------- */
  if (body.action === 'definicoes') {
    const name = String(body.avatarName ?? '').trim();
    if (name.length >= 2) {
      await q(`UPDATE users SET name = $1 WHERE id = $2`, [name, user.id]);
    }
    const password = String(body.password ?? '');
    if (password) {
      if (password.length < 8) return errJson('A passe precisa de pelo menos 8 caracteres.', 422);
      const { hashPassword } = await import('@/lib/auth');
      await q(`UPDATE users SET password_hash = $1 WHERE id = $2`, [await hashPassword(password), user.id]);
    }
    await logActivity(user.id, user.role, 'definicoes', 'nome/passe');
    return json({ ok: true });
  }

  return errJson('Ação desconhecida.', 404);
}
