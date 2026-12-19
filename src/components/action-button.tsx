'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function ActionButton({
  endpoint,
  body,
  label,
  className = 'btn btn-sm btn-ghost',
  confirmText,
  toastOnError = true,
}: {
  endpoint: string;
  body: Record<string, unknown>;
  label: string;
  className?: string;
  confirmText?: string;
  toastOnError?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function go() {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await r.json()) as { error?: string };
      if (!r.ok) {
        if (toastOnError) flash(data.error ?? 'Falhou. Tenta outra vez.');
      } else {
        flash('Feito.');
        router.refresh();
      }
    } catch {
      if (toastOnError) flash('Falhou a ligação. Tenta outra vez.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button className={className} onClick={go} disabled={busy}>
      {busy ? '…' : label}
    </button>
  );
}

export function flash(msg: string, isError = false) {
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'err' : ''}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}
