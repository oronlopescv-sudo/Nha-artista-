import { q, one } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { fileUrl, Monogram, EmptyState } from '@/components/ui';
import { ArtistCard, type ArtistCardData } from '@/components/cards';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Favoritos' };

export default async function ContaFavoritos() {
  const user = await getSessionUser();
  if (!user) return null;

  const favs = await q<ArtistCardData & { popularity: number }>(
    `SELECT a.id, a.slug, a.artistic_name, a.country, a.photo_path, a.featured
     FROM favorites f JOIN artists a ON a.id = f.artist_id
     WHERE f.fan_id = $1 ORDER BY f.created_at DESC`,
    [user.id],
  );

  return (
    <PanelShell
      title="Favoritos"
      nav={[
        { href: '/conta', label: 'Visão geral' },
        { href: '/conta/reservas', label: 'Encomendas' },
        { href: '/conta/favoritos', label: 'Favoritos' },
        { href: '/conta/notificacoes', label: 'Notificações' },
        { href: '/conta/definicoes', label: 'Definições' },
      ]}
    >
      {favs.length > 0 ? (
        <div className="grid artist-grid-4">
          {favs.map((f) => (
            <ArtistCard key={f.id} a={f} />
          ))}
        </div>
      ) : (
        <EmptyState title="Nada guardado ainda" text="Aperta «Guardar» na ficha dos artistas que gostes." href="/artistas" cta="Descobrir artistas" />
      )}
    </PanelShell>
  );
}
