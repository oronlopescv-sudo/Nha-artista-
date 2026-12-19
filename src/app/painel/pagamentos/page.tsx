import { q, one } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { eur, fmtDate } from '@/lib/format';
import { EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pagamentos e ganhos' };

export default async function PainelPagamentos() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{ id: number }>(`SELECT id FROM artists WHERE user_id = $1`, [user.id]);
  if (!a) return null;
  const badge = await artistBadges(a.id, user.id);

  const [payouts, ganhos, transac] = await Promise.all([
    q<{ id: number; amount_cents: number; status: string; reference: string | null; created_at: string; paid_at: string | null; reserva: string }>(
      `SELECT p.id, p.amount_cents, p.status, p.reference, p.created_at::text, p.paid_at::text, b.reference AS reserva
       FROM payouts p JOIN bookings b ON b.id = p.booking_id
       WHERE p.artist_id = $1 ORDER BY p.created_at DESC LIMIT 100`,
      [a.id],
    ),
    one<{ ganho: string; pendente: string; comissao: string; total_res: string }>(
      `SELECT (COALESCE(sum(amount_cents) FILTER (WHERE status='paid'),0))::text ganho,
              (COALESCE(sum(amount_cents) FILTER (WHERE status='pending'),0))::text pendente,
              (COALESCE((SELECT sum(commission_cents) FROM bookings WHERE artist_id = $1 AND status IN ('paid','confirmed','completed')),0))::text comissao,
              (SELECT count(*)::text FROM bookings WHERE artist_id = $1 AND status IN ('paid','confirmed','completed'))::text total_res
       FROM payouts WHERE artist_id = $1`,
      [a.id],
    ),
    q<{ created_at: string; kind: string; amount_cents: number; note: string }>(
      `SELECT created_at::text, kind, amount_cents, note FROM transactions WHERE artist_id = $1 ORDER BY created_at DESC LIMIT 60`,
      [a.id],
    ),
  ]);

  const KIND_LABEL: Record<string, string> = { charge: 'Cobrança', commission: 'Comissão da plataforma', payout: 'Transferência para ti', refund: 'Reembolso' };

  return (
    <PanelShell nav={painelNav(badge)} title="Pagamentos e ganhos">
      <div className="stats" style={{ marginBottom: 16 }}>
        <div className="stat card gold"><div className="v">{eur(Number(ganhos?.pendente ?? 0))}</div><div className="l">A receber</div></div>
        <div className="stat card"><div className="v">{eur(Number(ganhos?.ganho ?? 0))}</div><div className="l">Já recebido</div></div>
        <div className="stat card"><div className="v">{eur(Number(ganhos?.comissao ?? 0))}</div><div className="l">Comissões retidas</div></div>
        <div className="stat card"><div className="v">{ganhos?.total_res ?? '0'}</div><div className="l">Encomendas pagas</div></div>
      </div>

      <div className="box-t"><h3 style={{ fontSize: 18 }}>Transferências por encomenda</h3></div>
      {payouts.length > 0 ? (
        <div className="table-scroll">
          <table className="nha">
            <thead>
              <tr>
                <th>Encomenda</th>
                <th>Valor</th>
                <th>Estado</th>
                <th>Referência</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td>{p.reserva}</td>
                  <td className="num">{eur(p.amount_cents)}</td>
                  <td>
                    <span className={`badge ${p.status === 'paid' ? 'badge-ok' : 'badge-warn'}`}>{p.status === 'paid' ? 'Pago' : 'Pendente'}</span>
                  </td>
                  <td className="num">{p.reference ?? '—'}</td>
                  <td className="num">{fmtDate(p.paid_at ?? p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sem transferências" text="Quando as encomendas ficam pagas, a equipa transfere os teus ganhos — tudo fica listado aqui." />
      )}

      <div className="box-t" style={{ marginTop: 18 }}><h3 style={{ fontSize: 18 }}>Movimentos recentes</h3></div>
      {transac.length > 0 ? (
        <div className="table-scroll">
          <table className="nha">
            <thead>
              <tr><th>Tipo</th><th>Valor</th><th>Nota</th><th>Data</th></tr>
            </thead>
            <tbody>
              {transac.map((t, i) => (
                <tr key={i}>
                  <td>{KIND_LABEL[t.kind] ?? t.kind}</td>
                  <td className="num">{eur(t.amount_cents)}</td>
                  <td className="small">{t.note}</td>
                  <td className="num">{fmtDate(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted small">Sem movimentos ainda.</p>
      )}
    </PanelShell>
  );
}
