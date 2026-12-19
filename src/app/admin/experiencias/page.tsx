import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { ActionButton } from '@/components/action-button';
import { eur, KIND_LABELS } from '@/lib/format';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Serviços' };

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

export default async function AdminExperiencias() {
  const rows = await q<{ id: number; kind: string; title: string; price_cents: number; status: string; duration_min: number; artistic_name: string; artist_slug: string; reservas: string }>(
    `SELECT e.id, e.kind, e.title, e.price_cents, e.status, e.duration_min,
            a.artistic_name, a.slug AS artist_slug,
            (SELECT count(*)::text FROM bookings b WHERE b.experience_id = e.id) AS reservas
     FROM experiences e JOIN artists a ON a.id = e.artist_id
     ORDER BY e.created_at DESC LIMIT 300`,
  );

  return (
    <PanelShell nav={NAV} title="Serviços">
      <div className="table-scroll">
        <table className="nha">
          <thead><tr><th>Serviço</th><th>Artista</th><th>Tipo</th><th>Preço</th><th>Reservas</th><th>Estado</th><th>Ações</th></tr></thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td><Link href={`/experiencias/${e.id}`}><strong>{e.title}</strong></Link><br /><span className="muted small">{e.duration_min} min</span></td>
                <td><Link href={`/artistas/${e.artist_slug}`}>{e.artistic_name}</Link></td>
                <td className="small">{KIND_LABELS[e.kind]}</td>
                <td className="num">{eur(e.price_cents)}</td>
                <td className="num">{e.reservas}</td>
                <td>
                  <span className={`badge ${e.status === 'active' ? 'badge-ok' : 'badge-warn'}`}>{e.status === 'active' ? 'Ativa' : 'Pausada'}</span>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <ActionButton endpoint="/api/admin" body={{ action: 'experiencia-acao', experienceId: e.id, status: e.status === 'active' ? 'pausar' : 'ativar' }} label={e.status === 'active' ? 'Pausar' : 'Ativar'} className="btn btn-sm btn-ghost" />
                  {Number(e.reservas) === 0 ? (
                    <ActionButton endpoint="/api/admin" body={{ action: 'experiencia-acao', experienceId: e.id, status: 'eliminar' }} label="Apagar" className="btn btn-sm btn-bad" confirmText={`Apagar «${e.title}»?`} />
                  ) : null}
                </td>
              </tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={7} className="muted">Nenhum serviço criado ainda.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </PanelShell>
  );
}
