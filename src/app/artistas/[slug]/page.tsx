import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { one, q } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { fileUrl, Monogram, kindLabel, EmptyState, Stars, Badge } from '@/components/ui';
import { ExpCard, type ExpCardData } from '@/components/cards';
import { TrackList, VideoTile, type TrackData } from '@/components/track-list';
import { ProfilePlayer } from '@/components/profile-player';
import { ArtistaSocial, FavoriteButton, ReportButton } from '@/components/artist-tools';
import { fmtDateTime } from '@/lib/format';
import { IconCalendar } from '@/components/icons';

export const dynamic = 'force-dynamic';

const GALLERY_MAX = 6;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await one<{ artistic_name: string; tagline: string }>(
    `SELECT artistic_name, tagline FROM artists WHERE slug = $1 AND status = 'approved'`,
    [slug],
  );
  if (!a) return { title: 'Artista' };
  return {
    title: a.artistic_name,
    description: a.tagline || undefined,
  };
}

export default async function ArtistProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const artist = await one<{
    id: number; artistic_name: string; country: string; tagline: string; bio: string; photo_path: string | null; cover_path: string | null; social_links: Record<string, string>; featured: boolean; music_enabled: boolean; category_name: string | null; category_slug: string | null;
  }>(
    `SELECT a.id, a.artistic_name, a.country, a.tagline, a.bio, a.photo_path, a.cover_path, a.social_links, a.featured, a.music_enabled, c.name AS category_name, c.slug AS category_slug
     FROM artists a LEFT JOIN categories c ON c.id = a.category_id
     WHERE a.slug = $1 AND a.status = 'approved'`,
    [slug],
  );
  if (!artist) notFound();

  const [galeria, musicas, videos, exps, slots, reviews, reviewStats, favoris, session, ratingAvg] = await Promise.all([
    q<{ id: number; image_path: string; caption: string }>(
      `SELECT id, image_path, caption FROM gallery WHERE artist_id = $1 ORDER BY created_at DESC LIMIT ${GALLERY_MAX}`,
      [artist.id],
    ),
    q<TrackData>(
      `SELECT w.id, w.title, w.plays, w.storage_path, a.artistic_name AS artist_name, a.slug AS artist_slug, a.photo_path AS artist_photo
       FROM works w JOIN artists a ON a.id = w.artist_id
       WHERE w.artist_id = $1 AND w.kind = 'music' AND w.status = 'published'
       ORDER BY w.created_at DESC`,
      [artist.id],
    ),
    q(
      `SELECT w.id, w.title, w.storage_path, a.artistic_name AS artist_name, a.slug AS artist_slug, a.photo_path AS artist_photo
       FROM works w JOIN artists a ON a.id = w.artist_id
       WHERE w.artist_id = $1 AND w.kind = 'video' AND w.status = 'published'
       ORDER BY w.created_at DESC LIMIT 6`,
      [artist.id],
    ),
    q(
      `SELECT e.id, e.kind, e.title, e.description, e.price_cents, a.slug AS artist_slug, a.artistic_name AS artist_name
       FROM experiences e JOIN artists a ON a.id = e.artist_id
       WHERE e.artist_id = $1 AND e.status = 'active' ORDER BY e.price_cents ASC`,
      [artist.id],
    ),
    q<{ id: number; starts_at: string }>(
      `SELECT id, starts_at FROM availability WHERE artist_id = $1 AND booked_by IS NULL AND starts_at > now() ORDER BY starts_at LIMIT 8`,
      [artist.id],
    ),
    q<{ id: number; rating: number; comment: string; fan_name: string; created_at: string }>(
      `SELECT r.id, r.rating, r.comment, u.name AS fan_name, r.created_at
       FROM reviews r JOIN users u ON u.id = r.fan_id
       WHERE r.artist_id = $1 AND r.status = 'published' AND length(btrim(r.comment)) >= 12
       ORDER BY r.created_at DESC LIMIT 6`,
      [artist.id],
    ),
    q<{ c: string; avg: string | null; fans: string }>(
      `SELECT count(*)::text c, (avg(rating) FILTER (WHERE 1=1))::text avg, count(DISTINCT fan_id)::text fans FROM reviews WHERE artist_id = $1 AND status = 'published'`,
      [artist.id],
    ),
    q<{ artist_id: number }>(`SELECT artist_id FROM favorites WHERE artist_id = $1 LIMIT 1`, [artist.id]),
    getSessionUser(),
    q<{ avg: string | null }>(`SELECT avg(rating)::text avg FROM reviews WHERE artist_id = $1 AND status = 'published'`, [artist.id]),
  ]);

  const avgRating = Number(ratingAvg[0]?.avg ?? 0);
  const nReviews = Number(reviewStats[0]?.c ?? 0);
  const isFan = session?.role === 'fan' || session?.role === 'admin';
  const favorito = favoris.length > 0 && !!session;

  const expsCards = exps as unknown as ExpCardData[];
  const reviewsHtml = reviews.length;

  return (
    <main>
      {/* capa + cabeça do perfil */}
      <div className="wrap section" style={{ paddingBottom: 0 }}>
        <div className="profile-cover">
          {fileUrl(artist.cover_path) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fileUrl(artist.cover_path)!} alt="" />
          ) : (artist.photo_path && fileUrl(artist.photo_path) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fileUrl(artist.photo_path)!} alt="" style={{ filter: 'blur(22px) brightness(0.55) saturate(1.15)', transform: 'scale(1.2)' }} />
          ) : (
            <Monogram name={artist.artistic_name} />
          ))}
        </div>
        <div className="card" style={{ marginTop: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0, borderRadius: 'var(--radius-lg)', paddingTop: 0 }}>
          <div className="profile-head" style={{ padding: '0 18px' }}>
            <div className="profile-photo">
              {fileUrl(artist.photo_path) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl(artist.photo_path)!} alt={`Fotografia de ${artist.artistic_name}`} />
              ) : (
                <Monogram name={artist.artistic_name} />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 260, paddingBottom: 12 }}>
              <h1 style={{ fontSize: 'clamp(24px,4vw,34px)' }}>{artist.artistic_name}</h1>
              <div className="muted small" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
                {artist.country ? <span>🌍 {artist.country}</span> : null}
                {artist.category_name ? <span>♪ {artist.category_name}</span> : null}
                {nReviews > 0 ? (
                  <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                    <Stars rating={avgRating} size={14} />
                    {avgRating.toFixed(1)} · {nReviews} avaliações
                  </span>
                ) : null}
              </div>
              {artist.tagline ? <p style={{ margin: '8px 0 0', maxWidth: '62ch', color: 'var(--ink-2)' }}>{artist.tagline}</p> : null}
            </div>
            <div style={{ display: 'flex', gap: 8, paddingBottom: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <ArtistaSocial social={artist.social_links ?? {}} />
              {isFan ? (
                <>
                  <FavoriteButton artistId={artist.id} initial={favorito} />
                </>
              ) : null}
              <ReportButton kind="artist" targetId={artist.id} label="Denunciar" />
            </div>
          </div>
        </div>
      </div>

      {/* biografia */}
      {artist.bio ? (
        <div className="wrap section" style={{ paddingTop: 14 }}>
          <h2 style={{ fontSize: 21 }}>Sobre {artist.artistic_name}</h2>
          <p className="prose" style={{ color: 'var(--ink-2)', margin: '8px 0 0', whiteSpace: 'pre-line' }}>{artist.bio}</p>
        </div>
      ) : null}

      {/* serviços para contratar */}
      <div className="wrap section" style={{ paddingTop: artist.bio ? 8 : undefined }}>
        <h2 style={{ fontSize: 21, marginBottom: 12 }}>Serviços para contratar</h2>
        {exps.length > 0 ? (
          <div className="grid grid-cards">
            {expsCards.map((e) => (
              <ExpCard key={e.id} e={e} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Ainda sem serviços públicos"
            text="Quando o artista publicar serviços, aparecem aqui com preço e botão para contratar."
          />
        )}
      </div>

      {/* disponibilidade */}
      {slots.length > 0 ? (
        <div className="wrap section" style={{ paddingTop: 0 }}>
          <h2 style={{ fontSize: 21, marginBottom: 4 }}>
            <IconCalendar size={19} style={{ verticalAlign: -3, color: 'var(--gold-strong)' }} /> Próximas franjas livres
          </h2>
          <p className="muted small" style={{ margin: '0 0 10px' }}>Horário de Cabo Verde (UTC-1). Escolhe dentro do serviço certo.</p>
          <div className="slot-grid">
            {slots.map((s) => (
              <a key={s.id} className="slot" href={`/experiencias?artista=${artist.id}#slot`} title="Contratar nesta franja">
                {fmtDateTime(s.starts_at)}
              </a>
            ))}
          </div>
        </div>
      ) : null}

      {/* músicas — reprodutor opcional, ligado pelo administrador para este artista */}
      {artist.music_enabled && musicas.length > 0 ? (
        <div className="wrap section" style={{ paddingTop: 0 }}>
          <h2 style={{ fontSize: 21, marginBottom: 12 }}>Músicas</h2>
          <ProfilePlayer>
            <TrackList tracks={musicas} />
          </ProfilePlayer>
        </div>
      ) : null}

      {/* vídeos */}
      {videos.length > 0 ? (
        <div className="wrap section" style={{ paddingTop: 0 }}>
          <h2 style={{ fontSize: 21, marginBottom: 12 }}>Vídeos de apresentação</h2>
          <div className="grid grid-cards">
            {(videos as Parameters<typeof VideoTile>[0]['v'][]).map((v) => (
              <VideoTile key={v.id} v={v} />
            ))}
          </div>
        </div>
      ) : null}

      {/* galeria */}
      {galeria.length > 0 ? (
        <div className="wrap section" style={{ paddingTop: 0 }}>
          <h2 style={{ fontSize: 21, marginBottom: 12 }}>Galeria</h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
            {galeria.map((g) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={g.id}
                src={fileUrl(g.image_path)!}
                alt={g.caption || `Fotografia de ${artist.artistic_name}`}
                loading="lazy"
                style={{ width: '100%', borderRadius: 10, aspectRatio: '1 / 1', objectFit: 'cover' }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* avaliações */}
      <div className="wrap section" style={{ paddingTop: 0 }}>
        <h2 style={{ fontSize: 21, marginBottom: 12 }}>Avaliações dos fãs {nReviews > 0 ? <span className="muted small">({nReviews})</span> : null}</h2>
        {reviewsHtml > 0 ? (
          <div className="grid grid-cards">
            {reviews.map((r) => (
              <div className="card" key={r.id} style={{ padding: 16 }}>
                <Stars rating={r.rating} />
                <p className="small" style={{ margin: '8px 0' }}>“{r.comment}”</p>
                <footer className="muted small">
                  {r.fan_name} — {fmtDateTime(r.created_at)}
                </footer>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Sem avaliações ainda" text="As avaliações de fãs aparecem aqui após contratações concluídas." />
        )}
      </div>
    </main>
  );
}
