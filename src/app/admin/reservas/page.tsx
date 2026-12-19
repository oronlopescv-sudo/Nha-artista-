import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { ActionButton } from '@/components/action-button';
import { eur, fmtDateTime, BOOKING_STATUS_LABELS } from '@/lib/format';
import { Badge } from '@/components/ui';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Encomendas' };

const NAV = [
  { href: '/admin', label: 'Visão geral' },
  { href: '/admin/artistas', label: 'Artistas' },
  { href: '/admin/utilizadores', label: 'Utilizadores' },
  { href: '/admin/categorias', label: 'Categorias' },
  { href: '/admin/experiencias', label: 'Serviços' },
  { href: '/admin/musicas', label: 'Músicas' },
  { href: '/admin/reservas', label: 'Encomendas' },
  { href: '/admin/pagamentos', label: 'Pagamentos' },
  { href: '/admin/avaliacoes', label: 'Avaliações' },
  { href: '/admin/denuncias', label: 'Denúncias' },
  { href: '/admin/definicoes', label: 'Definições' },
];

export default async function AdminReservas() {
  const rows = await q<{
    id: number; reference: string; status: string; scheduled_at: string | null; price_cents: number; commission_cents: number; payout_cents: number; created_at: string;
    title: string; artistic_name: string; fan_name: string; fan_email: string;
  }>(
    `SELECT b.id, b.reference, b.status, b.scheduled_at, b.price_cents, b.commission_cents, b.payout_cents, b.created_at::text,
            e.title, a.artistic_name, u.name AS fan_name, u.email AS fan_email
     FROM bookings b JOIN experiences e ON e.id = b.experience_id
     JOIN artists a ON a.id = b.artist_id JOIN users u ON u.id = b.fan_id
     ORDER BY b.created_at DESC LIMIT 200`,
  );

  return (
    <PanelShell nav={NAV} title="Encomendas">
      <div className="table-scroll">
        <table className="nha">
          <thead>
            <tr><th>Ref</th><th>Serviço</th><th>Fã</th><th>Artista</th><th>Data</th><th>Preço</th><th>Comissão</th><th>Estado</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id}>
                <td className="num">{b.reference}</td>
                <td><strong>{b.title}</strong></td>
                <td className="small">{b.fan_name}<br /><span className="muted">{b.fan_email}</span></td>
                <td>{b.artistic_name}</td>
                <td className="num">{b.scheduled_at ? fmtDateTime(b.scheduled_at) : '—'}</td>
                <td className="num">{eur(b.price_cents)}</td>
                <td className="num">{eur(b.commission_cents)}</td>
                <td><Badge status={b.status} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {b.status === 'paid' ? (
                    <ActionButton endpoint="/api/admin" body={{ action: 'reserva-acao', bookingId: b.id, status: 'confirmar' }} label="Confirmar" className="btn btn-ok btn-sm" />
                  ) : null}
                  {b.status === 'confirmed' ? (
                    <ActionButton endpoint="/api/admin" body={{ action: 'reserva-acao', bookingId: b.id, status: 'concluir' }} label="Concluir" className="btn btn-gold btn-sm" />
                  ) : null}
                  {['pending_payment', 'paid', 'confirmed'].includes(b.status) ? (
                    <ActionButton endpoint="/api/admin" body={{ action: 'reserva-acao', bookingId: b.id, status: 'cancelar' }} label="Cancelar" className="btn btn-sm btn-bad" confirmText={`Cancelar ${b.reference}? Se paga, regista reembolso.`} />
                  ) : null}
                  {['cancelled', 'refunded', 'declined', 'completed'].includes(b.status) ? (
                    <span className="muted small">{BOOKING_STATUS_LABELS[b.status]}</span>
                  ) : null}
                </td>
              </tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={9} className="muted">Sem encomendas registadas.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </PanelShell>
  );
}
