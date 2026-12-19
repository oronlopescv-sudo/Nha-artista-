import StaticPage, { DEFAULT_SOBRE } from '@/components/static-page';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sobre' };

export default function Sobre() {
  return <StaticPage title="Sobre a Nhá Artista" settingKey="page_sobre" fallback={DEFAULT_SOBRE} />;
}
