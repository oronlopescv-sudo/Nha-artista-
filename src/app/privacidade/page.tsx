import StaticPage, { DEFAULT_PRIVACIDADE } from '@/components/static-page';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Privacidade' };

export default function Privacidade() {
  return <StaticPage title="Privacidade" settingKey="page_privacidade" fallback={DEFAULT_PRIVACIDADE} />;
}
