import { q } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { NotificacoesList } from '@/components/fan-tools';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notificações' };

export default async function ContaNotificacoes() {
  const user = await getSessionUser();
  if (!user) return null;

  const items = await q<{ id: number; title: string; body: string; link: string | null; read_at: string | null; created_at: string }>(
    `SELECT id, title, body, link, read_at, created_at FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 60`,
    [user.id],
  );

  return (
    <PanelShell
      title="Notificações"
      nav={[
        { href: '/conta', label: 'Visão geral' },
        { href: '/conta/reservas', label: 'Encomendas' },
        { href: '/conta/favoritos', label: 'Favoritos' },
        { href: '/conta/notificacoes', label: 'Notificações' },
        { href: '/conta/definicoes', label: 'Definições' },
      ]}
    >
      <NotificacoesList items={items.map((i) => ({ ...i, created_at: String(i.created_at) }))} />
    </PanelShell>
  );
}
