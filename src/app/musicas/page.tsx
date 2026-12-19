import { q } from '@/lib/db';
import { PageTitle, EmptyState, fileUrl } from '@/components/ui';
import { TrackList, type TrackData } from '@/components/track-list';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Músicas' };

export default async function MusicasPage() {
  const tracks = await q<TrackData>(
    `SELECT w.id, w.title, w.plays, w.storage_path, a.artistic_name AS artist_name, a.slug AS artist_slug, a.photo_path AS artist_photo
     FROM works w JOIN artists a ON a.id = w.artist_id
     WHERE w.kind = 'music' AND w.status = 'published' AND a.status = 'approved' AND w.source = 'upload'
     ORDER BY w.created_at DESC LIMIT 200`,
  );

  return (
    <main className="wrap section" style={{ minHeight: '60vh' }}>
      <PageTitle title="Músicas" sub="Tudo que os artistas já publicaram — ouves aqui no site, sem sair da página. Usa a barra de leitura abaixo." />
      {tracks.length > 0 ? (
        <div className="card" style={{ padding: 10 }}>
          <TrackList tracks={tracks} />
        </div>
      ) : (
        <EmptyState
          title="Ainda não há músicas publicadas"
          text="Publica as tuas músicas no perfil de artista — os fãs ouvem tudo aqui."
          href="/registar/artista"
          cta="Registar como artista"
          icon="music"
        />
      )}
      {tracks.length > 0 ? (
        <p className="muted small" style={{ marginTop: 12 }}>
          Queres ouvir por artista? <Link href="/artistas">Descobre todas as fichas</Link> — cada um tem o
          seu leitor.
        </p>
      ) : null}
    </main>
  );
}
