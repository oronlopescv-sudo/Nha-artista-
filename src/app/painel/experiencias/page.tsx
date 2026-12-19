import { q, one } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { ExperienciaForm, ServicioFotoButton } from '@/components/painel-tools';
import { ActionButton } from '@/components/action-button';
import { eur, KIND_LABELS } from '@/lib/format';
import { Badge } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Serviços' };

type ERow = { id: number; kind: string; title: string; description: string; duration_min: number; price_cents: number; booking_mode: string; status: string; reservas: string; image_path: string | null };

export default async function ExperienciasPage() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{ id: number; artistic_name: string }>(`SELECT id, artistic_name FROM artists WHERE user_id = $1`, [user.id]);
  if (!a) return null;
  const badge = await artistBadges(a.id, user.id);

  const exps = await q<ERow>(
    `SELECT e.id, e.kind, e.title, e.description, e.duration_min, e.price_cents, e.booking_mode, e.status,
            image_path, (SELECT count(*)::text FROM bookings b WHERE b.experience_id = e.id) AS reservas
     FROM experiences e WHERE e.artist_id = $1 ORDER BY e.created_at DESC`,
    [a.id],
  );

  return (
    <PanelShell nav={painelNav(badge)} title="Serviços">
      <ExperienciaForm />
      <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
        {exps.map((e) => (
          <div className="card" key={e.id} style={{ padding: 15 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <strong>{e.title}</strong>
                <div className="muted small">
                  {KIND_LABELS[e.kind]} · {e.duration_min} min · {e.booking_mode === 'slot' ? 'com data' : 'sem data fixa'} · {Number(e.reservas)} encomenda(s)
                </div>
                {e.description ? <div className="small" style={{ marginTop: 4, color: 'var(--ink-2)' }}>{e.description.slice(0, 180)}</div> : null}
              </div>
              <Badge status={e.status === 'active' ? 'active' : 'hidden'} />
              <strong className="num">{eur(e.price_cents)}</strong>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <ServicioFotoButton experienceId={e.id} />
              {e.image_path ? <span className="muted small" style={{ alignSelf: 'center' }}>foto ✓</span> : null}
              <details style={{ width: '100%' }}>
                <summary className="btn btn-sm btn-ghost" style={{ width: 'fit-content', cursor: 'pointer' }}>Editar</summary>
                <div style={{ marginTop: 10 }}>
                  <ExperienciaForm exp={e} />
                </div>
              </details>
              <ActionButton
                endpoint="/api/painel"
                body={{ action: 'experiencia-status', id: e.id, status: e.status === 'active' ? 'paused' : 'active' }}
                label={e.status === 'active' ? 'Pausar' : 'Ativar'}
                className="btn btn-sm btn-ghost"
              />
              {Number(e.reservas) === 0 ? (
                <ActionButton endpoint="/api/painel" body={{ action: 'experiencia-del', id: e.id }} label="Apagar" className="btn btn-sm btn-bad" confirmText={`Apagar «${e.title}»?`} />
              ) : (
                <span className="muted small" style={{ alignSelf: 'center' }}>Tem encomendas: só pausar.</span>
              )}
            </div>
          </div>
        ))}
        {exps.length === 0 ? <p className="muted">Cria o primeiro serviço — o formulário está acima.</p> : null}
      </div>
    </PanelShell>
  );
}
