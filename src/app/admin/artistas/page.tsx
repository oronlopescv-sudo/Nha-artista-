import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { ActionButton } from '@/components/action-button';
import { ArtistaCreateForm } from '@/components/admin-tools';
import { fmtDate } from '@/lib/format';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Artistas' };

type ARow = { id: number; user_id: number; artistic_name: string; country: string; slug: string; status: string; featured: boolean; music_enabled: boolean; email: string; created_at: string; reservas: string; musicas: string };

export default async function AdminArtistas() {
  const rows = await q<ARow>(
    `SELECT a.id, a.user_id, a.artistic_name, a.country, a.slug, a.status, a.featured, a.music_enabled, a.created_at::text,
            u.email, (SELECT count(*)::text FROM bookings b WHERE b.artist_id = a.id) AS reservas,
            (SELECT count(*)::text FROM works w WHERE w.artist_id = a.id AND w.kind = 'music') AS musicas
     FROM artists a JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC`,
  );
  const countries = await q<{ country: string }>(`SELECT DISTINCT country FROM artists WHERE country <> '' ORDER BY country LIMIT 50`).then((r) => r.map((c) => c.country));

  const nav = [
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

  const pending = rows.filter((r) => r.status === 'pending');
  const others = rows.filter((r) => r.status !== 'pending');

  function Row({ r }: { r: ARow }) {
    return (
      <tr>
        <td>
          <strong>{r.artistic_name}</strong><br />
          <span className="muted small">{r.email} · {r.country || '—'} · {fmtDate(r.created_at)}</span>
        </td>
        <td><Link href={`/artistas/${r.slug}`} className="small">ficha</Link></td>
        <td className="num">{r.reservas}</td>
        <td>
          <span className="num">{r.musicas}</span>{' '}
          {r.status === 'approved' ? (
            <span className={`badge ${r.music_enabled ? 'badge-ok' : 'badge-mute'}`}>{r.music_enabled ? 'A tocar' : 'Desligado'}</span>
          ) : null}
        </td>
        <td>
          <span className={`badge ${r.status === 'approved' ? 'badge-ok' : r.status === 'pending' ? 'badge-warn' : 'badge-bad'}`}>
            {r.status === 'approved' ? 'Aprovado' : r.status === 'pending' ? 'Pendente' : 'Suspenso'}
          </span>
        </td>
        <td style={{ whiteSpace: 'nowrap' }}>
          {r.status === 'pending' ? (
            <ActionButton endpoint="/api/admin" body={{ action: 'artista-acao', artistId: r.id, status: 'aprovar' }} label="Aprovar" className="btn btn-ok btn-sm" />
          ) : null}
          {r.status === 'approved' ? (
            <>
              <ActionButton endpoint="/api/admin" body={{ action: 'artista-acao', artistId: r.id, status: r.featured ? 'nao-destacar' : 'destacar' }} label={r.featured ? 'Tirar destaque' : 'Destacar'} className="btn btn-sm btn-ghost" />
              <ActionButton endpoint="/api/admin" body={{ action: 'artista-acao', artistId: r.id, status: r.music_enabled ? 'musica-desligar' : 'musica-ligar' }} label={r.music_enabled ? 'Desligar música' : 'Ligar música'} className="btn btn-sm btn-ghost" />
              <ActionButton endpoint="/api/admin" body={{ action: 'artista-acao', artistId: r.id, status: 'suspender' }} label="Suspender" className="btn btn-sm btn-ghost" confirmText={`Suspender ${r.artistic_name}?`} />
            </>
          ) : null}
          {r.status === 'suspended' ? (
            <ActionButton endpoint="/api/admin" body={{ action: 'artista-acao', artistId: r.id, status: 'aprovar' }} label="Reativar (aprovar)" className="btn btn-ok btn-sm" />
          ) : null}
          {r.status === 'pending' ? (
            <ActionButton endpoint="/api/admin" body={{ action: 'artista-acao', artistId: r.id, status: 'repor' }} label="Repor pendente" className="btn btn-sm btn-ghost" />
          ) : null}
          <ActionButton endpoint="/api/admin" body={{ action: 'artista-acao', artistId: r.id, status: 'eliminar' }} label="Eliminar" className="btn btn-sm btn-bad" confirmText={`Apagar ${r.artistic_name} e a sua conta? Os conteúdos vão para fora.`} />
        </td>
      </tr>
    );
  }

  return (
    <PanelShell nav={nav} title="Artistas" headExtra={<ArtistaCreateForm countries={countries} />}>
      {pending.length > 0 ? (
        <>
          <div className="box-t"><h3 style={{ fontSize: 17 }}>A espera de aprovação ({pending.length})</h3></div>
          <div className="table-scroll" style={{ marginBottom: 20 }}>
            <table className="nha">
              <thead><tr><th>Artista</th><th>Ficha</th><th>Encomendas</th><th>Música</th><th>Estado</th><th>Ações</th></tr></thead>
              <tbody>{pending.map((r) => <Row key={r.id} r={r} />)}</tbody>
            </table>
          </div>
        </>
      ) : null}

      <div className="box-t"><h3 style={{ fontSize: 17 }}>Todos ({others.length})</h3></div>
      <div className="table-scroll">
        <table className="nha">
          <thead><tr><th>Artista</th><th>Ficha</th><th>Encomendas</th><th>Música</th><th>Estado</th><th>Ações</th></tr></thead>
          <tbody>
            {others.length > 0 ? others.map((r) => <Row key={r.id} r={r} />) : (
              <tr><td colSpan={6} className="muted">Nenhum artista registado ainda.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </PanelShell>
  );
}
