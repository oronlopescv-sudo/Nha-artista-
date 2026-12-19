import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { ActionButton } from '@/components/action-button';
import { MusicaAddForm } from '@/components/admin-tools';
import { fmtDate } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Músicas' };

type WRow = { id: number; title: string; plays: string; created_at: string; artist_id: number; artistic_name: string; slug: string; artist_user: number; music_enabled: boolean };

export default async function AdminMusicas() {
  const rows = await q<WRow>(
    `SELECT w.id, w.title, w.plays::text, w.created_at::text, a.id AS artist_id, a.artistic_name, a.slug, a.user_id AS artist_user, a.music_enabled
     FROM works w JOIN artists a ON a.id = w.artist_id
     WHERE w.kind = 'music'
     ORDER BY a.artistic_name, w.created_at DESC`,
  );
  const artistOptions = await q<{ id: number; name: string }>(
    `SELECT id, artistic_name AS name FROM artists WHERE status = 'approved' ORDER BY artistic_name`,
  );

  const nav = [
    { href: '/admin', label: 'Visão geral' },
    { href: '/admin/artistas', label: 'Artistas' },
    { href: '/admin/utilizadores', label: 'Utilizadores' },
    { href: '/admin/categorias', label: 'Categorias' },
    { href: '/admin/experiencias', label: 'Serviços' },
    { href: '/admin/musicas', label: 'Músicas' },
    { href: '/admin/encomendas', label: 'Encomendas' },
    { href: '/admin/pagamentos', label: 'Pagamentos' },
    { href: '/admin/avaliacoes', label: 'Avaliações' },
    { href: '/admin/denuncias', label: 'Denúncias' },
    { href: '/admin/definicoes', label: 'Definições' },
  ];

  function group(arr: WRow[]) {
    const m: { artist_id: number; artistic_name: string; slug: string; music_enabled: boolean; user_id: number; items: WRow[] }[] = [];
    for (const r of arr) {
      let g = m.find((x) => x.artist_id === r.artist_id);
      if (!g) {
        g = { artist_id: r.artist_id, artistic_name: r.artistic_name, slug: r.slug, music_enabled: r.music_enabled, user_id: r.artist_user, items: [] };
        m.push(g);
      }
      g.items.push(r);
    }
    return m;
  }
  const artists = group(rows);

  return (
    <PanelShell nav={nav} title="Músicas autorizadas">
      <p className="muted small" style={{ marginTop: 0 }}>
        A música é opcional: só toca no perfil de quem o administrador ligou («Ligar música» no separador Artistas). Aqui controla-se a lista de cada perfil — adicionar, ver e remover.
      </p>

      {artistOptions.length > 0 ? (
        <div style={{ marginBottom: 20 }}>
          <MusicaAddForm artists={artistOptions} />
        </div>
      ) : (
        <p className="muted">Artistas aparecem aqui depois de aprovados.</p>
      )}

      {artists.map((g) => (
        <div key={g.artist_id} className="box-t" style={{ marginTop: 6 }}>
          <h3 style={{ fontSize: 16, marginBottom: 6 }}>
            {g.artistic_name}{' '}
            <span className={`badge ${g.music_enabled ? 'badge-ok' : 'badge-mute'}`}>{g.music_enabled ? 'A tocar' : 'Desligado'}</span>
          </h3>
          {g.items.length === 0 ? (
            <p className="muted small">Sem músicas</p>
          ) : (
            <div className="table-scroll">
              <table className="nha">
                <thead><tr><th>Título</th><th>Leituras</th><th>Publicada</th><th></th></tr></thead>
                <tbody>
                  {g.items.map((w) => (
                    <tr key={w.id}>
                      <td>{w.title}</td>
                      <td className="num">{Number(w.plays).toLocaleString('pt-PT')}</td>
                      <td className="muted small">{fmtDate(w.created_at)}</td>
                      <td>
                        <ActionButton
                          endpoint="/api/admin"
                          body={{ action: 'musica-del', obraId: w.id }}
                          label="Remover"
                          className="btn btn-sm btn-bad"
                          confirmText={`Remover «${w.title}» do perfil de ${g.artistic_name}?`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}

      {artists.length === 0 ? <p className="muted">Ainda não foi adicionada música a nenhum artista.</p> : null}
    </PanelShell>
  );
}
