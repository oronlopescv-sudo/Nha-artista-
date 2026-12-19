import { q } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { eur, fmtDateTime, BOOKING_STATUS_LABELS } from '@/lib/format';
import { EmptyState, Badge } from '@/components/ui';
import { AvaliarForm } from '@/components/fan-tools';
import { ActionButton } from '@/components/action-button';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minhas encomendas' };

export default async function ContaReservas() {
  const user = await getSessionUser();
  if (!user) return null;

  const rows = await q<{
    id: number; reference: string; title: string; status: string; scheduled_at: string | null; price_cents: number; brief: string;
    artistic_name: string; artist_slug: string; created_at: string; artist_note: string | null;
  }>(
    `SELECT b.id, b.reference, b.status, b.scheduled_at, b.price_cents, b.brief, b.artist_note, b.created_at,
            e.title, a.artistic_name, a.slug AS artist_slug
     FROM bookings b JOIN experiences e ON e.id = b.experience_id JOIN artists a ON a.id = b.artist_id
     WHERE b.fan_id = $1 ORDER BY b.created_at DESC LIMIT 100`,
    [user.id],
  );


  return (
    <PanelShell
      title="Minhas encomendas"
      nav={[
        { href: '/conta', label: 'Visão geral' },
        { href: '/conta/reservas', label: 'Encomendas' },
        { href: '/conta/favoritos', label: 'Favoritos' },
        { href: '/conta/notificacoes', label: 'Notificações' },
        { href: '/conta/definicoes', label: 'Definições' },
      ]}
    >
      {rows.length === 0 ? (
        <EmptyState title="Sem encomendas" text="Quando contratares um serviço, as encomendas aparecem aqui com o estado do pagamento." href="/experiencias" cta="Ver serviços" icon="play" />
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {rows.map((b) => (
            <div className="card" key={b.id} style={{ padding: 15 }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ minWidth: 220, flex: 1 }}>
                  <strong style={{ fontSize: 15 }}>{b.title}</strong>
                  <div className="muted small">
                    por <a href={`/artistas/${b.artist_slug}`} style={{ fontWeight: 700 }}>{b.artistic_name}</a>
                    {' · '}{b.reference}{' · '}{fmtDateTime(b.created_at)}
                  </div>
                  {b.scheduled_at ? <div className="small">📅 {fmtDateTime(b.scheduled_at)} <span className="muted small">(Cabo Verde)</span></div> : null}
                  {b.brief ? <div className="small" style={{ marginTop: 4 }}>“{b.brief.slice(0, 160)}”</div> : null}
                  {b.artist_note ? <div className="small" style={{ marginTop: 4, color: 'var(--ink-2)' }}>Resposta do artista: “{b.artist_note}”</div> : null}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Badge status={b.status} />
                  <strong className="num" style={{ fontSize: 16 }}>{eur(b.price_cents)}</strong>
                </div>
              </div>

              {b.status === 'pending_payment' ? (
                <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <ActionButton
                    endpoint={'/api/conta'}
                    body={{ action: 'pagar', bookingId: b.id }}
                    label="Pagar (Stripe)"
                    className="btn btn-gold btn-sm"
                  />
                  <ActionButton
                    endpoint={'/api/conta'}
                    body={{ action: 'pagar', bookingId: b.id, payMethod: 'manual' }}
                    label="Já paguei por transferência"
                    className="btn btn-ghost btn-sm"
                  />
                  <ActionButton
                    endpoint={'/api/conta'}
                    body={{ action: 'cancelar', bookingId: b.id }}
                    label="Cancelar"
                    className="btn btn-sm btn-bad"
                    confirmText="Cancelar esta encomenda?"
                  />
                </div>
              ) : null}
              {['paid', 'confirmed'].includes(b.status) ? (
                <div style={{ marginTop: 10 }}>
                  <ActionButton
                    endpoint={'/api/conta'}
                    body={{ action: 'cancelar', bookingId: b.id }}
                    label="Cancelar e reembolsar"
                    className="btn btn-sm btn-bad"
                    confirmText="Cancelar? O reembolso fica registado e a equipa trata da devolução."
                  />
                </div>
              ) : null}
              {b.status === 'completed' ? (
                <div style={{ marginTop: 10 }}>
                  <AvaliarForm bookingId={b.id} title={b.title} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </PanelShell>
  );
}
