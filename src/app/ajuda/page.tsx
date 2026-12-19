import StaticPage, { DEFAULT_AJUDA } from '@/components/static-page';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ajuda' };

export default function Ajuda() {
  return <StaticPage title="Ajuda" settingKey="page_ajuda" fallback={DEFAULT_AJUDA} />;
}
