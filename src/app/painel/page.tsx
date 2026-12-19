import { one, q } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { eur, fmtDateTime, BOOKING_STATUS_LABELS, KIND_LABELS } from '@/lib/format';
import { Badge, EmptyState } from '@/components/ui';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Painel — visão geral' };

export default async function PainelHome() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{ id: number; artistic_name: string; slug: string; featured: boolean }>(`SELECT id, artistic_name, slug, featured FROM artists WHERE user_id = $1`, [user.id]);
  if (!a) return null;

  const [stats, badges, recentes, avaliacao] = await Promise.all([
    one<{ reservas: string; ganho: string; pendente: string; slots: string }>(
      `SELECT count(*)::text reservas,
              (COALESCE((SELECT sum(p.amount_cents) FROM payouts p WHERE p.artist_id = $1 AND p.status = 'paid'), 0))::text ganho,
              (COALESCE((SELECT sum(p.amount_cents) FROM payouts p WHERE p.artist_id = $1 AND p.status = 'pending'), 0))::text pendente,
              (SELECT count(*)::text FROM availability WHERE artist_id = $1 AND booked_by IS NULL AND starts_at > now())::text slots
       FROM bookings WHERE artist_id = $1`,
      [a.id],
    ),
    artistBadges(a.id, user.id),
    q<{ id: number; reference: string; title: string; status: string; scheduled_at: string | null; price_cents: number; fan_name: string }>(
      `SELECT b.id, b.reference, b.status, b.scheduled_at, b.price_cents, u.name AS fan_name
       FROM bookings b JOIN users u ON u.id = b.fan_id
       WHERE b.artist_id = $1 ORDER BY b.created_at DESC LIMIT 6`,
      [a.id],
    ),
    one<{ c: string; avg: string | null }>(`SELECT count(*)::text c, avg(rating)::text avg FROM reviews WHERE artist_id = $1 AND status = 'published'`, [a.id]),
  ]);

  const nav = painelNav(badges);
  const avg = Number(avaliacao?.avg ?? 0);

  return (
    <PanelShell nav={nav} title={`Painel de ${a.artistic_name}`} headExtra={<a className="btn btn-ghost btn-sm" href={`/artistas/${a.slug}`}>Ver a minha ficha →</a>}>
      <div className="stats" style={{ marginBottom: 16 }}>
        <div className="stat card"><div className="v">{Number(stats?.reservas ?? 0)}</div><div className="l">Encomendas no total</div></div>
        <div className="stat card gold"><div className="v">{eur(Number(stats?.pendente ?? 0))}</div><div className="l">A receber (a pagar à conta)</div></div>
        <div className="stat card"><div className="v">{eur(Number(stats?.ganho ?? 0))}</div><div className="l">Recebido já</div></div>
        <div className="stat card"><div className="v">{stats?.slots ?? '0'}</div><div className="l">Franjas livres no calendário</div></div>
      </div>

      <div className="grid two-col" style={{ alignItems: 'start' }}>
        <div>
          <div className="box-t"><h3 style={{ fontSize: 18 }}>Últimas encomendas</h3><Link href="/painel/reservas" className="small" style={{ fontWeight: 700 }}>Ver todas</Link></div>
          {recentes.length > 0 ? (
            <div style={{ display: 'grid', gap: 10 }}>
              {recentes.map((b) => (
                <div className="card" key={b.id} style={{ padding: 13, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                  <div style={{ minWidth: 200 }}>
                    <strong>{b.title}</strong>
                    <div className="muted small">{b.fan_name} · {b.reference}{b.scheduled_at ? ` · ${fmtDateTime(b.scheduled_at)}` : ''}</div>
                  </div>
                  <Badge status={b.status} />
                  <strong className="num">{eur(b.price_cents)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Ainda sem encomendas" text="Cria serviços e franjas de disponibilidade para os fãs contratarem." href="/painel/experiencias" cta="Criar serviço" icon="play" />
          )}
        </div>
        <div>
          <div className="card box">
            <h3 style={{ fontSize: 16, marginBottom: 8 }}>Avaliações</h3>
            <p style={{ fontSize: 30, fontWeight: 800, margin: 0 }}>
              {avg > 0 ? avg.toFixed(1) : '—'} <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--muted)' }}>de 5</span>
            </p>
            <p className="muted small" style={{ margin: '2px 0 0' }}>{Number(avaliacao?.c ?? 0)} avaliações de fãs</p>
            <Link href="/painel/avaliacoes" className="small" style={{ fontWeight: 700, display: 'inline-block', marginTop: 8 }}>Ver avaliações →</Link>
          </div>
          <div className="card box">
            <h3 style={{ fontSize: 16, marginBottom: 8 }}>A fazer já</h3>
            <ul className="small" style={{ paddingLeft: 18, margin: 0, color: 'var(--ink-2)' }}>
              {badges.porConfirmar > 0 ? <li><strong>{badges.porConfirmar}</strong> encomenda(s) paga(s) esperam a tua confirmação — <Link href="/painel/reservas">confirma já</Link>.</li> : null}
              {Number(stats?.slots ?? 0) === 0 ? <li>Nenhuma franja aberta — <Link href="/painel/disponibilidade">abre disponibilidade</Link>.</li> : null}
              <li>Comissão da plataforma retida em cada encomenda (vê em <Link href="/painel/pagamentos">pagamentos</Link>).</li>
            </ul>
          </div>
        </div>
      </div>
    </PanelShell>
  );
}
