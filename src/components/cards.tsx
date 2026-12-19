import Link from 'next/link';
import { fileUrl, Monogram, kindLabel } from '@/components/ui';
import { IconStar, IconPin } from '@/components/icons';
import { eur } from '@/lib/format';
import { TRUST_ITEMS } from '@/components/footer';

export type ArtistCardData = {
  id: number;
  slug: string;
  artistic_name: string;
  country: string;
  photo_path: string | null;
  featured: boolean;
  tagline?: string | null;
};

export function ArtistCard({ a }: { a: ArtistCardData }) {
  const img = fileUrl(a.photo_path);
  return (
    <Link href={`/artistas/${a.slug}`} className="artist-card">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt={`Fotografia de ${a.artistic_name}`} loading="lazy" />
      ) : (
        <Monogram name={a.artistic_name} />
      )}
      <div className="artist-shade" />
      <div className="artist-info">
        <div className="name">
          <span>{a.artistic_name}</span>
          {a.featured ? <IconStar size={16} className="artist-star" /> : null}
        </div>
        {a.country ? (
          <span className="where">
            <IconPin size={13} />
            {a.country}
          </span>
        ) : null}
        {a.tagline ? <span className="where small" style={{ display: 'block', opacity: 0.95 }}>{a.tagline}</span> : null}
        <span className="where small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#e9c569' }}>
          Ver perfil
        </span>
      </div>
    </Link>
  );
}

export type ExpCardData = {
  id: number;
  artist_slug: string;
  artist_name: string;
  kind: string;
  title: string;
  description: string;
  price_cents: number;
  image_path?: string | null;
};

export function ExpCard({ e }: { e: ExpCardData }) {
  const img = fileUrl(e.image_path ?? null);
  return (
    <Link href={`/experiencias/${e.id}`} className="card exp-card">
      <div className="exp-media">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" loading="lazy" />
        ) : (
          <div className="exp-media-empty monogram" aria-hidden="true">✦</div>
        )}
      </div>
      <div className="exp-body">
        <span className="exp-kind">{kindLabel(e.kind)}</span>
        <h3 style={{ fontSize: 15.5 }}>{e.title}</h3>
        {e.description ? <span className="muted small" style={{ display: 'block', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.description}</span> : null}
        <div className="exp-price">{eur(e.price_cents)}</div>
        <span className="btn btn-blue btn-sm" style={{ marginTop: 8, alignSelf: 'flex-start' }}>
          Contratar
        </span>
      </div>
    </Link>
  );
}

/** Faixa de confiança do mockup (fundo navy). */
export function TrustBar() {
  return (
    <section className="section" aria-label="Confiança">
      <div className="wrap">
        <div className="trustbar">
          <div className="row">
            {TRUST_ITEMS.map((t) => (
              <div className="trust-item" key={t.label}>
                <span className="ic" aria-hidden="true">{t.ic}</span>
                {t.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
