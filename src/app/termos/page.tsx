import StaticPage, { DEFAULT_TERMOS } from '@/components/static-page';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Termos e condições' };

export default function Termos() {
  return <StaticPage title="Termos e condições" settingKey="page_termos" fallback={DEFAULT_TERMOS} />;
}
