'use client';

import { usePlayer, type Song } from '@/components/player';
import { fileUrl } from '@/components/ui';
import { IconPlay, IconVideo } from '@/components/icons';

export type TrackData = {
  id: number;
  title: string;
  plays: number;
  artist_name: string;
  artist_slug: string;
  storage_path: string | null;
  artist_photo: string | null;
};

export function toSong(t: TrackData): Song | null {
  if (!t.storage_path) return null;
  return {
    id: t.id,
    title: t.title,
    artist: t.artist_name,
    artistSlug: t.artist_slug,
    src: fileUrl(t.storage_path) ?? '',
    thumb: fileUrl(t.artist_photo),
  };
}

/** Lista de faixas com leitura pelo leitor global. */
export function TrackList({ tracks, compact = false }: { tracks: TrackData[]; compact?: boolean }) {
  const { playQueue, queue, index, playing, toggle } = usePlayer();
  const songs = tracks.map(toSong).filter((s): s is Song => !!s);
  if (!songs.length) return null;

  return (
    <div className="tracklist">
      {tracks.map((t, i) => {
        const activeTrack = queue[index]?.id === t.id;
        return (
          <button
            key={t.id}
            className={`track ${activeTrack ? 'active' : ''}`}
            onClick={() => (activeTrack ? toggle() : playQueue(songs, i))}
            aria-label={`${activeTrack && playing ? 'Pausar' : 'Reproduzir'} ${t.title} de ${t.artist_name}`}
          >
            <span style={{ position: 'relative', flex: 'none' }}>
              {fileUrl(t.artist_photo) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="cover" src={fileUrl(t.artist_photo)!} alt="" />
              ) : (
                <span className="monogram" aria-hidden="true">♪</span>
              )}
              {!(activeTrack && playing) ? (
                <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', filter: 'drop-shadow(0 1px 3px rgba(0,0,0,.5))' }}>
                  <IconPlay size={18} />
                </span>
              ) : null}
            </span>
            <span style={{ minWidth: 0 }}>
              <span className="ti" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</span>
              <span className="ar" style={{ display: 'block' }}>{t.artist_name}</span>
            </span>
            {activeTrack && playing ? <EqBarsSmall /> : null}
            {!compact ? (
              <span className="ar num" style={{ marginLeft: 'auto', fontSize: 12 }}>
                {t.plays.toLocaleString('pt-PT')} leituras
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function EqBarsSmall() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-label="A tocar" style={{ flex: 'none', color: 'var(--gold-strong)' }}>
      <rect x="3" y="10" width="3" height="9" rx="1" />
      <rect x="9" y="5" width="3" height="14" rx="1" />
      <rect x="15" y="11" width="3" height="8" rx="1" />
    </svg>
  );
}

/** Cartão de vídeo (YouTube embutido ou ficheiro MP4). */
export function VideoTile({ v }: { v: { id: number; title: string; artist_name: string; artist_slug: string; storage_path: string | null; artist_photo: string | null } }) {
  const isYT = v.storage_path?.startsWith('yt:');
  const href = `/videos/${v.id}`;
  const thumb = fileUrl(v.artist_photo);
  return (
    <a href={href} className="card" style={{ textDecoration: 'none', overflow: 'hidden', color: 'inherit', display: 'block' }}>
      <div style={{ position: 'relative', aspectRatio: '16 / 9', background: 'var(--navy-2)' }}>
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }} />
        ) : (
          <span className="monogram"><IconVideo size={26} /></span>
        )}
        <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 46, height: 46, borderRadius: '50%', background: 'var(--gold)', color: '#131313' }}>
            <IconPlay size={20} />
          </span>
        </span>
        {isYT ? <span className="badge badge-mute" style={{ position: 'absolute', bottom: 8, left: 8, fontSize: 10.5, background: '#000', color: '#fff' }}>YouTube</span> : null}
      </div>
      <div style={{ padding: '10px 14px 13px' }}>
        <strong style={{ fontSize: 14, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.title}</strong>
        <span className="muted small">{v.artist_name}</span>
      </div>
    </a>
  );
}
