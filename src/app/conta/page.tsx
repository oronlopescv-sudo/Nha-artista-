import { redirect } from 'next/navigation';
import { one, q } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { eur, fmtDateTime, BOOKING_STATUS_LABELS } from '@/lib/format';
import { fileUrl, Monogram, EmptyState } from '@/components/ui';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'A minha conta' };

export default async function ContaHome() {
  const user = await getSessionUser();
  if (!user) redirect('/entrar?next=%2Fconta');

  const [stats, proximas, favs] = await Promise.all([
    one<{ total: string; pagas: string; futuras: string; gasto: string }>(
    `SELECT count(*)::text total,
            count(*) FILTER (WHERE b.status IN ('paid','confirmed'))::text pagas,
            count(*) FILTER (WHERE b.status IN ('paid','confirmed') AND b.scheduled_at > now())::text futuras,
            (coalesce(sum(b.price_cents) FILTER (WHERE b.status IN ('paid','confirmed','completed')), 0))::text gasto
     FROM bookings b WHERE b.fan_id = $1`,
      [user.id],
    ),
    q<{ id: number; reference: string; title: string; status: string; scheduled_at: string | null; price_cents: number; artistic_name: string; artist_slug: string }>(
      `SELECT b.id, b.reference, b.status, b.scheduled_at, b.price_cents, e.title, a.artistic_name, a.slug AS artist_slug
       FROM bookings b JOIN experiences e ON e.id = b.experience_id JOIN artists a ON a.id = b.artist_id
       WHERE b.fan_id = $1 AND b.status IN ('pending_payment','paid','confirmed')
       ORDER BY b.created_at DESC LIMIT 6`,
      [user.id],
    ),
    q<{ id: number; artistic_name: string; slug: string; photo_path: string | null; country: string }>(
      `SELECT a.id, a.artistic_name, a.slug, a.photo_path, a.country
       FROM favorites f JOIN artists a ON a.id = f.artist_id
       WHERE f.fan_id = $1 ORDER BY f.created_at DESC LIMIT 6`,
      [user.id],
    ),
  ]);

  const nav = [
    { href: '/conta', label: 'Visão geral' },
    { href: '/conta/reservas', label: 'Encomendas' },
    { href: '/conta/favoritos', label: 'Favoritos' },
    { href: '/conta/notificacoes', label: 'Notificações' },
    { href: '/conta/definicoes', label: 'Definições' },
  ];

  return (
    <PanelShell nav={nav} title={`Olá, ${user.name.split(' ')[0]}!`}>
      <div className="stats" style={{ marginBottom: 16 }}>
        <div className="stat card"><div className="v">{Number(stats?.total ?? 0)}</div><div className="l">Encomendas no total</div></div>
        <div className="stat card"><div className="v">{Number(stats?.pagas ?? 0)}</div><div className="l">Pagas e confirmadas</div></div>
        <div className="stat card gold"><div className="v">{eur(Number(stats?.gasto ?? 0))}</div><div className="l">Gasto com os teus artistas</div></div>
      </div>

      <div className="box-t">
        <h3 style={{ fontSize: 18 }}>Próximas / pendentes</h3>
        <Link href="/conta/reservas" className="small" style={{ fontWeight: 700 }}>Ver todas</Link>
      </div>
      {proximas.length > 0 ? (
        <div style={{ display: 'grid', gap: 10 }}>
          {proximas.map((b) => (
            <Link key={b.id} href="/conta/reservas" className="card" style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <strong>{b.title}</strong>
                <div className="muted small">{b.artistic_name} · {b.reference}{b.scheduled_at ? ` · ${fmtDateTime(b.scheduled_at)}` : ''}</div>
              </div>
              <span className="badge badge-gold">{BOOKING_STATUS_LABELS[b.status] ?? b.status}</span>
              <span className="num" style={{ fontWeight: 800 }}>{eur(b.price_cents)}</span>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="Sem encomendas ativas" text="Explora os serviços disponíveis e faz a tua primeira contratação." href="/experiencias" cta="Ver serviços" icon="play" />
      )}

      <div className="box-t" style={{ marginTop: 18 }}>
        <h3 style={{ fontSize: 18 }}>Favoritos</h3>
        <Link href="/conta/favoritos" className="small" style={{ fontWeight: 700 }}>Ver todos</Link>
      </div>
      {favs.length > 0 ? (
        <div className="grid artist-grid-4">
          {favs.map((f) => (
            <Link key={f.id} href={`/artistas/${f.slug}`} className="card" style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'center', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', overflow: 'hidden', flex: 'none' }}>
                {fileUrl(f.photo_path) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fileUrl(f.photo_path)!} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <Monogram name={f.artistic_name} className="monogram" style={{ width: '100%', height: '100%' }} />
                )}
              </div>
              <span style={{ minWidth: 0 }}>
                <strong style={{ fontSize: 14 }}>{f.artistic_name}</strong>
                {f.country ? <span className="muted small" style={{ display: 'block' }}>{f.country}</span> : null}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted small">Nenhum favorito guardado — aperta «Guardar» na ficha de um artista que gostes.</p>
      )}
    </PanelShell>
  );
}
