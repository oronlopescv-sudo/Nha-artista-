import { q, one } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { eur, fmtDateTime, BOOKING_STATUS_LABELS, KIND_LABELS } from '@/lib/format';
import { Badge, EmptyState } from '@/components/ui';
import { ActionButton } from '@/components/action-button';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Encomendas' };

type BRow = {
  id: number; reference: string; status: string; scheduled_at: string | null; price_cents: number; brief: string; fan_contact: string; created_at: string;
  title: string; kind: string; fan_name: string; payout_cents: number; commission_cents: number;
};

export default async function PainelReservas() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{ id: number }>(`SELECT id FROM artists WHERE user_id = $1`, [user.id]);
  if (!a) return null;
  const badge = await artistBadges(a.id, user.id);

  const rows = await q<BRow>(
    `SELECT b.id, b.reference, b.status, b.scheduled_at, b.price_cents, b.brief, b.fan_contact, b.created_at::text,
            b.payout_cents, b.commission_cents, e.title, e.kind, u.name AS fan_name
     FROM bookings b JOIN experiences e ON e.id = b.experience_id JOIN users u ON u.id = b.fan_id
     WHERE b.artist_id = $1 ORDER BY b.created_at DESC LIMIT 100`,
    [a.id],
  );

  return (
    <PanelShell nav={painelNav(badge)} title="Encomendas">
      {rows.length === 0 ? (
        <EmptyState title="Sem encomendas" text="Cria serviços e abre franjas para os fãs contratarem." href="/painel/experiencias" cta="Criar serviço" icon="play" />
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {rows.map((b) => (
            <div className="card" key={b.id} style={{ padding: 15 }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ minWidth: 220, flex: 1 }}>
                  <strong style={{ fontSize: 15 }}>{b.title}</strong>
                  <div className="muted small">{KIND_LABELS[b.kind]} · {b.reference} · pedido por <strong>{b.fan_name}</strong> {fmtDateTime(b.created_at)}</div>
                  {b.scheduled_at ? <div className="small">📅 {fmtDateTime(b.scheduled_at)} (Cabo Verde)</div> : null}
                  {b.fan_contact ? <div className="small">Contacto: {b.fan_contact}</div> : null}
                  {b.brief ? <div className="small" style={{ marginTop: 4 }}>“{b.brief.slice(0, 220)}”</div> : null}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Badge status={b.status} />
                  <div style={{ textAlign: 'right' }}>
                    <div className="num"><strong>{eur(b.payout_cents)}</strong></div>
                    <div className="muted small">recebes tu ({eur(b.commission_cents)} é a comissão)</div>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {b.status === 'paid' ? (
                  <ActionButton endpoint="/api/painel" body={{ action: 'confirmar', reserveId: b.id }} label="Confirmar" className="btn btn-ok btn-sm" />
                ) : null}
                {b.status === 'confirmed' ? (
                  <ActionButton endpoint="/api/painel" body={{ action: 'concluir', reserveId: b.id }} label="Marcar concluída" className="btn btn-gold btn-sm" />
                ) : null}
                {['paid', 'confirmed', 'pending_payment'].includes(b.status) ? (
                  <ActionButton
                    endpoint="/api/painel"
                    body={{ action: 'recusar', reserveId: b.id }}
                    label="Recusar"
                    className="btn btn-sm btn-bad"
                    confirmText="Recusar encomenda? Se já estava paga, o reembolso fica registado."
                  />
                ) : null}
                <span className="muted small" style={{ alignSelf: 'center' }}>{BOOKING_STATUS_LABELS[b.status]}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </PanelShell>
  );
}
