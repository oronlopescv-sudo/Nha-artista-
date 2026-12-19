'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Logo } from '@/components/header';
import { IconMic } from '@/components/icons';

function useNextHref(): string {
  const sp = useSearchParams();
  const next = sp.get('next') ?? '';
  return next.startsWith('/') ? next : '';
}

function dashFor(role: string): string {
  if (role === 'admin') return '/admin';
  if (role === 'artist') return '/painel';
  return '/conta';
}

export function LoginForm() {
  const router = useRouter();
  const next = useNextHref();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'login', email, password }),
          });
          const d = (await r.json()) as { role?: string; error?: string };
          if (r.ok) {
            router.push(next || dashFor(d.role ?? 'fan'));
            router.refresh();
          } else {
            setError(d.error ?? 'Falhou. Tenta outra vez.');
          }
        } catch {
          setError('Falhou a ligação. Tenta outra vez.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Passe</label>
        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </div>
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" style={{ width: '100%', marginTop: 8 }} disabled={busy}>
        {busy ? 'A entrar…' : 'Entrar'}
      </button>
      <p className="small muted" style={{ textAlign: 'center', marginTop: 14 }}>
        Sem conta? <Link href="/registar" style={{ fontWeight: 700 }}>Registar fã</Link> ·{' '}
        <Link href="/registar/artista" style={{ fontWeight: 700 }}>Registar artista</Link>
      </p>
      <p className="small" style={{ textAlign: 'center' }}>
        <Link href="/recuperar-passe" className="muted">Esqueci-me da passe</Link>
      </p>
    </form>
  );
}

export function RegisterFanForm() {
  const router = useRouter();
  const next = useNextHref();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'register-fan', name, email, password }),
          });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            router.push(next || '/conta');
            router.refresh();
          } else {
            setError(d.error ?? 'Falhou. Tenta outra vez.');
          }
        } catch {
          setError('Falhou a ligação. Tenta outra vez.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field">
        <label htmlFor="name">O teu nome</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
      </div>
      <div className="field">
        <label htmlFor="remail">Email</label>
        <input id="remail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div className="field">
        <label htmlFor="rpassword">Passe <span className="muted">(mínimo 8)</span></label>
        <input id="rpassword" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
      </div>
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" style={{ width: '100%', marginTop: 8 }} disabled={busy}>
        {busy ? 'A criar conta…' : 'Criar conta de fã'}
      </button>
      <p className="small muted" style={{ textAlign: 'center', marginTop: 14 }}>
        Já tens conta? <Link href="/entrar" style={{ fontWeight: 700 }}>Entrar</Link>
      </p>
    </form>
  );
}

export function RegisterArtistForm({ categories }: { categories: { id: number; name: string }[] }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [artisticName, setArtisticName] = useState('');
  const [country, setCountry] = useState('Cabo Verde');
  const [categoryId, setCategoryId] = useState('');
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'register-artist',
              name, email, password, artisticName, country, categoryId: categoryId ? Number(categoryId) : null, tagline, bio,
            }),
          });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            router.push('/painel');
            router.refresh();
          } else {
            setError(d.error ?? 'Falhou. Tenta outra vez.');
          }
        } catch {
          setError('Falhou a ligação. Tenta outra vez.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
        <div className="field">
          <label htmlFor="a-name">O teu nome</label>
          <input id="a-name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="a-email">Email</label>
          <input id="a-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="a-pass">Passe <span className="muted">(mínimo 8)</span></label>
          <input id="a-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        </div>
      </div>
      <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
        <div className="field">
          <label htmlFor="a-art">Nome artístico</label>
          <input id="a-art" value={artisticName} onChange={(e) => setArtisticName(e.target.value)} required minLength={2} />
        </div>
        <div className="field">
          <label htmlFor="a-country">País</label>
          <input id="a-country" value={country} onChange={(e) => setCountry(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="a-cat">Categoria</label>
          <select id="a-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">— escolhe —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="a-tag">Frase curta <span className="muted">(aparece na ficha)</span></label>
        <input id="a-tag" value={tagline} maxLength={140} onChange={(e) => setTagline(e.target.value)} placeholder="Ex.: Morna e funaná de sempre, com voz nova." />
      </div>
      <div className="field">
        <label htmlFor="a-bio">Biografia</label>
        <textarea id="a-bio" value={bio} onChange={(e) => setBio(e.target.value)} required placeholder="Quem és, cantas o quê, onde já tocaste… (2–6 frases)" style={{ minHeight: 110 }} />
      </div>
      <p className="hint">O perfil entra em análise. Quando a equipa aprovares, publishes e ficas no catálogo.</p>
      {error ? <p className="err" style={{ marginTop: 4 }}>{error}</p> : null}
      <button className="btn btn-gold" style={{ width: '100%', marginTop: 8 }} disabled={busy}>
        {busy ? 'A registar…' : 'Registar como artista'}
      </button>
      <p className="small muted" style={{ textAlign: 'center', marginTop: 14 }}>
        Já tens conta? <Link href="/entrar" style={{ fontWeight: 700 }}>Entrar</Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  if (sent) {
    return (
      <div className="ok-box">
        Se o email existir na plataforma, a receberá o link para repor a passe (válido 2 horas).
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'forgot', email }),
          });
          if (r.ok) setSent(true);
          else {
            const d = (await r.json()) as { error?: string };
            setError(d.error ?? 'Falhou. Tenta outra vez.');
          }
        } catch {
          setError('Falhou a ligação. Tenta outra vez.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field">
        <label htmlFor="femail">Email</label>
        <input id="femail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" style={{ width: '100%' }} disabled={busy}>
        {busy ? 'A enviar…' : 'Enviar link para repor passe'}
      </button>
      <p className="small muted" style={{ textAlign: 'center', marginTop: 14 }}>
        <Link href="/entrar">Voltar a entrar</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  if (done) {
    return (
      <div className="ok-box">
        Passe reposta. <Link href="/entrar" style={{ fontWeight: 700 }}>Entra com a nova passe.</Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'reset', token, password }),
          });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            setDone(true);
            router.refresh();
          } else setError(d.error ?? 'Falhou. Tenta outra vez.');
        } catch {
          setError('Falhou a ligação. Tenta outra vez.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field">
        <label htmlFor="npassword">Nova passe <span className="muted">(mínimo 8)</span></label>
        <input id="npassword" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
      </div>
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" style={{ width: '100%' }} disabled={busy}>
        {busy ? 'A guardar…' : 'Repor passe'}
      </button>
    </form>
  );
}

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="auth-wrap">
      <Link href="/" className="auth-logo">
        <IconMic size={36} style={{ color: 'var(--gold-strong)' }} />
        <strong style={{ letterSpacing: 2 }}>NHÁ ARTISTA</strong>
      </Link>
      <div className="card auth-card">
        <h1 style={{ fontSize: 22, marginBottom: 14 }}>{title}</h1>
        {children}
      </div>
    </div>
  );
}
