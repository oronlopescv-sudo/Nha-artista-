import { q } from '@/lib/db';
import { PageTitle, EmptyState } from '@/components/ui';
import { VideoTile } from '@/components/track-list';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vídeos' };

type VRow = { id: number; title: string; storage_path: string | null; artist_name: string; artist_slug: string; artist_photo: string | null };

export default async function VideosPage() {
  const videos = await q<VRow>(
    `SELECT w.id, w.title, w.storage_path, a.artistic_name AS artist_name, a.slug AS artist_slug, a.photo_path AS artist_photo
     FROM works w JOIN artists a ON a.id = w.artist_id
     WHERE w.kind = 'video' AND w.status = 'published' AND a.status = 'approved'
     ORDER BY w.created_at DESC LIMIT 60`,
  );

  return (
    <main className="wrap section" style={{ minHeight: '60vh' }}>
      <PageTitle title="Vídeos" sub="Clips publicados pelos artistas — do YouTube e do sítio da Nhá Artista." />
      {videos.length > 0 ? (
        <div className="grid grid-cards">
          {videos.map((v) => (
            <VideoTile key={v.id} v={v} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Ainda não há vídeos publicados"
          text="Publica os teus clips no perfil de artista."
          href="/registar/artista"
          cta="Registar como artista"
          icon="play"
        />
      )}
      {videos.length > 0 ? (
        <p className="muted small" style={{ marginTop: 12 }}>
          Queres ver mais? <Link href="/musicas">Ouve as músicas</Link> ou <Link href="/artistas">descobre os artistas</Link>.
        </p>
      ) : null}
    </main>
  );
}
