import Link from 'next/link';
import { q } from '@/lib/db';
import { getSetting } from '@/lib/settings';
import { eur } from '@/lib/format';
import { fileUrl, EmptyState, kindLabel } from '@/components/ui';
import { ArtistCard, ExpCard, TrustBar, type ArtistCardData, type ExpCardData } from '@/components/cards';
import { MusicPanel } from '@/components/music-panel';
import type { Song } from '@/components/player';
import { IconStar, IconArrowR } from '@/components/icons';

export const dynamic = 'force-dynamic';

type WorkRow = {
  id: number; title: string; artist_name: string; artist_slug: string; storage_path: string | null; photo_path: string | null; artist_names: string;
};

async function loadPageData() {
  const [featured, populares, novas, exps, musicas, videos, quotes, tagline] = await Promise.all([
    q<ArtistCardData & { popularity: number }>(
      `SELECT a.id, a.slug, a.artistic_name, a.country, a.photo_path, a.featured, a.popularity
       FROM artists a WHERE a.status = 'approved'
       ORDER BY a.featured DESC, a.popularity DESC, a.created_at DESC LIMIT 12`,
    ),
    q<ArtistCardData & { popularity: number }>(
      `SELECT a.id, a.slug, a.artistic_name, a.country, a.photo_path, a.featured, a.popularity
       FROM artists a WHERE a.status = 'approved' ORDER BY a.popularity DESC, a.created_at DESC LIMIT 4 OFFSET 0`,
    ),
    q<ArtistCardData & { popularity: number }>(
      `SELECT a.id, a.slug, a.artistic_name, a.country, a.photo_path, a.featured, false AS featured_marker
       FROM artists a WHERE a.status = 'approved' ORDER BY a.created_at DESC LIMIT 4 OFFSET 0`,
    ),
    q(
      `SELECT e.id, e.kind, e.title, e.description, e.price_cents, a.slug AS artist_slug, a.artistic_name AS artist_name
       FROM experiences e JOIN artists a ON a.id = e.artist_id
       WHERE e.status = 'active' AND a.status = 'approved'
       ORDER BY e.created_at DESC LIMIT 8`,
    ),
    q<WorkRow>(
      `SELECT w.id, w.title, w.storage_path, a.artistic_name AS artist_name, a.slug AS artist_slug, a.artistic_name AS artist_names, a.photo_path
       FROM works w JOIN artists a ON a.id = w.artist_id
       WHERE w.kind = 'music' AND w.status = 'published' AND a.status = 'approved'
       ORDER BY w.plays DESC, w.created_at DESC LIMIT 8`,
    ),
    q<WorkRow>(
      `SELECT w.id, w.title, w.storage_path, a.artistic_name AS artist_name, a.slug AS artist_slug, a.artistic_name AS artist_names, a.photo_path
       FROM works w JOIN artists a ON a.id = w.artist_id
       WHERE w.kind = 'video' AND w.status = 'published' AND a.status = 'approved'
       ORDER BY w.created_at DESC LIMIT 8`,
    ),
    q<{ comment: string; rating: number; fan_name: string; artist_name: string; artist_slug: string }>(
      `SELECT r.comment, r.rating, u.name AS fan_name, a.artistic_name AS artist_name, a.slug AS artist_slug
       FROM reviews r JOIN artists a ON a.id = r.artist_id JOIN users u ON u.id = r.fan_id
       WHERE r.status = 'published' AND length(btrim(r.comment)) > 12
       ORDER BY r.created_at DESC LIMIT 3`,
    ),
    getSetting('hero_tagline'),
  ]);
  return { featured, populares, novas, exps, musicas, videos, quotes, tagline };
}

export default async function Home() {
  const { featured, populares, exps, musicas, videos, quotes, tagline } = await loadPageData();
  const heroTagline = tagline || 'Descobre os melhores artistas e vive experiências exclusivas!';
  const destaque = featured.slice(0, 6);
  const popularesList = populares.filter((p) => !destaque.some((d) => d.slug === p.slug));

  const songs: Song[] = musicas.map((m) => ({
    id: m.id,
    title: m.title,
    artist: m.artist_name,
    artistSlug: m.artist_slug,
    src: m.storage_path ? fileUrl(m.storage_path)! : '',
    thumb: fileUrl(m.photo_path),
  })).filter((s) => s.src);
  const vidList = videos.map((v) => ({
    id: v.id,
    title: v.title,
    artist: v.artist_name,
    artistSlug: v.artist_slug,
  }));

  return (
    <main>
      {/* HERO — foto grande à direita, texto à esquerda (mockup) */}
      <section className="hero">
        <div className="hero-bg">
          {destaque[0]?.photo_path && fileUrl(destaque[0].photo_path) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fileUrl(destaque[0].photo_path)!} alt="" />
          ) : (
            <div className="hero-fallback" aria-hidden="true">
              <svg className="hero-mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.55" strokeLinecap="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <path d="M12 19v3M8 23h8" />
              </svg>
            </div>
          )}
        </div>
        <div aria-hidden="true" className="hero-deco">
          <span className="script-mark hero-deco-a">Nhá Artista</span>
          <span className="script-mark hero-deco-b">Conecta Talentos com Fãs</span>
        </div>
        <div className="wrap">
          <div className="hero-inner">
            <h1 style={{ fontSize: 'clamp(30px,5.4vw,50px)' }}>
              {heroTagline.split('exclusivas!')[0]}
              {heroTagline.includes('exclusivas!') ? <span className="gold">exclusivas!</span> : null}
            </h1>
            <p className="lead">
              Música, encontros e experiências com os teus artistas — tudo num só lugar.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-gold" href="/artistas">Explorar artistas</Link>
              <Link className="btn btn-ghost" href="/videos">Ver vídeos</Link>
            </div>
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'MusicGroup', name: 'Nhá Artista' }) }} />
      </section>

      {/* Pesquisa + filtros rápidos (mockup) */}
      <section className="section" style={{ paddingTop: 0, marginTop: -26 }}>
        <div className="wrap">
          <div className="card" style={{ padding: 14, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <form className="searchbar" action="/artistas" method="GET" role="search">
              <span className="muted" aria-hidden="true">🔍</span>
              <input name="q" placeholder="Pesquisar artista..." aria-label="Pesquisar artista" />
            </form>
            <div className="chips">
              <Link className="chip" href="/artistas" aria-pressed="true">✦ Todos</Link>
              <Link className="chip chip-blue" href="/musicas">♪ Músicas</Link>
              <Link className="chip" href="/artistas?sort=novos">🌍 Novos</Link>
              <Link className="chip" href="/artistas?sort=populares">★ Populares</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ARTISTAS EM DESTAQUE */}
      <section className="section" id="destaque">
        <div className="wrap">
          <div className="section-head">
            <span className="section-title">
              <IconStar size={22} style={{ color: 'var(--gold)' }} />
              Artistas em destaque
            </span>
            <Link className="muted small" href="/artistas" style={{ fontWeight: 700, textDecoration: 'none' }}>
              Ver todos <IconArrowR size={15} style={{ verticalAlign: -2 }} />
            </Link>
          </div>
          {destaque.length > 0 ? (
            <div className="grid artist-grid">
              {destaque.map((a) => (
                <ArtistCard key={a.id} a={a} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Os artistas em destaque entram aqui"
              text="Em breve: cartões com fotografia, nome e país. Seres artista? Regista-te e aparece no palco principal."
              href="/registar/artista"
              cta="Registar como artista"
            />
          )}
        </div>
      </section>

      {popularesList.length > 0 && popularSection(popularesList)}

      {/* EXPERIÊNCIAS + CTA MEMBRO */}
      <section className="section" id="experiencias">
        <div className="wrap">
          <div className="section-head">
            <span className="section-title">
              <IconStar size={22} style={{ color: 'var(--gold)' }} />
              Experiências disponíveis
            </span>
            <Link className="muted small" href="/experiencias" style={{ fontWeight: 700, textDecoration: 'none' }}>
              Ver todos <IconArrowR size={15} style={{ verticalAlign: -2 }} />
            </Link>
          </div>
          <div className="two-col">
            <div>
              {exps.length > 0 ? (
                <div className="grid grid-cards exp-nb">
                  {(exps as unknown as ExpCardData[]).slice(0, 6).map((e) => (
                    <ExpCard key={e.id} e={e} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="As experiências entram aqui"
                  text="Chamadas de vídeo, vídeos personalizados, encontros — cada artista configura as suas próprias ofertas."
                  href="/artistas"
                  cta="Descobrir artistas"
                />
              )}
            </div>
            <div className="panel-navy cta-member" style={{ minHeight: 200 }}>
              <div className="txt">
                <span className="script-mark" style={{ color: '#e9c569' }}>Torna-te membro<br />da Nhá Artista!</span>
                <p className="small" style={{ color: '#c9cedb', margin: 0 }}>
                  Acede a conteúdos exclusivos, reservas especiais e muito mais.
                </p>
                <Link className="btn btn-gold" href="/registar">Registar agora</Link>
              </div>
              <div className="art" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* MÚSICAS + PLAYER (dois colunas como mockup) */}
      <section className="section">
        <div className="wrap">
          <div className="two-col">
            <div>
              <div className="section-head">
                <span className="section-title">♪ Músicas & vídeos</span>
                <Link className="muted small" href="/musicas" style={{ fontWeight: 700, textDecoration: 'none' }}>
                  Ver tudo <IconArrowR size={15} style={{ verticalAlign: -2 }} />
                </Link>
              </div>
              {vidList.length === 0 && songs.length === 0 ? (
                <EmptyState
                  title="Aqui vêm as músicas e vídeos"
                  text="Quando os artistas publicarem, ouves tudo aqui — no site, sem sair da página."
                  icon="music"
                  href="/registar/artista"
                  cta="Publicar como artista"
                />
              ) : vidList.length === 0 ? null : (
                <div className="grid grid-cards" style={{ marginBottom: 16 }}>
                  {vidList.slice(0, 4).map((v) => (
                    <Link key={v.id} href={`/videos/${v.id}`} className="card" style={{ padding: 14, textDecoration: 'none', display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span className="monogram" style={{ width: 46, height: 46, borderRadius: 9, flex: 'none', fontSize: 16 }}>▶</span>
                      <span style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: 14 }}>{v.title}</strong>
                        <span className="muted small" style={{ display: 'block' }}>{v.artist}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <MusicPanel songs={songs} />
          </div>
        </div>
      </section>

      {/* TESTEMUNHOS (só com avaliações reais) */}
      {quotes.length > 0 && testimonials(quotes)}

      <TrustBar />
    </main>
  );
}

function popularSection(list: (ArtistCardData & { popularity: number })[]) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="section-head">
          <span className="section-title">Populares agora</span>
        </div>
        <div className="grid artist-grid-4">
          {list.slice(0, 4).map((a) => (
            <ArtistCard key={a.id} a={a} />
          ))}
        </div>
      </div>
    </section>
  );
}

function testimonials(quotes: { comment: string; rating: number; fan_name: string; artist_name: string; artist_slug: string }[]) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="section-head">
          <span className="section-title">O que dizem os fãs</span>
        </div>
        <div className="grid grid-cards" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
          {quotes.map((r, i) => (
            <blockquote className="card" key={i} style={{ margin: 0, padding: 18 }}>
              <IconStar size={16} style={{ color: 'var(--gold)' }} />
              <IconStar size={16} style={{ color: 'var(--gold)' }} />
              <IconStar size={16} style={{ color: 'var(--gold)' }} />
              <IconStar size={16} style={{ color: 'var(--gold)' }} />
              <IconStar size={16} style={{ color: 'var(--gold)' }} />
              <p className="small" style={{ margin: '10px 0 8px' }}>“{r.comment}”</p>
              <footer className="muted small">
                {r.fan_name} — fã de{' '}
                <Link href={`/artistas/${r.artist_slug}`} style={{ fontWeight: 700 }}>{r.artist_name}</Link>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
