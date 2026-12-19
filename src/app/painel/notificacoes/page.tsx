import { q, one } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { NotificacoesList } from '@/components/fan-tools';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notificações — painel' };

export default async function NotificacoesPainel() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{ id: number }>(`SELECT id FROM artists WHERE user_id = $1`, [user.id]);
  if (!a) return null;
  const badge = await artistBadges(a.id, user.id);

  const items = await q<{ id: number; title: string; body: string; link: string | null; read_at: string | null; created_at: string }>(
    `SELECT id, title, body, link, read_at, created_at::text FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 60`,
    [user.id],
  );

  return (
    <PanelShell nav={painelNav(badge)} title="Notificações">
      <NotificacoesList items={items} />
    </PanelShell>
  );
}
