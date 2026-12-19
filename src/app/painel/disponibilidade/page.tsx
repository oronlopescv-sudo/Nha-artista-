import { q, one } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { SlotForm } from '@/components/painel-tools';
import { ActionButton } from '@/components/action-button';
import { fmtDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Disponibilidade' };

export default async function DisponibilidadePage() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{ id: number; artistic_name: string }>(`SELECT id, artistic_name FROM artists WHERE user_id = $1`, [user.id]);
  if (!a) return null;
  const badge = await artistBadges(a.id, user.id);

  const slots = await q<{ id: number; starts_at: string; ends_at: string; booked_by: number | null }>(
    `SELECT id, starts_at::text, ends_at::text, booked_by FROM availability
     WHERE artist_id = $1 AND starts_at > now() - interval '2 hours' ORDER BY starts_at ASC LIMIT 120`,
    [a.id],
  );

  return (
    <PanelShell nav={painelNav(badge)} title="Disponibilidade">
      <p className="muted small" style={{ marginTop: -6, marginBottom: 12 }}>
        Abre as franjas em que estás disponível. Os fãs escolhem a franja quando contrata serviços
        com data (chamadas e encontros). Horário de Cabo Verde (UTC-1).
      </p>
      <SlotForm defaultDuration={30} />

      <h3 style={{ fontSize: 17, margin: '16px 0 10px' }}>Próximas franjas <span className="muted small">({slots.length})</span></h3>
      {slots.length > 0 ? (
        <div className="slot-grid">
          {slots.map((s) => (
            <span key={s.id} className={`slot ${s.booked_by ? 'taken' : ''}`} style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
              {fmtDateTime(s.starts_at)}{s.booked_by ? ' — com encomenda' : ''}
              {!s.booked_by ? (
                <ActionButton endpoint="/api/painel" body={{ action: 'slot-del', slotId: s.id }} label="✕" className="btn btn-sm btn-bad" confirmText="Apagar esta franja?" />
              ) : null}
            </span>
          ))}
        </div>
      ) : (
        <p className="muted small">Sem franjas abertas.</p>
      )}
    </PanelShell>
  );
}
