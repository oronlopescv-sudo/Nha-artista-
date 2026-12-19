import { q, one } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { fmtDateTime } from '@/lib/format';
import { Stars, EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Avaliações' };

export default async function PainelAvaliacoes() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{ id: number }>(`SELECT id FROM artists WHERE user_id = $1`, [user.id]);
  if (!a) return null;
  const badge = await artistBadges(a.id, user.id);

  const rows = await q<{ id: number; rating: number; comment: string; created_at: string; fan_name: string; status: string }>(
    `SELECT r.id, r.rating, r.comment, r.created_at::text, u.name AS fan_name, r.status
     FROM reviews r JOIN users u ON u.id = r.fan_id WHERE r.artist_id = $1 ORDER BY r.created_at DESC LIMIT 100`,
    [a.id],
  );
  const avg = rows.length > 0 ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;

  return (
    <PanelShell nav={painelNav(badge)} title="Avaliações recebidas">
      <p className="muted small" style={{ marginTop: -6 }}>
        Média <strong>{avg > 0 ? avg.toFixed(1) : '—'}</strong> de 5 em {rows.length} avaliação(ões).
      </p>
      {rows.length > 0 ? (
        <div style={{ display: 'grid', gap: 10 }}>
          {rows.map((r) => (
            <div className="card" key={r.id} style={{ padding: 15 }}>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                  <Stars rating={r.rating} />
                  <p style={{ margin: '8px 0 4px' }}>{r.comment}</p>
                  <footer className="muted small">{r.fan_name} — {fmtDateTime(r.created_at)} {r.status === 'hidden' ? '· oculta pela equipa' : ''}</footer>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="Sem avaliações ainda" text="Após cada experiência concluída, o fã pode avaliar — elas aparecem aqui." />
      )}
    </PanelShell>
  );
}
