import type { Metadata, Viewport } from 'next';
import { Manrope, Caveat } from 'next/font/google';
import './globals.css';
import { getSessionUser } from '@/lib/auth';
import { one } from '@/lib/db';
import Header from '@/components/header';
import Footer from '@/components/footer';
import { PlayerProvider, PlayerBar } from '@/components/player';

const sans = Manrope({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});
const hand = Caveat({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '700'],
  variable: '--font-hand',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Nhá Artista', template: '%s — Nhá Artista' },
  description: 'Descobre talentos e vive experiências exclusivas — música, chamadas de vídeo e encontros, tudo num só lugar.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0e1930',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let user = null;
  let unread = 0;
  try {
    user = await getSessionUser();
    if (user) {
      const row = await one<{ c: string }>(`SELECT count(*)::text c FROM notifications WHERE user_id = $1 AND read_at IS NULL`, [user.id]);
      unread = Number(row?.c ?? 0);
    }
  } catch {
    /* base em arranque — página carrega sem sessão */
  }

  return (
    <html lang="pt" className={`${sans.variable} ${hand.variable}`}>
      <body>
        <PlayerProvider>
          <Header user={user} unread={unread} />
          {children}
          <Footer />
          <PlayerBar />
        </PlayerProvider>
      </body>
    </html>
  );
}
