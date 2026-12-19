import { AuthShell, RegisterArtistForm } from '@/components/auth-forms';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Registar como artista' };

export default async function RegistarArtistaPage() {
  return (
    <AuthShell title="Registar como artista">
      <RegisterArtistForm />
    </AuthShell>
  );
}
