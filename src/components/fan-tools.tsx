'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { flash } from '@/components/action-button';

export function DefinicoesFanForm({ name }: { name: string }) {
  const router = useRouter();
  const [n, setN] = useState(name);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);

  return (
    <form
      className="card"
      style={{ padding: 16 }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        setOk(false);
        try {
          const r = await fetch('/api/conta', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'definicoes', avatarName: n, password: password || undefined }),
          });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            setOk(true);
            setPassword('');
            router.refresh();
          } else setError(d.error ?? 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field">
        <label htmlFor="dn">Nome</label>
        <input id="dn" value={n} onChange={(e) => setN(e.target.value)} required minLength={2} />
      </div>
      <div className="field">
        <label htmlFor="dp">Nova passe <span className="muted small">(deixa vazio para manter)</span></label>
        <input id="dp" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} placeholder="Minimo 8 caracteres" />
      </div>
      {ok ? <p className="ok-box">Guardado.</p> : null}
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button>
    </form>
  );
}

export function AvaliarForm({ bookingId, title }: { bookingId: number; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) {
    return (
      <button className="btn btn-gold btn-sm" onClick={() => setOpen(true)}>
        Avaliar «{title}»
      </button>
    );
  }

  return (
    <div className="card" style={{ padding: 14, marginTop: 8 }}>
      <div className="chips" style={{ marginBottom: 8 }} role="radiogroup" aria-label="Estrelas">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            className="chip"
            aria-pressed={i === rating}
            onClick={() => setRating(i)}
            style={{ color: i <= rating ? 'var(--gold-strong)' : 'var(--muted)' }}
          >
            ★ {i}
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Como correu? Diz para os próximos fãs…"
        maxLength={1200}
        style={{ minHeight: 80, width: '100%', border: '1px solid var(--line)', borderRadius: 10, padding: '9px 12px' }}
      />
      {error ? <p className="err" style={{ marginTop: 6 }}>{error}</p> : null}
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button
          className="btn btn-gold btn-sm"
          disabled={busy || comment.trim().length < 5}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              const r = await fetch('/api/conta', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'avaliar', bookingId, rating, comment }),
              });
              const d = (await r.json()) as { error?: string };
              if (r.ok) {
                flash('Obrigado! Avaliação publicada.');
                setOpen(false);
                router.refresh();
              } else setError(d.error ?? 'Falhou.');
            } finally {
              setBusy(false);
            }
          }}
        >
          Publicar avaliação
        </button>
        <button className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>Fechar</button>
      </div>
    </div>
  );
}

export function NotificacoesList({ items }: { items: { id: number; title: string; body: string; link: string | null; read_at: string | null; created_at: string }[] }) {
  const router = useRouter();

  async function marcarTodas() {
    await fetch('/api/conta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ler-noti', all: true }),
    });
    router.refresh();
  }

  if (!items.length) return <p className="muted">Sem notificações ainda.</p>;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
        <button className="btn btn-sm btn-ghost" onClick={marcarTodas}>Marcar tudo como lido</button>
      </div>
      <div className="card" style={{ overflow: 'hidden' }}>
        {items.map((n) => (
          <NotiRow key={n.id} n={n} />
        ))}
      </div>
    </>
  );
}

function NotiRow({ n }: { n: { id: number; title: string; body: string; link: string | null; read_at: string | null; created_at: string } }) {
  const router = useRouter();
  const inner = (
    <div className={`noti ${n.read_at ? '' : 'unread'}`}>
      <div style={{ minWidth: 0 }}>
        <div className="tit">{n.title}</div>
        {n.body ? <div className="bdy">{n.body}</div> : null}
        <div className="bdy" style={{ fontSize: 11 }}>{new Date(n.created_at).toLocaleString('pt-PT')}</div>
      </div>
    </div>
  );
  return n.link ? (
    <Link
      href={n.link ?? '/'}
      onClick={async (e) => {
        if (n.read_at) return;
        e.preventDefault();
        await fetch('/api/conta', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'ler-noti', notificationId: n.id }),
        });
        router.push(n.link ?? '/');
        router.refresh();
      }}
    >
      {inner}
    </Link>
  ) : (
    inner
  );
}
