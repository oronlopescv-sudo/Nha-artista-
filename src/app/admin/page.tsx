import { one, q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { eur, fmtDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administração' };

export default async function AdminHome() {
  const [stats, porPagamento, atividade] = await Promise.all([
    one<{ artistes: string; pendentes: string; fans: string; exps: string; obras: string; res_ab: string }>(
      `SELECT (SELECT count(*) FROM artists WHERE status='approved')::text artistes,
              (SELECT count(*) FROM artists WHERE status='pending')::text pendentes,
              (SELECT count(*) FROM users WHERE role='fan')::text fans,
              (SELECT count(*) FROM experiences WHERE status='active')::text exps,
              (SELECT count(*) FROM works)::text obras,
              (SELECT count(*) FROM bookings WHERE status IN ('pending_payment'))::text res_ab
      `,
    ),
    q<{ method: string; c: string; total: string }>(
      `SELECT method, count(*)::text c, coalesce(sum(amount_cents),0)::text total
       FROM payments WHERE status='paid' GROUP BY method`,
    ),
    q<{ id: number; actor_role: string; action: string; detail: string; created_at: string }>(
      `SELECT id, actor_role, action, detail, created_at::text FROM activity_log ORDER BY created_at DESC LIMIT 20`,
    ),
  ]);
  const receita = await one<{ total: string; com: string; pouts: string }>(
    `SELECT
       (SELECT coalesce(sum(amount_cents),0) FROM payments WHERE status='paid')::text total,
       (SELECT coalesce(sum(commission_cents),0) FROM bookings WHERE status IN ('paid','confirmed','completed'))::text com,
       (SELECT coalesce(sum(amount_cents),0) FROM payouts WHERE status='paid')::text pouts`,
  );

  const nav = [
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

  const stripeRow = porPagamento.find((p) => p.method === 'stripe');
  const manualRow = porPagamento.find((p) => p.method === 'manual');

  return (
    <PanelShell nav={nav} title="Administração">
      <div className="stats" style={{ marginBottom: 16 }}>
        <div className="stat card gold"><div className="v">{eur(Number(receita?.com ?? 0))}</div><div className="l">Comissões da plataforma</div></div>
        <div className="stat card"><div className="v">{eur(Number(receita?.total ?? 0))}</div><div className="l">Volume pago pelos fãs</div></div>
        <div className="stat card"><div className="v">{eur(Number(receita?.pouts ?? 0))}</div><div className="l">Já transferido a artistas</div></div>
        <div className="stat card"><div className="v">{stats?.pendentes ?? '0'}</div><div className="l">Artistas à espera de aprovação</div></div>
      </div>
      <div className="stats" style={{ marginBottom: 18 }}>
        <div className="stat card"><div className="v">{stats?.artistes ?? '0'}</div><div className="l">Artistas aprovados</div></div>
        <div className="stat card"><div className="v">{stats?.fans ?? '0'}</div><div className="l">Fãs com conta</div></div>
        <div className="stat card"><div className="v">{stats?.exps ?? '0'}</div><div className="l">Serviços ativos</div></div>
        <div className="stat card"><div className="v">{stats?.obras ?? '0'}</div><div className="l">Músicas e vídeos</div></div>
      </div>

      <div className="two-col" style={{ alignItems: 'start' }}>
        <div>
          <div className="box-t"><h3 style={{ fontSize: 18 }}>Pagamentos por método</h3></div>
          <div className="table-scroll">
            <table className="nha">
              <thead><tr><th>Método</th><th>Pagos</th><th>Total</th></tr></thead>
              <tbody>
                <tr><td>Stripe (online)</td><td className="num">{stripeRow?.c ?? '0'}</td><td className="num">{eur(Number(stripeRow?.total ?? 0))}</td></tr>
                <tr><td>Transferência (manual)</td><td className="num">{manualRow?.c ?? '0'}</td><td className="num">{eur(Number(manualRow?.total ?? 0))}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            Encomendas abertas (sem pagamento): <strong>{stats?.res_ab ?? '0'}</strong> — vê nas <a href="/admin/reservas" style={{ fontWeight: 700 }}>encomendas</a>.
          </p>
        </div>
        <div>
          <div className="box-t"><h3 style={{ fontSize: 18 }}>Atividade recente</h3></div>
          <div className="card" style={{ padding: 10 }}>
            {atividade.map((a) => (
              <div className="noti" key={a.id}>
                <div>
                  <div className="tit">{a.action} <span className="badge badge-mute">{a.actor_role}</span></div>
                  <div className="bdy">{a.detail}</div>
                  <div className="bdy" style={{ fontSize: 11 }}>{fmtDateTime(a.created_at)}</div>
                </div>
              </div>
            ))}
            {atividade.length === 0 ? <p className="muted small" style={{ padding: 8 }}>Sem atividade registada.</p> : null}
          </div>
        </div>
      </div>
    </PanelShell>
  );
}
