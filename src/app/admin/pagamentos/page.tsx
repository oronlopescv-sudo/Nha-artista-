import { q, one } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { ManualPayButton, PayoutRefForm } from '@/components/admin-tools';
import { eur, fmtDateTime } from '@/lib/format';
import { EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Pagamentos' };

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

export default async function AdminPagamentos() {
  const [manualPendentes, historico, payoutsPendentes, payoutsPagos, resumo] = await Promise.all([
    q<{ id: number; booking_id: number; amount_cents: number; created_at: string }>(
      `SELECT p.id, p.booking_id, p.amount_cents, p.created_at::text
       FROM payments p WHERE p.method = 'manual' AND p.status = 'pending'
       ORDER BY p.created_at DESC`,
    ),
    q<{ id: number; method: string; external_id: string | null; amount_cents: number; status: string; created_at: string; reserva: string }>(
      `SELECT p.id, p.method, p.external_id, p.amount_cents, p.status, p.created_at::text, b.reference AS reserva
       FROM payments p JOIN bookings b ON b.id = p.booking_id
       ORDER BY p.created_at DESC LIMIT 100`,
    ),
    q<{ id: number; artist_name: string; amount_cents: number; created_at: string; reserva: string; artist_email: string }>(
      `SELECT p.id, a.artistic_name AS artist_name, u.email AS artist_email, p.amount_cents, p.created_at::text, b.reference AS reserva
       FROM payouts p JOIN artists a ON a.id = p.artist_id JOIN users u ON u.id = a.user_id JOIN bookings b ON b.id = p.booking_id
       WHERE p.status = 'pending' ORDER BY p.created_at DESC`,
    ),
    q<{ id: number; artist_name: string; amount_cents: number; reference: string | null; paid_at: string | null; reserva: string }>(
      `SELECT p.id, a.artistic_name AS artist_name, p.amount_cents, p.reference, p.paid_at::text, b.reference AS reserva
       FROM payouts p JOIN artists a ON a.id = p.artist_id JOIN bookings b ON b.id = p.booking_id
       WHERE p.status = 'paid' ORDER BY p.paid_at DESC LIMIT 100`,
    ),
    one<{ charges: string; com: string; refunded: string; paid_out: string; pending_out: string }>(
      `SELECT (SELECT coalesce(sum(amount_cents),0) FROM payments WHERE status='paid')::text charges,
              (SELECT coalesce(sum(commission_cents),0) FROM bookings WHERE status IN ('paid','confirmed','completed'))::text com,
              (SELECT coalesce(sum(amount_cents),0) FROM transactions WHERE kind='refund')::text refunded,
              (SELECT coalesce(sum(amount_cents),0) FROM payouts WHERE status='paid')::text paid_out,
              (SELECT coalesce(sum(amount_cents),0) FROM payouts WHERE status='pending')::text pending_out`,
    ),
  ]);

  return (
    <PanelShell nav={NAV} title="Pagamentos e comissões">
      <div className="stats" style={{ marginBottom: 16 }}>
        <div className="stat card gold"><div className="v">{eur(Number(resumo?.com ?? 0))}</div><div className="l">Comissões retidas (receita)</div></div>
        <div className="stat card"><div className="v">{eur(Number(resumo?.charges ?? 0))}</div><div className="l">Recebido dos fãs</div></div>
        <div className="stat card"><div className="v">{eur(Number(resumo?.pending_out ?? 0))}</div><div className="l">A pagar aos artistas</div></div>
        <div className="stat card"><div className="v">{eur(Number(resumo?.paid_out ?? 0))}</div><div className="l">Já pago aos artistas</div></div>
      </div>

      <div className="box-t"><h3 style={{ fontSize: 18 }}>Transferências manuais por confirmar ({manualPendentes.length})</h3></div>
      {manualPendentes.length > 0 ? (
        <div className="table-scroll" style={{ marginBottom: 20 }}>
          <table className="nha">
            <thead><tr><th>Booking</th><th>Valor</th><th>Pedido em</th><th>Ação</th></tr></thead>
            <tbody>
              {manualPendentes.map((p) => (
                <tr key={p.id}>
                  <td className="num">{p.booking_id}</td>
                  <td className="num">{eur(p.amount_cents)}</td>
                  <td className="num">{fmtDateTime(p.created_at)}</td>
                  <td><ManualPayButton paymentId={p.id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted small" style={{ marginBottom: 20 }}>Nenhum pagamento manual à espera de confirmação.</p>
      )}

      <div className="box-t"><h3 style={{ fontSize: 18 }}>A transferir aos artistas ({payoutsPendentes.length})</h3></div>
      {payoutsPendentes.length > 0 ? (
        <div className="table-scroll" style={{ marginBottom: 20 }}>
          <table className="nha">
            <thead><tr><th>Artista</th><th>Encomenda</th><th>Valor</th><th>Desde</th><th>Marcar paga</th></tr></thead>
            <tbody>
              {payoutsPendentes.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.artist_name}</strong><br />
                    <span className="muted small">{p.artist_email}</span>
                  </td>
                  <td className="num">{p.reserva}</td>
                  <td className="num">{eur(p.amount_cents)}</td>
                  <td className="num">{fmtDateTime(p.created_at)}</td>
                  <td><PayoutRefForm payoutId={p.id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted small" style={{ marginBottom: 20 }}>Nada pendente de transferir.</p>
      )}

      {payoutsPagos.length > 0 ? (
        <>
          <div className="box-t"><h3 style={{ fontSize: 18 }}>Histórico pago aos artistas</h3></div>
          <div className="table-scroll" style={{ marginBottom: 20 }}>
            <table className="nha">
              <thead><tr><th>Artista</th><th>Encomenda</th><th>Valor</th><th>Referência</th><th>Pago em</th></tr></thead>
              <tbody>
                {payoutsPagos.map((p) => (
                  <tr key={p.id}>
                    <td>{p.artist_name}</td>
                    <td className="num">{p.reserva}</td>
                    <td className="num">{eur(p.amount_cents)}</td>
                    <td className="small">{p.reference ?? '—'}</td>
                    <td className="num">{p.paid_at ? fmtDateTime(p.paid_at) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      <div className="box-t"><h3 style={{ fontSize: 18 }}>Todos os pagamentos</h3></div>
      {historico.length > 0 ? (
        <div className="table-scroll">
          <table className="nha">
            <thead><tr><th>Encomenda</th><th>Método</th><th>Valor</th><th>Estado</th><th>Ref externo</th><th>Data</th></tr></thead>
            <tbody>
              {historico.map((p) => (
                <tr key={p.id}>
                  <td className="num">{p.reserva}</td>
                  <td>{p.method === 'stripe' ? 'Stripe' : 'Transferência'}</td>
                  <td className="num">{eur(p.amount_cents)}</td>
                  <td>
                    <span className={`badge ${p.status === 'paid' ? 'badge-ok' : p.status === 'pending' ? 'badge-warn' : p.status === 'refunded' ? 'badge-mute' : 'badge-bad'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="small" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.external_id ?? '—'}</td>
                  <td className="num">{fmtDateTime(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sem pagamentos" text="Assim que os fãs pagarem (Stripe ou transferência), tudo aparece aqui." />
      )}
      <p className="hint" style={{ marginTop: 10 }}>
        Reembolsos processados: <strong>{eur(Number(resumo?.refunded ?? 0))}</strong>. Comissão configurável em Definições.
      </p>
    </PanelShell>
  );
}
