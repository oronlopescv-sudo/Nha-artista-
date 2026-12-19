import Link from 'next/link';
import { q } from '@/lib/db';
import { PageTitle, EmptyState } from '@/components/ui';
import { ArtistCard, type ArtistCardData } from '@/components/cards';
import { IconSearch } from '@/components/icons';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Artistas' };

const PER_PAGE = 24;

export default async function ArtistasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoria?: string; pais?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const search = (sp.q ?? '').trim();
  const categoria = sp.categoria ?? '';
  const pais = sp.pais ?? '';
  const sort = sp.sort === 'populares' ? 'populares' : sp.sort === 'novos' ? 'novos' : 'populares';
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  const cats = await q<{ id: number; name: string; slug: string }>(`SELECT id, name, slug FROM categories ORDER BY name`);
  const paises = await q<{ country: string }>(
    `SELECT DISTINCT country FROM artists WHERE status = 'approved' AND country <> '' ORDER BY country`,
  );

  const where = ["a.status = 'approved'"];
  const params: unknown[] = [];
  if (search) {
    params.push(`%${search}%`);
    where.push(`(a.artistic_name ILIKE $${params.length} OR a.tagline ILIKE $${params.length} OR a.bio ILIKE $${params.length})`);
  }
  if (categoria) {
    params.push(categoria);
    where.push(`a.category_id IN (SELECT id FROM categories WHERE slug = $${params.length})`);
  }
  if (pais) {
    params.push(pais);
    where.push(`a.country = $${params.length}`);
  }
  const whereSql = where.join(' AND ');
  params.push(PER_PAGE);
  params.push((page - 1) * PER_PAGE);

  const artists = await q<ArtistCardData & { popularity: number }>(
    `SELECT a.id, a.slug, a.artistic_name, a.country, a.photo_path, a.featured
     FROM artists a WHERE ${whereSql}
     ORDER BY ${sort === 'novos' ? 'a.created_at DESC' : 'a.featured DESC, a.popularity DESC'}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );

  const total = await q<{ c: string }>(`SELECT count(*)::text c FROM artists a WHERE ${whereSql}`, params.slice(0, -2));
  const nTotal = Number(total[0]?.c ?? 0);
  const lastPage = Math.max(1, Math.ceil(nTotal / PER_PAGE));

  function linkFor(props: Record<string, string>) {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: search, categoria, pais, sort, ...props })) {
      if (v) u.set(k, v);
    }
    const s = u.toString();
    return `/artistas${s ? `?${s}` : ''}`;
  }

  return (
    <main className="wrap section" style={{ minHeight: '60vh' }}>
      <PageTitle
        title="Artistas"
        sub="Cartões com fotografia, nome e país. Pesquisa por nome, filtra por categoria e país, ordena por popularidade."
      />
      <div className="card" style={{ padding: 14, marginBottom: 18 }}>
        <form className="searchbar" style={{ boxShadow: 'none', marginBottom: 10 }} action="/artistas" method="GET" role="search">
          <IconSearch size={18} className="muted" />
          <input name="q" defaultValue={search} placeholder="Pesquisar artista..." />
          {categoria ? <input type="hidden" name="categoria" value={categoria} /> : null}
          {pais ? <input type="hidden" name="pais" value={pais} /> : null}
          <button className="btn btn-gold btn-sm" type="submit">Pesquisar</button>
        </form>
        <div className="chips">
          <Link className="chip" href={linkFor({ categoria: '' })} aria-pressed={categoria ? 'false' : 'true'}>Todas as categorias</Link>
          {cats.map((c) => (
            <Link
              key={c.id}
              className="chip"
              href={linkFor({ categoria: c.slug })}
              aria-pressed={categoria === c.slug ? 'true' : 'false'}
            >
              {c.name}
            </Link>
          ))}
        </div>
        {paises.length > 0 ? (
          <div className="chips" style={{ marginTop: 8 }}>
            <Link className="chip chip-navy" href={linkFor({ pais: '' })} aria-pressed={pais ? 'false' : 'true'}>🌍 Todos os países</Link>
            {paises.map((p) => (
              <Link key={p.country} className="chip" href={linkFor({ pais: p.country })} aria-pressed={pais === p.country ? 'true' : 'false'}>
                {p.country}
              </Link>
            ))}
          </div>
        ) : null}
        <div className="chips" style={{ marginTop: 8 }}>
          <Link className="chip" href={linkFor({ sort: 'populares' })} aria-pressed={sort === 'populares' ? 'true' : 'false'}>★ Populares</Link>
          <Link className="chip" href={linkFor({ sort: 'novos' })} aria-pressed={sort === 'novos' ? 'true' : 'false'}>✦ Novos</Link>
        </div>
      </div>

      {artists.length > 0 ? (
        <div className="grid artist-grid-4">
          {artists.map((a) => (
            <ArtistCard key={a.id} a={a} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nenhum artista encontrado"
          text={search ? 'Tenta outro nome ou limpa os filtros.' : 'Os artistas aprovados aparecem aqui quando se registam.'}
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
    </main>
  );
}
