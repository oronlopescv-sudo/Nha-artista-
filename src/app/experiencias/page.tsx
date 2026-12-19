import Link from 'next/link';
import { q } from '@/lib/db';
import { PageTitle, EmptyState, kindLabel, fileUrl } from '@/components/ui';
import { eur, KIND_LABELS } from '@/lib/format';
import { IconSearch } from '@/components/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Serviços' };

const PER_PAGE = 24;

export default async function ExperienciasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string; page?: string; artista?: string; preco_min?: string; preco_max?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const search = (sp.q ?? '').trim();
  const tipo = sp.tipo ?? '';
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const sort = sp.sort === 'novos' ? 'novos' : sp.sort === 'populares' ? 'populares' : '';

  const where = ["e.status = 'active'", "a.status = 'approved'"];
  const params: unknown[] = [];
  if (search) {
    params.push(`%${search}%`);
    where.push(`(e.title ILIKE $${params.length} OR e.description ILIKE $${params.length} OR a.artistic_name ILIKE $${params.length})`);
  }
  if (tipo && KIND_LABELS[tipo]) {
    params.push(tipo);
    where.push(`e.kind = $${params.length}`);
  }
  if (sp.artista) {
    params.push(Number(sp.artista) || 0);
    where.push(`a.id = $${params.length}`);
  }
  if (sp.preco_min) {
    params.push(Math.max(0, Number(sp.preco_min) * 100 || 0));
    where.push(`e.price_cents >= $${params.length}`);
  }
  if (sp.preco_max) {
    params.push(Math.max(0, Number(sp.preco_max) * 100 || 0));
    where.push(`e.price_cents <= $${params.length}`);
  }
  const whereSql = where.join(' AND ');
  const orderSql =
    sort === 'novos'
      ? 'e.created_at DESC'
      : sort === 'populares'
        ? "(SELECT count(*) FROM bookings b WHERE b.experience_id = e.id AND b.status IN ('paid','confirmed','completed')) DESC"
        : 'e.price_cents ASC';

  const rows = await q<{
    id: number; kind: string; title: string; description: string; price_cents: number; duration_min: number; booking_mode: string; image_path: string | null;
    artist_id: number; artist_slug: string; artist_name: string; artist_photo: string | null;
  }>(
    `SELECT e.id, e.kind, e.title, e.description, e.price_cents, e.duration_min, e.booking_mode, e.image_path,
            a.id AS artist_id, a.slug AS artist_slug, a.artistic_name AS artist_name, a.photo_path AS artist_photo
     FROM experiences e JOIN artists a ON a.id = e.artist_id
     WHERE ${whereSql}
     ORDER BY ${orderSql}, e.id ASC
     LIMIT ${PER_PAGE} OFFSET ${PER_PAGE * (page - 1)}`,
    params,
  );

  const total = await q<{ c: string }>(`SELECT count(*)::text c FROM experiences e JOIN artists a ON a.id = e.artist_id WHERE ${whereSql}`, params);
  const lastPage = Math.max(1, Math.ceil(Number(total[0]?.c ?? 0) / PER_PAGE));

  function linkFor(props: Record<string, string>) {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: search, tipo, sort, ...props })) if (v) u.set(k, v);
    const s = u.toString();
    return `/experiencias${s ? `?${s}` : ''}`;
  }

  return (
    <main className="wrap section" style={{ minHeight: '60vh' }}>
      <PageTitle
        title="Serviços"
        sub="Vídeos personalizados, chamadas, encontros e atuações — cada artista configura as suas ofertas, com preço e condições. Contratações diretas, pagamento seguro."
      />
      <div className="card" style={{ padding: 14, marginBottom: 18 }}>
        <form className="searchbar" style={{ boxShadow: 'none', marginBottom: 10 }} action="/experiencias" method="GET" role="search">
          <IconSearch size={18} className="muted" />
          <input name="q" defaultValue={search} placeholder="Pesquisar serviço ou artista..." />
          {tipo ? <input type="hidden" name="tipo" value={tipo} /> : null}
          <button className="btn btn-gold btn-sm" type="submit">Pesquisar</button>
        </form>
        <div className="chips">
          <Link className="chip" href={linkFor({ tipo: '' })} aria-pressed={tipo ? 'false' : 'true'}>Todos os tipos</Link>
          {Object.entries(KIND_LABELS).map(([k, v]) => (
            <Link key={k} className="chip" href={linkFor({ tipo: k })} aria-pressed={tipo === k ? 'true' : 'false'}>
              {v}
            </Link>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          <Link className="chip" href={linkFor({ sort: '' })} aria-pressed={sort ? 'false' : 'true'}>Preço ↓</Link>
          <Link className="chip" href={linkFor({ sort: 'novos' })} aria-pressed={sort === 'novos' ? 'true' : 'false'}>Novidades</Link>
          <Link className="chip" href={linkFor({ sort: 'populares' })} aria-pressed={sort === 'populares' ? 'true' : 'false'}>Populares</Link>
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="grid grid-cards">
          {rows.map((e) => (
            <Link key={e.id} href={`/experiencias/${e.id}`} className="card exp-card" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="exp-media" style={{ display: 'flex', alignItems: 'center' }}>
                {fileUrl(e.image_path ?? null) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fileUrl(e.image_path)!} alt="" />
                ) : fileUrl(e.artist_photo) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fileUrl(e.artist_photo)!} alt="" />
                ) : (
                  <span className="monogram" style={{ fontSize: 30 }}>♪</span>
                )}
                <span className="badge badge-gold" style={{ position: 'absolute', top: 8, right: 8 }}>{kindLabel(e.kind)}</span>
              </div>
              <div className="exp-body">
                <h3 style={{ fontSize: 15.5 }}>{e.title}</h3>
                <span className="muted small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.description || 'por ' + e.artist_name}</span>
                <span className="muted small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>por {e.artist_name}</span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                  <span className="exp-price">{eur(e.price_cents)}</span>
                  <span className="small muted">
                    {e.duration_min} min · {e.booking_mode === 'slot' ? 'com data' : 'sem data fixa'}
                  </span>
                </div>
                <span className="btn btn-blue btn-sm" style={{ marginTop: 8, alignSelf: 'flex-start' }}>Contratar</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nenhuma experiência encontrada"
          text={search ? 'Tenta outra pesquisa ou limpa os filtros.' : 'Os artistas ainda não publicaram experiências — em breve.'}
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
