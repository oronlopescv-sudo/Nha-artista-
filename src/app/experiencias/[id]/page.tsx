import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one, q } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { getCommissionRate } from '@/lib/settings';
import { eur, fmtDateTime, KIND_LABELS } from '@/lib/format';
import { fileUrl, Monogram, Stars } from '@/components/ui';
import { BookingForm, type SlotOpt } from '@/components/booking-form';
import { ArtistaSocial, ReportButton } from '@/components/artist-tools';

export const dynamic = 'force-dynamic';

export default async function ExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const exp = await one<{
    artist_id: number; kind: string; title: string; description: string; duration_min: number; price_cents: number; booking_mode: string; status: string;
    artistic_name: string; artist_slug: string; artist_photo: string | null; country: string; social: Record<string, string>;
  }>(
    `SELECT e.artist_id, e.kind, e.title, e.description, e.duration_min, e.price_cents, e.booking_mode, e.status,
            a.artistic_name, a.slug AS artist_slug, a.photo_path AS artist_photo, a.country, a.social_links AS social
     FROM experiences e JOIN artists a ON a.id = e.artist_id WHERE e.id = $1`,
    [id],
  );
  if (!exp || exp.status !== 'active') notFound();

  const [slots, reviewAggEx, user, hasStripeSetting, artistExpStats] = await Promise.all([
    q<{ id: number; starts_at: string }>(
      `SELECT id, starts_at FROM availability WHERE artist_id = $1 AND booked_by IS NULL AND starts_at > now() ORDER BY starts_at LIMIT 12`,
      [exp.artist_id],
    ),
    q<{ c: string; avg: string | null }>(
      `SELECT count(*)::text c, avg(rating)::text avg FROM reviews r JOIN artists a ON a.id = r.artist_id WHERE a.id = $1 AND r.status = 'published'`,
      [exp.artist_id],
    ),
    getSessionUser(),
    (async () => !!process.env.STRIPE_SECRET_KEY)(),
    q<{ total: string }>(
      `SELECT count(*)::text total FROM bookings b WHERE b.artist_id = $1 AND b.status IN ('confirmed','completed')`,
      [exp.artist_id],
    ),
  ]);

  const rate = await getCommissionRate();

  const slotOpts: SlotOpt[] = slots.map((s) => ({ id: s.id, starts_at: s.starts_at, label: fmtDateTime(s.starts_at) }));
  const avg = Number(reviewAggEx[0]?.avg ?? 0);
  const nRev = Number(reviewAggEx[0]?.c ?? 0);
  const reserveCount = Number(artistExpStats[0]?.total ?? 0);

  const expJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: exp.title,
    description: exp.description,
    offers: { '@type': 'Offer', price: (exp.price_cents / 100).toFixed(2), priceCurrency: 'EUR', availability: 'https://schema.org/InStock' },
  };

  return (
    <main className="wrap section" style={{ minHeight: '70vh' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(expJsonLd) }} />
      <nav className="muted small" style={{ marginBottom: 12 }} aria-label="Localização">
        <Link href="/experiencias">Serviços</Link> {' / '}
        <Link href={`/artistas/${exp.artist_slug}`}>{exp.artistic_name}</Link>
      </nav>
      <div className="two-col">
        <div>
          <h1 style={{ fontSize: 'clamp(26px,4.2vw,38px)' }}>{exp.title}</h1>
          <div className="chips" style={{ margin: '10px 0 14px' }}>
            <span className="badge badge-gold">{KIND_LABELS[exp.kind]}</span>
            <span className="badge badge-mute">{exp.duration_min} min</span>
            <span className="badge badge-mute">{exp.booking_mode === 'slot' ? 'com data marcada' : 'sem data fixa'}</span>
            {reserveCount > 0 ? <span className="badge badge-ok">{reserveCount} contratações concluídas do artista</span> : null}
          </div>
          {exp.description ? <p style={{ maxWidth: '62ch', color: 'var(--ink-2)', whiteSpace: 'pre-line' }}>{exp.description}</p> : null}

          <div className="card" style={{ padding: 16, marginTop: 16, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="profile-photo" style={{ width: 64, height: 64, border: 'none' }}>
              {fileUrl(exp.artist_photo) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl(exp.artist_photo)!} alt={`Fotografia de ${exp.artistic_name}`} />
              ) : (
                <Monogram name={exp.artistic_name} />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <strong>
                <Link href={`/artistas/${exp.artist_slug}`} style={{ textDecoration: 'none' }}>{exp.artistic_name}</Link>
              </strong>
              <div className="muted small">
                {exp.country ? `🌍 ${exp.country}` : null}
                {nRev > 0 ? (
                  <>
                    {' · '}
                    <Stars rating={avg} size={13} /> {avg.toFixed(1)} ({nRev})
                  </>
                ) : null}
              </div>
            </div>
            <ArtistaSocial social={exp.social ?? {}} />
            <ReportButton kind="artist" targetId={exp.artist_id} />
          </div>

          {/* Contratar */}
          <div style={{ marginTop: 16 }} id="reservar">
            <BookingForm
              experienceId={id}
              bookingMode={exp.booking_mode as 'slot' | 'anytime'}
              kind={exp.kind}
              minBrief={exp.kind === 'custom_video'}
              slots={slotOpts}
              logged={!!user}
              loginUser={user?.name ?? ''}
              artistName={exp.artistic_name}
              experienceTitle={exp.title}
              price={eur(exp.price_cents)}
              hasStripe={hasStripeSetting}
              login={user?.email ?? ''}
            />
          </div>
        </div>

        <aside>
          <div className="card" style={{ padding: 18, position: 'sticky', top: 78 }}>
            <div className="box-t" style={{ marginBottom: 8 }}>
              <span className="muted small">A pagar</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span>Serviço</span>
              <strong className="num">{eur(exp.price_cents)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }} className="muted small">
              <span>Comissão da plataforma ({rate}%)</span>
              <span className="num">{eur(Math.round((exp.price_cents * rate) / 100))}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderTop: '1px solid var(--line)', marginTop: 8 }}>
              <span className="muted small">O artista recebe</span>
              <span className="num">{eur(exp.price_cents - Math.round((exp.price_cents * rate) / 100))}</span>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid var(--line)' }} />
            <ul className="muted small" style={{ paddingLeft: 18, margin: '10px 0 0' }}>
              <li>Pagamento seguro à plataforma</li>
              {['video_call', 'call'].includes(exp.kind) ? (
                <li>A chamada realiza-se fora do site (ex.: WhatsApp ou Zoom) — a equipa agenda com o artista e contigo</li>
              ) : ['custom_video', 'video_message', 'greeting'].includes(exp.kind) ? (
                <li>Recebes a gravação no prazo combinado</li>
              ) : null}
              <li>Reembolso automático se o artista recusar</li>
              <li>Avaliação final da contratação</li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
