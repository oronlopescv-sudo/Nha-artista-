import { one } from '@/lib/db';
import type { NavKey } from '@/components/panel-shell';

export type ArtistaBadges = { encomendasPendentes: number; porConfirmar: number; naoLidas: number };

export async function artistBadges(artistId: number, userId: number): Promise<ArtistaBadges> {
  const [b, n] = await Promise.all([
    one<{ po: string; pc: string }>(
      `SELECT count(*) FILTER (WHERE status = 'paid')::text po, count(*) FILTER (WHERE status = 'pending_payment')::text pc
       FROM bookings WHERE artist_id = $1`,
      [artistId],
    ),
    one<{ c: string }>(`SELECT count(*)::text c FROM notifications WHERE user_id = $1 AND read_at IS NULL`, [userId]),
  ]);
  return {
    encomendasPendentes: Number(b?.pc ?? 0),
    porConfirmar: Number(b?.po ?? 0),
    naoLidas: Number(n?.c ?? 0),
  };
}

export function painelNav(b: { porConfirmar: number; naoLidas: number }): NavKey[] {
  return [
    { href: '/painel', label: 'Visão geral' },
    { href: '/painel/perfil', label: 'Perfil' },
    { href: '/painel/publicacoes', label: 'Publicações' },
    { href: '/painel/experiencias', label: 'Serviços' },
    { href: '/painel/disponibilidade', label: 'Disponibilidade' },
    { href: '/painel/reservas', label: 'Encomendas', badge: b.porConfirmar },
    { href: '/painel/pagamentos', label: 'Pagamentos' },
    { href: '/painel/avaliacoes', label: 'Avaliações' },
    { href: '/painel/notificacoes', label: 'Notificações', badge: b.naoLidas },
  ];
}
