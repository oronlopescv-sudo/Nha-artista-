import Link from 'next/link';
import { q } from '@/lib/db';
import { getSetting } from '@/lib/settings';
import { fileUrl, EmptyState } from '@/components/ui';
import { ArtistCard, ExpCard, TrustBar, type ArtistCardData, type ExpCardData } from '@/components/cards';
import { IconStar, IconArrowR } from '@/components/icons';

export const dynamic = 'force-dynamic';

async function loadPageData() {
  const [featured, populares, exps, quotes, tagline] = await Promise.all([
    q<ArtistCardData & { popularity: number }>(
      `SELECT a.id, a.slug, a.artistic_name, a.country, a.photo_path, a.featured, a.tagline, a.popularity
       FROM artists a WHERE a.status = 'approved'
       ORDER BY a.featured DESC, a.popularity DESC, a.created_at DESC LIMIT 12`,
    ),
    q<ArtistCardData & { popularity: number }>(
      `SELECT a.id, a.slug, a.artistic_name, a.country, a.photo_path, a.featured, a.tagline, a.popularity
       FROM artists a WHERE a.status = 'approved' ORDER BY a.popularity DESC, a.created_at DESC LIMIT 4 OFFSET 0`,
    ),
    q(
      `SELECT e.id, e.kind, e.title, e.description, e.price_cents, a.slug AS artist_slug, a.artistic_name AS artist_name
       FROM experiences e JOIN artists a ON a.id = e.artist_id
       WHERE e.status = 'active' AND a.status = 'approved'
       ORDER BY e.created_at DESC LIMIT 8`,
    ),
    q<{ comment: string; rating: number; fan_name: string; artist_name: string; artist_slug: string }>(
      `SELECT r.comment, r.rating, u.name AS fan_name, a.artistic_name AS artist_name, a.slug AS artist_slug
       FROM reviews r JOIN artists a ON a.id = r.artist_id JOIN users u ON u.id = r.fan_id
       WHERE r.status = 'published' AND length(btrim(r.comment)) > 12
       ORDER BY r.created_at DESC LIMIT 3`,
    ),
    getSetting('hero_tagline'),
  ]);
  return { featured, populares, exps, quotes, tagline };
}

const OCASIOES = [
  { ic: '🎤', tit: 'Encontrar artistas', txt: 'Vê quem está no palco e conhece o trabalho de cada um.', href: '/artistas' },
  { ic: '🎂', tit: 'Oferecer um aniversário especial', txt: 'Felicitações e mensagens gravadas na voz do artista.', href: '/experiencias?tipo=greeting' },
  { ic: '🥂', tit: 'Reservar experiências VIP', txt: 'Jantares exclusivos e encontros à tua medida.', href: '/experiencias?tipo=dinner' },
  { ic: '📅', tit: 'Contratar artistas para eventos', txt: 'Atuações e apresentações para festas e ocasiões privadas.', href: '/experiencias?tipo=show' },
  { ic: '✨', tit: 'Descobrir serviços personalizados', txt: 'Vídeos sob medida, chamadas e mais — definidos por cada artista.', href: '/experiencias' },
];

export default async function Home() {
  const { featured, populares, exps, quotes, tagline } = await loadPageData();
  const heroTagline = tagline || 'Os teus artistas favoritos mais perto de ti.';
  const destaque = featured.slice(0, 6);
  const popularesList = populares.filter((p) => !destaque.some((d) => d.slug === p.slug));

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
            <h1 style={{ fontSize: 'clamp(30px,5.4vw,50px)' }}>{heroTagline}</h1>
            <p className="lead">
              Surpreende alguém especial, oferece momentos inesquecíveis e contrata artistas para as tuas ocasiões especiais.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-blue" href="/artistas">Encontrar artistas</Link>
              <Link className="btn btn-ghost" href="/experiencias">Contratar para eventos</Link>
            </div>
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Nhá Artista' }) }} />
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
              <Link className="chip chip-blue" href="/experiencias">⤳ Serviços</Link>
              <Link className="chip" href="/artistas?sort=populares">★ Populares</Link>
              <Link className="chip" href="/artistas?sort=novos">🌍 Novos</Link>
            </div>
          </div>
        </div>
      </section>

      {/* OCASIÕES — o que podes fazer aqui (definição do dono) */}
      <section className="section" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(168px,1fr))', gap: 10 }}>
            {OCASIOES.map((o) => (
              <Link key={o.tit} href={o.href} className="card" style={{ padding: 14, textDecoration: 'none', color: 'inherit' }}>
                <div style={{ fontSize: 22 }}>{o.ic}</div>
                <strong style={{ display: 'block', fontSize: 14, marginTop: 4 }}>{o.tit}</strong>
                <span className="muted small" style={{ display: 'block', marginTop: 2 }}>{o.txt}</span>
              </Link>
            ))}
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

      {/* SERVIÇOS PARA CONTRATAR + CTA MEMBRO */}
      <section className="section" id="experiencias">
        <div className="wrap">
          <div className="section-head">
            <span className="section-title">
              <IconStar size={22} style={{ color: 'var(--gold)' }} />
              Serviços para contratar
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
                  title="Os serviços entram aqui"
                  text="Vídeos personalizados, chamadas, encontros — cada artista configura as suas próprias ofertas, com preço e condições."
                  href="/artistas"
                  cta="Descobrir artistas"
                />
              )}
            </div>
            <div className="panel-navy cta-member" style={{ minHeight: 200 }}>
              <div className="txt">
                <span className="script-mark" style={{ color: '#e9c569' }}>Torna-te membro<br />da Nhá Artista!</span>
                <p className="small" style={{ color: '#c9cedb', margin: 0 }}>
                  Acede a conteúdos exclusivos, contratações especiais e muito mais.
                </p>
                <Link className="btn btn-gold" href="/registar">Registar agora</Link>
              </div>
              <div className="art" aria-hidden="true" />
            </div>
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
