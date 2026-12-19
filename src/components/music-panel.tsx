'use client';

import { usePlayer, type Song } from '@/components/player';
import { IconMusic, IconPlay, IconPause } from '@/components/icons';

function EqBars() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="3" y="10" width="3" height="9" rx="1" />
      <rect x="9" y="5" width="3" height="14" rx="1" />
      <rect x="15" y="11" width="3" height="8" rx="1" />
      <rect x="19" y="7" width="2.5" height="11" rx="1" fill="#d99e2b" />
    </svg>
  );
}

/** Painel «Música em Reprodução» do mockup (fundo navy, lista à direita). */
export function MusicPanel({ songs, compactTitle = 'Música em Reprodução' }: { songs: Song[]; compactTitle?: string }) {
  const { queue, index, playing, toggle, playQueue } = usePlayer();
  const current = queue[index];

  return (
    <div className="panel-navy music-panel" id="player-panel">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <IconMusic size={18} style={{ color: '#e9c569' }} />
        <strong style={{ fontSize: 15 }}>{compactTitle}</strong>
      </div>
      {current ? (
        <div className="np">
          {current.thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={current.thumb} alt="" />
          ) : (
            <span className="monogram" aria-hidden="true">{current.artist.slice(0, 2).toUpperCase()}</span>
          )}
          <div style={{ minWidth: 0 }}>
            <div className="t" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{current.title}</div>
            <div className="a" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{current.artist}</div>
          </div>
          <button className="pbtn gold" onClick={toggle} aria-label={playing ? 'Pausar' : 'Reproduzir'} style={{ marginLeft: 'auto' }}>
            {playing ? <IconPause /> : <IconPlay />}
          </button>
        </div>
      ) : (
        <div className="np">
          <span className="monogram" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg></span>
          <div>
            <div className="t">Escolhe uma música</div>
            <div className="a muted" style={{ color: '#cdbf96' }}>Ouve abaixo</div>
          </div>
        </div>
      )}
      {songs.length > 0 ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
            <strong style={{ fontSize: 13.5 }}>Playlist</strong>
            <button className="chip chip-navy btn-sm" style={{ border: '1px solid #3a4a6c', background: 'transparent', color: '#e9c569' }} onClick={() => playQueue(songs, 0)}>
              Ouvir tudo
            </button>
          </div>
          <div className="pl">
            {songs.map((s, i) => (
              <button key={s.id} className={current?.id === s.id ? 'playing' : ''} onClick={() => playQueue(songs, i)}>
                {s.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.thumb} alt="" />
                ) : (
                  <span className="monogram">{s.artist.slice(0, 2).toUpperCase()}</span>
                )}
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span className="ti" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</span>
                  <span className="ar" style={{ display: 'block' }}>{s.artist}</span>
                </span>
                {current?.id === s.id ? <EqBars /> : null}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="small" style={{ color: '#cdbf96', margin: '10px 0 0' }}>
          Ainda não há músicas publicadas. <strong style={{ color: '#fff' }}>Sê o primeiro artista a publicar.</strong>
        </p>
      )}
    </div>
  );
}

export { EqBars };
export type { Song };
