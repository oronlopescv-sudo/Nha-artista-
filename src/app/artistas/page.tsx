import Link from 'next/link';
import { q } from '@/lib/db';
import { PageTitle, EmptyState } from '@/components/ui';
import { ArtistCard, type ArtistCardData } from '@/components/cards';
import { IconSearch } from '@/components/icons';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Catálogo de artistas' };

const PER_PAGE = 24;

const CARD_COLS = 'a.id, a.slug, a.artistic_name, a.country, a.photo_path, a.featured, a.tagline';

type CardData = ArtistCardData & { popularity?: number };

export default async function ArtistasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; pais?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const search = (sp.q ?? '').trim();
  const pais = sp.pais ?? '';
  const sort = sp.sort === 'novos' ? 'novos' : sp.sort === 'populares' ? 'populares' : '';
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const filtrado = !!(search || pais);

  const paises = await q<{ country: string }>(
    `SELECT DISTINCT country FROM artists WHERE status = 'approved' AND country <> '' ORDER BY country`,
  );

  const where = ["a.status = 'approved'"];
  const params: unknown[] = [];
  if (search) {
    params.push(`%${search}%`);
    where.push(`(a.artistic_name ILIKE $${params.length} OR a.tagline ILIKE $${params.length} OR a.bio ILIKE $${params.length})`);
  }
  if (pais) {
    params.push(pais);
    where.push(`a.country = $${params.length}`);
  }
  const whereSql = where.join(' AND ');
  params.push(PER_PAGE);
  params.push((page - 1) * PER_PAGE);

  const artists = await q<CardData>(
    `SELECT ${CARD_COLS}
     FROM artists a WHERE ${whereSql}
     ORDER BY ${sort === 'novos' ? 'a.created_at DESC' : 'a.featured DESC, a.popularity DESC'}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );

  const total = await q<{ c: string }>(`SELECT count(*)::text c FROM artists a WHERE ${whereSql}`, params.slice(0, -2));
  const nTotal = Number(total[0]?.c ?? 0);
  const lastPage = Math.max(1, Math.ceil(nTotal / PER_PAGE));

  /* secções do catálogo (sem filtros ativos): destaque, populares e novos */
  const [destaques, populares, novos] = filtrado
    ? [[], [], []]
    : await Promise.all([
        q<CardData>(`SELECT ${CARD_COLS} FROM artists a WHERE a.status = 'approved' AND a.featured ORDER BY a.popularity DESC, a.created_at DESC LIMIT 4`),
        q<CardData>(`SELECT ${CARD_COLS} FROM artists a WHERE a.status = 'approved' ORDER BY a.popularity DESC, a.created_at DESC LIMIT 4`),
        q<CardData>(`SELECT ${CARD_COLS} FROM artists a WHERE a.status = 'approved' ORDER BY a.created_at DESC LIMIT 4`),
      ]);

  function linkFor(props: Record<string, string>) {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: search, pais, ...props })) {
      if (v) u.set(k, v);
    }
    const s = u.toString();
    return `/artistas${s ? `?${s}` : ''}`;
  }

  return (
    <main className="wrap section" style={{ minHeight: '60vh' }}>
      <PageTitle
        title="Catálogo de artistas"
        sub="Encontra o artista pelo nome, vê a apresentação e entra na ficha para contratar os seus serviços."
      />
      <div className="card" style={{ padding: 14, marginBottom: 18 }}>
        <form className="searchbar" style={{ boxShadow: 'none', marginBottom: 10 }} action="/artistas" method="GET" role="search">
          <IconSearch size={18} className="muted" />
          <input name="q" defaultValue={search} placeholder="Pesquisar artista..." />
          {pais ? <input type="hidden" name="pais" value={pais} /> : null}
          <button className="btn btn-gold btn-sm" type="submit">Pesquisar</button>
        </form>
        {paises.length > 0 ? (
          <div className="chips" style={{ marginTop: 8 }}>
            <Link className="chip chip-navy" href={linkFor({ pais: '' })} aria-pressed={pais ? 'false' : 'true'}>🌍 Todos os países</Link>
            {paises.map((c) => (
              <Link key={c.country} className="chip" href={linkFor({ pais: c.country })} aria-pressed={pais === c.country ? 'true' : 'false'}>
                {c.country}
              </Link>
            ))}
          </div>
        ) : null}
        {!filtrado ? (
          <div className="chips" style={{ marginTop: 8 }}>
            <Link className="chip" href={linkFor({ sort: 'novos' })} aria-pressed="false">✦ Ver só os novos</Link>
            <Link className="chip" href="/experiencias">⤳ Ver serviços</Link>
          </div>
        ) : null}
      </div>

      {filtrado ? (
        <>
          {artists.length > 0 ? (
            <div className="grid artist-grid-4">
              {artists.map((a) => (
                <ArtistCard key={a.id} a={a} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Nenhum artista encontrado"
              text="Tenta outro nome ou outro país."
            />
          )}
          {lastPage > 1 ? (
            <nav className="chips" style={{ justifyContent: 'center', marginTop: 20 }} aria-label="Páginas">
              {Array.from({ length: lastPage }, (_, i) => i + 1).map((i) => (
                <Link key={i} className="chip" aria-pressed={i === page ? 'true' : 'false'} href={linkFor({ page: String(i) })}>
                  {i}
                </Link>
              ))}
            </nav>
          ) : null}
        </>
      ) : (
        <>
          {destaques.length > 0 ? (
            <section style={{ marginTop: 4 }}>
              <div className="section-head"><span className="section-title">✦ Artistas em destaque</span><Link className="muted small" href="/artistas?sort=novos" style={{ fontWeight: 700, textDecoration: 'none' }}>Ver todos →</Link></div>
              <div className="grid artist-grid-4">
                {destaques.map((a) => <ArtistCard key={a.id} a={a} />)}
              </div>
            </section>
          ) : null}
          {populares.length > 0 ? (
            <section style={{ marginTop: 26 }}>
              <div className="section-head"><span className="section-title">★ Artistas populares</span></div>
              <div className="grid artist-grid-4">
                {populares.map((a) => <ArtistCard key={a.id} a={a} />)}
              </div>
            </section>
          ) : null}
          {novos.length > 0 ? (
            <section style={{ marginTop: 26 }}>
              <div className="section-head"><span className="section-title">✧ Novos artistas</span></div>
              <div className="grid artist-grid-4">
                {novos.map((a) => <ArtistCard key={a.id} a={a} />)}
              </div>
            </section>
          ) : null}
          <section style={{ marginTop: 26 }}>
            <div className="section-head"><span className="section-title">Todos os artistas ({nTotal > 0 ? nTotal : artistasCount(destaques, populares, novos)})</span></div>
            {artists.length > 0 ? (
              <div className="grid artist-grid-4">
                {artists.map((a) => <ArtistCard key={a.id} a={a} />)}
              </div>
            ) : (
              <p className="muted small">Os artistas aprovados aparecem aqui quando se registam.</p>
            )}
          </section>
          {lastPage > 1 ? (
            <nav className="chips" style={{ justifyContent: 'center', marginTop: 20 }} aria-label="Páginas">
              {Array.from({ length: lastPage }, (_, i) => i + 1).map((i) => (
                <Link key={i} className="chip" aria-pressed={i === page ? 'true' : 'false'} href={linkFor({ page: String(i) })}>
                  {i}
                </Link>
              ))}
            </nav>
          ) : null}
        </>
      )}
    </main>
  );
}

function artistasCount(destaques: CardData[], populares: CardData[], novos: CardData[]): number {
  const uniq = new Map<number, CardData>();
  for (const a of [...destaques, ...populares, ...novos]) uniq.set(a.id, a);
  return uniq.size;
}
