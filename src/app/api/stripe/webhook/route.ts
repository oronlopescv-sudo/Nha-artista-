import { one, q, tx } from '@/lib/db';
import { notify, logActivity } from '@/lib/notif';

export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !secret) return new Response('Stripe não configurado', { status: 503 });

  const Stripe = (await import('stripe')).default;
  const stripe = new Stripe(key);
  const sig = req.headers.get('stripe-signature');
  if (!sig) return new Response('Sem assinatura', { status: 400 });

  let event;
  const raw = await req.text();
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (e) {
    console.error('webhook assinatura:', e instanceof Error ? e.message : '?');
    return new Response('Assinatura inválida', { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as {
      id: string;
      payment_status?: string;
      amount_total?: number | null;
    };
    const payment = await one<{ id: number; booking_id: number; status: string }>(
      `SELECT id, booking_id, status FROM payments WHERE method = 'stripe' AND external_id = $1`,
      [session.id],
    );
    if (payment && payment.status === 'pending') {
      const bk = await one<{
        id: number; reference: string; price_cents: number; artist_id: number; artist_user: number; fan_id: number; fan_user: number | null; title: string; fan_email: string | null; artist_email: string | null; payout_cents: number; commission_cents: number;
      }>(
        `SELECT b.id, b.reference, b.price_cents, b.artist_id, b.fan_id, b.payout_cents, b.commission_cents,
                a.user_id AS artist_user, e.title,
                fa.email AS fan_email, ar.email AS artist_email
         FROM bookings b
         JOIN experiences e ON e.id = b.experience_id
         JOIN artists a ON a.id = b.artist_id
         JOIN users fa ON fa.id = b.fan_id
         JOIN users ar ON ar.id = a.user_id
         WHERE b.id = $1`,
        [payment.booking_id],
      );
      if (bk) {
        await tx(async (c) => {
          await c.query(
            `UPDATE payments SET status = 'paid', paid_at = now() WHERE id = $1 AND status = 'pending'`,
            [payment.id],
          );
          const r = await c.query(
            `UPDATE bookings SET status = 'paid', updated_at = now() WHERE id = $1 AND status = 'pending_payment' RETURNING id`,
            [bk.id],
          );
          if ((r.rowCount ?? 0) > 0) {
            await c.query(
              `INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note) VALUES ($1, $2, 'charge', $3, $4)`,
              [bk.id, bk.artist_id, session.amount_total ?? bk.price_cents, `Stripe ${session.id}`],
            );
            await c.query(
              `INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note) VALUES ($1, $2, 'commission', $3, 'Comissão da plataforma')`,
              [bk.id, bk.artist_id, bk.commission_cents],
            );
            const p = await c.query(
              `INSERT INTO payouts (artist_id, booking_id, amount_cents) VALUES ($1, $2, $3) RETURNING id`,
              [bk.artist_id, bk.id, bk.payout_cents],
            );
            await c.query(
              `INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note) VALUES ($1, $2, 'payout', $3, $4)`,
              [bk.id, bk.artist_id, bk.payout_cents, `Payout #${p.rows[0].id} pendente`],
            );
            await c.query(`UPDATE artists SET popularity = popularity + 1 WHERE id = $1`, [bk.artist_id]);
          }
        });
        await notify({
          userId: bk.artist_user,
          toEmail: bk.artist_email,
          kind: 'pagamento',
          title: `Encomenda paga — ${bk.title}`,
          body: `A encomenda ${bk.reference} ficou paga. Confirma a tua disponibilidade no painel.`,
          link: '/painel/reservas',
        });
        if (bk.fan_email) {
          await notify({
            userId: bk.fan_id,
            toEmail: bk.fan_email,
            kind: 'pagamento',
            title: `Pagamento confirmado — ${bk.title}`,
            body: `A encomenda ${bk.reference} está paga. O artista vai confirmar.`,
            link: '/conta/reservas',
          });
        }
        await logActivity(null, 'system', 'pagamento-stripe', `booking=${bk.reference}`);
      }
    }
  }

  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as { id: string };
    const payment = await one<{ id: number; booking_id?: number }>(
      `SELECT id, booking_id FROM payments WHERE method = 'stripe' AND external_id = $1 AND status = 'pending'`,
      [session.id],
    );
    if (payment) {
      await q(`UPDATE payments SET status = 'failed' WHERE id = $1`, [payment.id]);
    }
  }

  return Response.json({ received: true });
}
