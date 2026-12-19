import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { ActionButton } from '@/components/action-button';
import { fmtDate } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Utilizadores' };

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

export default async function AdminUtilizadores() {
  const rows = await q<{ id: number; email: string; name: string; role: string; status: string; created_at: string; reservas: string }>(
    `SELECT u.id, u.email, u.name, u.role, u.status, u.created_at::text,
            (SELECT count(*)::text FROM bookings b WHERE b.fan_id = u.id) AS reservas
     FROM users u ORDER BY u.created_at DESC LIMIT 300`,
  );

  return (
    <PanelShell nav={NAV} title="Utilizadores">
      <div className="table-scroll">
        <table className="nha">
          <thead>
            <tr><th>Utilizador</th><th>Função</th><th>Estado</th><th>Encomendas</th><th>Conta criada</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.name}</strong><br /><span className="muted small">{u.email}</span></td>
                <td><span className="badge badge-mute">{u.role === 'fan' ? 'Fã' : u.role === 'artist' ? 'Artista' : 'Admin'}</span></td>
                <td>
                  <span className={`badge ${u.status === 'active' ? 'badge-ok' : 'badge-bad'}`}>{u.status === 'active' ? 'Ativo' : 'Suspenso'}</span>
                </td>
                <td className="num">{u.reservas}</td>
                <td className="num">{fmtDate(u.created_at)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {u.role !== 'admin' ? (
                    <>
                      {u.status === 'active' ? (
                        <ActionButton endpoint="/api/admin" body={{ action: 'utilizador-acao', userId: u.id, status: 'suspender' }} label="Suspender" className="btn btn-sm btn-ghost" confirmText={`Suspender ${u.email}?`} />
                      ) : (
                        <ActionButton endpoint="/api/admin" body={{ action: 'utilizador-acao', userId: u.id, status: 'ativar' }} label="Ativar" className="btn btn-ok btn-sm" />
                      )}
                      <ActionButton endpoint="/api/admin" body={{ action: 'utilizador-acao', userId: u.id, status: 'eliminar' }} label="Eliminar" className="btn btn-sm btn-bad" confirmText={`Apagar ${u.name} e a sua conta?`} />
                    </>
                  ) : (
                    <span className="muted small">fora do painel</span>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={6} className="muted">Nenhum utilizador.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </PanelShell>
  );
}
