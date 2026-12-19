import { q, one } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { ObraForm } from '@/components/painel-tools';
import { ActionButton } from '@/components/action-button';
import { fmtDate } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Publicações' };

type WRow = { id: number; kind: string; title: string; plays: number; status: string; storage_path: string | null; created_at: string };

export default async function PublicacoesPage() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{ id: number; music_enabled: boolean }>(`SELECT id, music_enabled FROM artists WHERE user_id = $1`, [user.id]);
  if (!a) return null;
  const badge = await artistBadges(a.id, user.id);
  const works = await q<WRow>(
    `SELECT id, kind, title, plays, status, storage_path, created_at::text FROM works WHERE artist_id = $1 ORDER BY created_at DESC`,
    [a.id],
  );

  const mus = works.filter((w) => w.kind === 'music');
  const vid = works.filter((w) => w.kind === 'video');

  return (
    <PanelShell nav={painelNav(badge)} title="Publicações">
      <div className="two-col" style={{ alignItems: 'start' }}>
        <div>
          <h2 style={{ fontSize: 19, marginBottom: 10 }}>Músicas ({mus.length})</h2>
          <div className="card" style={{ padding: 10, display: 'grid', gap: 2 }}>
            {mus.length === 0 ? (
              <p className="muted small" style={{ padding: 10 }}>Ainda não publicou músicas.</p>
            ) : (
              mus.map((w) => (
                <div key={w.id} className="noti" style={{ flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div className="tit">{w.title}</div>
                    <div className="bdy">{w.plays.toLocaleString('pt-PT')} leituras · publicada {fmtDate(w.created_at)}</div>
                  </div>
                  <ActionButton endpoint="/api/painel" body={{ action: 'obra-del', obraId: w.id }} label="Apagar" className="btn btn-sm btn-bad" confirmText={`Apagar «${w.title}»?`} />
                </div>
              ))
            )}
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            As tuas músicas tocam no teu perfil quando a equipa {a.music_enabled ? 'liga o teu reprodutor:' : 'ligar o teu reprodutor.'}{' '}
            {a.music_enabled ? <strong>está ligado — os visitantes ouvem-nas na tua ficha.</strong> : 'o reprodutor está desligado; quando ligarem, os visitantes ouvem-nas na tua ficha.'}
          </p>

          <h2 style={{ fontSize: 19, margin: '18px 0 10px' }}>Vídeos ({vid.length})</h2>
          <div className="card" style={{ padding: 10, display: 'grid', gap: 2 }}>
            {vid.length === 0 ? (
              <p className="muted small" style={{ padding: 10 }}>Ainda não publicou vídeos.</p>
            ) : (
              vid.map((w) => (
                <div key={w.id} className="noti" style={{ flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div className="tit">{w.title}</div>
                    <div className="bdy">{w.plays.toLocaleString('pt-PT')} leituras · {fmtDate(w.created_at)} · {w.storage_path?.startsWith('yt:') ? 'YouTube' : 'ficheiro'}</div>
                  </div>
                  <ActionButton endpoint="/api/painel" body={{ action: 'obra-del', obraId: w.id }} label="Apagar" className="btn btn-sm btn-bad" confirmText={`Apagar «${w.title}»?`} />
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          <ObraForm kind="music" />
          <ObraForm kind="video" />
        </div>
      </div>
    </PanelShell>
  );
}
