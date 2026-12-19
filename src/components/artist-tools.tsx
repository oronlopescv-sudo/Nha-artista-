'use client';

import { useState } from 'react';
import { IconHeart, IconHeartFull, IconGlobe } from '@/components/icons';
import { flash } from '@/components/action-button';

export function FavoriteButton({ artistId, initial }: { artistId: number; initial: boolean }) {
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      const r = await fetch('/api/conta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'favorito', artistId }),
      });
      const d = (await r.json()) as { favorito?: boolean };
      if (r.ok) setFav(!!d.favorito);
      else flash('Entra para guardar favoritos.', true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      className={`btn btn-sm ${fav ? 'btn-dark' : 'btn-ghost'}`}
      onClick={toggle}
      disabled={busy}
      aria-label={fav ? 'Remover dos favoritos' : 'Guardar nos favoritos'}
    >
      {fav ? <IconHeartFull size={15} /> : <IconHeart size={15} />}
      {fav ? 'Nos favoritos' : 'Guardar'}
    </button>
  );
}

export function ArtistaSocial({ social }: { social: Record<string, string> }) {
  const entries = Object.entries(social).filter(([, v]) => v);
  if (!entries.length) return null;
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {entries.map(([k, v]) => (
        <a
          key={k}
          href={v}
          target="_blank"
          rel="noreferrer nofollow"
          className="btn btn-sm btn-ghost"
          style={{ padding: '6px 11px' }}
          title={k}
        >
          <IconGlobe size={14} /> {k === 'website' ? 'Website' : k.charAt(0).toUpperCase() + k.slice(1)}
        </a>
      ))}
    </div>
  );
}

export function ReportButton({ kind, targetId, label = 'Denunciar' }: { kind: string; targetId: number; label?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (done) return <span className="muted small" id={`rep-done-${kind}-${targetId}`}>✓ Recebida — obrigado</span>;

  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      <button
        className="btn btn-sm btn-ghost"
        style={{ borderColor: 'transparent', color: 'var(--muted)' }}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {label}
      </button>
      {open ? (
        <div className="card" style={{ padding: 14, minWidth: 260, boxShadow: 'var(--shadow-float)', position: 'absolute', right: 0, top: 'calc(100% + 6px)', zIndex: 70 }}>
          <label htmlFor={`rep-${kind}-${targetId}`} className="hint" style={{ display: 'block', fontWeight: 700 }}>
            Motivo
          </label>
          <textarea
            id={`rep-${kind}-${targetId}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Diz o que está a acontecer…"
            maxLength={1000}
            style={{ minHeight: 70, marginTop: 4 }}
            className="field"
          />
          {error ? <p className="err">{error}</p> : null}
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button
              className="btn btn-gold btn-sm"
              disabled={busy || reason.trim().length < 5}
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  const r = await fetch('/api/conta', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'report', kind, targetId, reason }),
                  });
                  const d = (await r.json()) as { error?: string };
                  if (r.ok) setDone(true);
                  else setError(d.error ?? 'Falhou. Tenta outra vez.');
                } finally {
                  setBusy(false);
                }
              }}
            >
              Enviar denúncia
            </button>
            <button className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>Fechar</button>
          </div>
        </div>
      ) : null}
    </span>
  );
}
