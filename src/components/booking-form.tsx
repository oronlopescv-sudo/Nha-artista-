'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { flash } from '@/components/action-button';

export type SlotOpt = { id: number; starts_at: string; label: string };

export function BookingForm({
  experienceId,
  bookingMode,
  kind,
  minBrief,
  slots,
  logged,
  loginUser,
  artistName,
  experienceTitle,
  price,
  hasStripe,
  login,
}: {
  experienceId: number;
  bookingMode: 'slot' | 'anytime';
  kind: string;
  minBrief: boolean;
  slots: SlotOpt[];
  logged: boolean;
  loginUser: string;
  artistName: string;
  experienceTitle: string;
  price: string;
  hasStripe: boolean;
  login: string;
}) {
  const router = useRouter();
  const [slot, setSlot] = useState<number | null>(null);
  const [brief, setBrief] = useState('');
  const [contact, setContact] = useState('');
  const [fanName, setFanName] = useState(loginUser);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [criada, setCriada] = useState<{ id: number; ref: string } | null>(null);
  const [pagando, setPagando] = useState(false);

  const needsBrief = kind === 'custom_video';

  if (!logged) {
    return (
      <div className="empty" style={{ textAlign: 'left' }}>
        <strong>Entra para contratar</strong>
        <p className="muted small" style={{ margin: '4px 0 12px' }}>
          As encomendas são feitas com conta, para os artistas saberem quem pediu.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link className="btn btn-gold btn-sm" href={`/entrar?next=${encodeURIComponent(`/experiencias/${experienceId}`)}`}>Entrar</Link>
          <Link className="btn btn-ghost btn-sm" href="/registar">Criar conta de fã</Link>
        </div>
      </div>
    );
  }

  if (criada) {
    return (
      <div className="card" style={{ padding: 18 }}>
        <div className="ok-box" style={{ marginBottom: 12 }}>
          Encomenda <strong>{criada.ref}</strong> criada. Falta o pagamento para o artista ver e aceitar.
        </div>
        {!hasStripe ? (
          <p className="muted small">
            A equipa ainda não tem pagamento online ativo. O administrador pode confirmar o pagamento por transferência.
          </p>
        ) : null}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {hasStripe ? (
            <button
              className="btn btn-gold"
              disabled={pagando}
              onClick={async () => {
                setPagando(true);
                setError('');
                try {
                  const r = await fetch('/api/conta', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'pagar', bookingId: criada.id }),
                  });
                  const d = (await r.json()) as { url?: string; error?: string };
                  if (r.ok && d.url) {
                    window.location.href = d.url;
                    return;
                  }
                  if (!r.ok) setError(d.error ?? 'Falhou.');
                } finally {
                  setPagando(false);
                }
              }}
            >
              {pagando ? 'A abrir o pagamento…' : 'Pagar online (Stripe)'}
            </button>
          ) : null}
          <button
            className="btn btn-ghost"
            disabled={pagando}
            onClick={async () => {
              setPagando(true);
              setError('');
              try {
                const r = await fetch('/api/conta', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'pagar', bookingId: criada.id, payMethod: 'manual' }),
                });
                const d = (await r.json()) as { error?: string };
                if (r.ok) {
                  flash('Pedido de pagamento manual registado.');
                  router.push('/conta/reservas');
                  return;
                }
                setError(d.error ?? 'Falhou.');
              } finally {
                setPagando(false);
              }
            }}
          >
            Pago por transferência — pedir confirmação
          </button>
          <Link className="btn btn-ghost" href="/conta/reservas">Ir para as minhas encomendas</Link>
        </div>
        {error ? <p className="err" style={{ marginTop: 10 }}>{error}</p> : null}
      </div>
    );
  }

  const canSubmit =
    (bookingMode === 'anytime' || slot !== null) && (!needsBrief || brief.trim().length >= 10) && fanName.trim().length >= 2;

  async function reservar() {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/conta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reservar', experienceId, slotId: bookingMode === 'slot' ? slot : null, brief, fanName, fanContact: contact }),
      });
      const d = (await r.json()) as { ok?: boolean; bookingId?: number; reference?: string; error?: string };
      if (r.ok && d.bookingId) {
        setCriada({ id: d.bookingId, ref: d.reference ?? '' });
        router.refresh();
      } else {
        setError(d.error ?? 'Falhou. Tenta outra vez.');
      }
    } catch {
      setError('Falhou a ligação. Tenta outra vez.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="card"
      style={{ padding: 16 }}
 onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) void reservar();
      }}
    >
      <h3 style={{ fontSize: 17 }}>Contratar «{experienceTitle}»</h3>
      {bookingMode === 'slot' ? (
        <div className="field">
          <label htmlFor="slot">Escolhe o horário <span className="muted small">(Cabo Verde — UTC-1)</span></label>
          {slots.length > 0 ? (
            <div className="slot-grid" id="slot">
              {slots.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  className={`slot ${slot === s.id ? 'selected' : ''}`}
                  aria-pressed={slot === s.id}
                  onClick={() => setSlot(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="empty">
              <strong>Sem horários livres agora</strong>
              <p className="muted small" style={{ margin: '4px 0 0' }}>
                {artistName} ainda não abriu franjas. Volta mais tarde ou escolhe outro serviço.
              </p>
            </div>
          )}
        </div>
      ) : (
        <p className="hint" style={{ margin: '6px 0' }}>
          {['video_call', 'call'].includes(kind)
            ? 'Sem data fixa: depois do pagamento, a equipa combina contigo a hora da chamada — que acontece fora do site (ex.: WhatsApp ou Zoom).'
            : ['custom_video', 'video_message', 'greeting'].includes(kind)
              ? 'Sem data fixa: o artista envia a tua gravação no prazo combinado.'
              : 'Sem data fixa — o artista combinará os detalhes contigo.'}
        </p>
      )}

      {needsBrief ? (
        <div className="field">
          <label htmlFor="brief">Instruções para o vídeo (mín. 10 caracteres)</label>
          <textarea
            id="brief"
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="Diz o nome de quem recebe, a ocasião e o que queres ouvir…"
            style={{ minHeight: 100 }}
          />
        </div>
      ) : (
        <div className="field">
          <label htmlFor="brief">Notas para o artista <span className="muted small">(opcional)</span></label>
          <textarea
            id="brief"
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="Pormenores úteis…"
            style={{ minHeight: 64 }}
          />
        </div>
      )}

      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
        <div className="field">
          <label htmlFor="fanName">O teu nome</label>
          <input id="fanName" value={fanName} onChange={(e) => setFanName(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="fanContact">Contacto <span className="muted small">(WhatsApp, telef. ou email)</span></label>
          <input id="fanContact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Opcional — ajuda o artista a falar contigo" />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
        <div>
          <span className="muted small">Preço</span>
          <div className="exp-price" style={{ fontSize: 20 }}>{price}</div>
        </div>
        <button className="btn btn-blue" type="submit" disabled={busy || !canSubmit}>
          {busy ? 'A contratar…' : 'Contratar'}
        </button>
      </div>
      {error ? <p className="err" style={{ marginTop: 10 }}>{error}</p> : null}
      <p className="hint" style={{ marginTop: 8 }}>
        A encomenda fica pendente até ao pagamento. Depois de concluída, podes avaliar o artista.
      </p>
    </form>
  );
}
