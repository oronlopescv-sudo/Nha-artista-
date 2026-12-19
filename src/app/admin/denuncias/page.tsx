import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { DenunciaResolveForm } from '@/components/admin-tools';
import { ActionButton } from '@/components/action-button';
import { fmtDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Denúncias' };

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

export default async function AdminDenuncias() {
  const rows = await q<{ id: number; kind: string; target_id: number; reason: string; status: string; resolution: string | null; created_at: string; reporter: string | null }>(
    `SELECT r.id, r.kind, r.target_id, r.reason, r.status, r.resolution, r.created_at::text, u.name AS reporter
     FROM reports r LEFT JOIN users u ON u.id = r.reporter_id ORDER BY r.created_at DESC LIMIT 200`,
  );
  const open = rows.filter((r) => r.status === 'open');
  const done = rows.filter((r) => r.status === 'resolved');

  const tLabel: Record<string, string> = { artist: 'Artista', user: 'Utilizador', review: 'Avaliação', work: 'Obra' };

  return (
    <PanelShell nav={NAV} title="Denúncias">
      {open.length > 0 ? (
        <>
          <div className="box-t"><h3 style={{ fontSize: 17 }}>Por tratar ({open.length})</h3></div>
          <div style={{ display: 'grid', gap: 10, marginBottom: 20 }}>
            {open.map((r) => (
              <div className="card" key={r.id} style={{ padding: 14 }}>
                <div className="chips" style={{ marginBottom: 6 }}>
                  <span className="badge badge-warn">{tLabel[r.kind] ?? r.kind} #{r.target_id}</span>
                  {r.reporter ? <span className="badge badge-mute">de {r.reporter}</span> : null}
                  <span className="muted small">{fmtDateTime(r.created_at)}</span>
                </div>
                <p className="small" style={{ margin: '0 0 10px' }}>{r.reason}</p>
                <DenunciaResolveForm reportId={r.id} />
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="muted small" style={{ marginBottom: 16 }}>Nada por tratar.</p>
      )}

      {done.length > 0 ? (
        <>
          <div className="box-t"><h3 style={{ fontSize: 17 }}>Resolvidas ({done.length})</h3></div>
          <div className="table-scroll">
            <table className="nha">
              <thead><tr><th>Alvo</th><th>Motivo</th><th>Resolução</th><th>Data</th><th>Ação</th></tr></thead>
              <tbody>
                {done.map((r) => (
                  <tr key={r.id}>
                    <td>{tLabel[r.kind] ?? r.kind} #{r.target_id}</td>
                    <td className="small" style={{ maxWidth: 260 }}>{r.reason}</td>
                    <td className="small">{r.resolution ?? '—'}</td>
                    <td className="num">{fmtDateTime(r.created_at)}</td>
                    <td>
                      <ActionButton endpoint="/api/admin" body={{ action: 'denuncia-resolver', reportId: r.id, resolution: 'Reaberta e resolvida' }} label="Re-marcar" className="btn btn-sm btn-ghost" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </PanelShell>
  );
}
