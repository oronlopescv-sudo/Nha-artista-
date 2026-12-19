import { q } from '@/lib/db';
import { AuthShell, RegisterArtistForm } from '@/components/auth-forms';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Registar como artista' };

export default async function RegistarArtistaPage() {
  const cats = await q<{ id: number; name: string }>(`SELECT id, name FROM categories ORDER BY name`);
  return (
    <AuthShell title="Registar como artista">
      {cats.length > 0 ? (
        <RegisterArtistForm categories={cats} />
      ) : (
        <div className="empty">
          <p className="muted small">O catálogo de categorias está em preparação — volto mais tarde.</p>
        </div>
      )}
    </AuthShell>
  );
}
