import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { one } from '@/lib/db';

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/entrar?next=%2Fpainel');
  if (user.role !== 'artist' && user.role !== 'admin') redirect('/conta');
  if (user.role === 'artist') {
    const a = await one<{ status: string }>(`SELECT status FROM artists WHERE user_id = $1`, [user.id]);
    if (!a) redirect('/');
    if (a.status === 'pending') {
      return (
        <div className="wrap section" style={{ minHeight: '60vh' }}>
          <div className="card" style={{ padding: 26, maxWidth: 640, margin: '30px auto', textAlign: 'center' }}>
            <h1 style={{ fontSize: 24 }}>Perfil em análise</h1>
            <p style={{ color: 'var(--ink-2)' }}>
              A tua candidatura de artista está à espera de aprovação da equipa Nhá Artista. Assim que
              aprovarem, o painel abre completo — publicar músicas, vídeos, experiências e o calendário.
            </p>
            <p className="muted small">Avisamos-te nas notificações assim que decidirem.</p>
          </div>
        </div>
      );
    }
    if (a.status === 'suspended') {
      return (
        <div className="wrap section" style={{ minHeight: '60vh' }}>
          <div className="card" style={{ padding: 26, maxWidth: 640, margin: '30px auto', textAlign: 'center' }}>
            <h1 style={{ fontSize: 24 }}>Perfil suspenso</h1>
            <p style={{ color: 'var(--ink-2)' }}>
              O teu perfil de artista está suspenso pela equipa. Fala com a Nhá Artista para resolver.
            </p>
          </div>
        </div>
      );
    }
  }
  return <>{children}</>;
}
