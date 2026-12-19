import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one, q } from '@/lib/db';
import { fileUrl, Monogram } from '@/components/ui';
import { VideoTile } from '@/components/track-list';

export const dynamic = 'force-dynamic';

const YT_RE = /^yt:(.+)$/;

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const video = await one<{
    id: number; title: string; source: string; storage_path: string | null; duration_sec: number | null; plays: number;
    artist_id: number; artistic_name: string; artist_slug: string; artist_photo: string | null;
  }>(
    `SELECT w.id, w.title, w.source, w.storage_path, w.duration_sec, w.plays,
            a.id AS artist_id, a.artistic_name, a.slug AS artist_slug, a.photo_path AS artist_photo
     FROM works w JOIN artists a ON a.id = w.artist_id
     WHERE w.id = $1 AND w.kind = 'video' AND w.status = 'published' AND a.status = 'approved'`,
    [id],
  );
  if (!video) notFound();

  await q(`UPDATE works SET plays = plays + 1 WHERE id = $1`, [video.id]);

  const mais = await q<Parameters<typeof VideoTile>[0]['v']>(
    `SELECT w.id, w.title, w.storage_path, a.artistic_name AS artist_name, a.slug AS artist_slug, a.photo_path AS artist_photo
     FROM works w JOIN artists a ON a.id = w.artist_id
     WHERE w.artist_id = $1 AND w.kind = 'video' AND w.status = 'published' AND w.id <> $2
     ORDER BY w.created_at DESC LIMIT 6`,
    [video.artist_id, video.id],
  );

  const yt = video.storage_path ? YT_RE.exec(video.storage_path)?.[1] ?? null : null;

  return (
    <main className="wrap section" style={{ minHeight: '70vh' }}>
      <nav className="muted small" style={{ marginBottom: 12 }}>
        <Link href="/videos">Vídeos</Link> {' / '}
        <Link href={`/artistas/${video.artist_slug}`}>{video.artistic_name}</Link>
      </nav>
      <div className="two-col">
        <div>
          <div className="card" style={{ overflow: 'hidden' }}>
            <div style={{ position: 'relative', aspectRatio: '16 / 9', background: '#000' }}>
              {yt ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}?rel=0`}
                  title={video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
                />
              ) : video.storage_path && fileUrl(video.storage_path) ? (
                // eslint-disable-next-line jsx-a11y/media-has-caption
                <video
                  src={fileUrl(video.storage_path)!}
                  controls
                  playsInline
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
                />
              ) : (
                <span className="monogram">vídeo indisponível</span>
              )}
            </div>
          </div>
          <h1 style={{ fontSize: 'clamp(22px,3.6vw,30px)', marginTop: 14 }}>{video.title}</h1>
          <div className="chips" style={{ margin: '8px 0 14px' }}>
            <Link className="chip" href={`/artistas/${video.artist_slug}`}>
              {video.artist_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl(video.artist_photo)!} alt="" style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }} />
              ) : null}
              {video.artistic_name}
            </Link>
            <span className="badge badge-mute">{video.plays.toLocaleString('pt-PT')} leituras</span>
          </div>
        </div>
        <aside>
          <h2 style={{ fontSize: 18, marginBottom: 10 }}>Mais de {video.artistic_name}</h2>
          {mais.length > 0 ? (
            <div style={{ display: 'grid', gap: 10 }}>
              {mais.map((v) => (
                <VideoTile key={v.id} v={v} />
              ))}
            </div>
          ) : (
            <p className="muted small">Sem outros vídeos — <Link href={`/artistas/${video.artist_slug}`}>vê a ficha completa</Link>.</p>
          )}
        </aside>
      </div>
    </main>
  );
}
