import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { ActionButton } from '@/components/action-button';
import { fmtDateTime } from '@/lib/format';
import { Stars } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Avaliações' };

const NAV = [
  { href: '/admin', label: 'Visão geral' },
  { href: '/admin/artistas', label: 'Artistas' },
  { href: '/admin/utilizadores', label: 'Utilizadores' },
  { href: '/admin/categorias', label: 'Categorias' },
  { href: '/admin/experiencias', label: 'Serviços' },
  { href: '/admin/musicas', label: 'Músicas' },
  { href: '/admin/reservas', label: 'Encomendas' },
  { href: '/admin/pagamentos', label: 'Pagamentos' },
  { href: '/admin/avaliacoes', label: 'Avaliações' },
  { href: '/admin/denuncias', label: 'Denúncias' },
  { href: '/admin/definicoes', label: 'Definições' },
];

export default async function AdminAvaliacoes() {
  const rows = await q<{ id: number; rating: number; comment: string; created_at: string; fan_name: string; artistic_name: string; status: string; ref: string }>(
    `SELECT r.id, r.rating, r.comment, r.created_at::text, u.name AS fan_name, a.artistic_name, r.status, b.reference AS ref
     FROM reviews r JOIN users u ON u.id = r.fan_id JOIN artists a ON a.id = r.artist_id JOIN bookings b ON b.id = r.booking_id
     ORDER BY r.created_at DESC LIMIT 200`,
  );

  return (
    <PanelShell nav={NAV} title="Moderar avaliações">
      <div style={{ display: 'grid', gap: 10 }}>
        {rows.map((r) => (
          <div className="card" key={r.id} style={{ padding: 14 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <Stars rating={r.rating} />
                <p style={{ margin: '8px 0 4px' }}>{r.comment}</p>
                <footer className="muted small">
                  {r.fan_name} → <strong>{r.artistic_name}</strong> · {r.ref} · {fmtDateTime(r.created_at)} {r.status === 'hidden' ? '· OCULTA' : ''}
                </footer>
              </div>
              <ActionButton
                endpoint="/api/admin"
                body={{ action: 'avaliacao-acao', reviewId: r.id, status: r.status === 'hidden' ? 'publicar' : 'esconder' }}
                label={r.status === 'hidden' ? 'Tornar pública' : 'Ocultar'}
                className="btn btn-sm btn-ghost"
              />
            </div>
          </div>
        ))}
        {rows.length === 0 ? <p className="muted">Sem avaliações.</p> : null}
      </div>
    </PanelShell>
  );
}
