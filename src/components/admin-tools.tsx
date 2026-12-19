'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { flash } from '@/components/action-button';

async function postAdmin(body: Record<string, unknown>) {
  const r = await fetch('/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const d = (await r.json()) as { error?: string };
  if (!r.ok) throw new Error(d.error ?? 'Falhou.');
}

export function DefinicoesForm({
  commissionRate,
  contactEmail,
  heroTagline,
  announcement,
  pages,
}: {
  commissionRate: number;
  contactEmail: string;
  heroTagline: string;
  announcement: string;
  pages: { sobre: string; ajuda: string; termos: string; privacidade: string };
}) {
  const router = useRouter();
  const [f, setF] = useState({
    commission_rate: String(commissionRate),
    contact_email: contactEmail,
    hero_tagline: heroTagline,
    site_announcement: announcement,
    page_sobre: pages.sobre,
    page_ajuda: pages.ajuda,
    page_termos: pages.termos,
    page_privacidade: pages.privacidade,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="card box"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await postAdmin({ action: 'definicoes', ...f });
          flash('Definições guardadas.');
          router.refresh();
        } catch (er) {
          setError(er instanceof Error ? er.message : 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 style={{ fontSize: 17, marginBottom: 8 }}>Regra do negócio</h3>
      <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>
        <div className="field">
          <label htmlFor="cr">Comissão da plataforma (%)</label>
          <input id="cr" value={f.commission_rate} onChange={(e) => setF({ ...f, commission_rate: e.target.value })} inputMode="numeric" required />
          <span className="hint">Refe: 20% — o fã paga 100€, o artista recebe 80€, a plataforma fica com 20€.</span>
        </div>
        <div className="field">
          <label htmlFor="ce">Email dos contactos</label>
          <input id="ce" value={f.contact_email} onChange={(e) => setF({ ...f, contact_email: e.target.value })} placeholder="contacto@nhaartista.cv" />
        </div>
        <div className="field">
          <label htmlFor="he">Frase da entrada</label>
          <input id="he" value={f.hero_tagline} onChange={(e) => setF({ ...f, hero_tagline: e.target.value })} />
        </div>
      </div>

      <h3 style={{ fontSize: 17, margin: '12px 0 8px' }}>Textos das páginas</h3>
      <div className="field">
        <label htmlFor="ps">Página «Sobre»</label>
        <textarea id="ps" value={f.page_sobre} onChange={(e) => setF({ ...f, page_sobre: e.target.value })} style={{ minHeight: 80 }} />
      </div>
      <div className="field">
        <label htmlFor="pj">Página «Ajuda»</label>
        <textarea id="pj" value={f.page_ajuda} onChange={(e) => setF({ ...f, page_ajuda: e.target.value })} style={{ minHeight: 80 }} />
      </div>
      <div className="field">
        <label htmlFor="pt">Termos</label>
        <textarea id="pt" value={f.page_termos} onChange={(e) => setF({ ...f, page_termos: e.target.value })} style={{ minHeight: 70 }} />
      </div>
      <div className="field">
        <label htmlFor="pp">Privacidade</label>
        <textarea id="pp" value={f.page_privacidade} onChange={(e) => setF({ ...f, page_privacidade: e.target.value })} style={{ minHeight: 70 }} />
      </div>
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" disabled={busy}>{busy ? 'A guardar…' : 'Guardar definições'}</button>
    </form>
  );
}

export function ArtistaCreateForm({ countries }: { countries: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', email: '', password: '', artisticName: '', country: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open)
    return (
      <button className="btn btn-gold btn-sm" onClick={() => setOpen(true)}>+ Criar artista</button>
    );

  return (
    <form
      className="card"
      style={{ padding: 16, width: '100%' }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await postAdmin({ action: 'artistas-criar', ...f });
          flash('Artista criado (aprovado).');
          setOpen(false);
          router.refresh();
        } catch (er) {
          setError(er instanceof Error ? er.message : 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
        <div className="field"><label htmlFor="cn">Nome da pessoa</label><input id="cn" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
        <div className="field"><label htmlFor="cem">Email</label><input id="cem" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></div>
        <div className="field"><label htmlFor="cp">Passe <span className="muted small">(8+, entrega na mão)</span></label><input id="cp" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={8} /></div>
        <div className="field"><label htmlFor="ca">Nome artístico</label><input id="ca" value={f.artisticName} onChange={(e) => setF({ ...f, artisticName: e.target.value })} required /></div>
        <div className="field">
          <label htmlFor="cc">País</label>
          <input id="cc" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} list="paises" />
          <datalist id="paises">{countries.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
      </div>
      {error ? <p className="err">{error}</p> : null}
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn btn-gold" disabled={busy}>{busy ? 'A criar…' : 'Criar artista'}</button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Fechar</button>
      </div>
    </form>
  );
}

export function CategoriaForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await postAdmin({ action: 'categoria-criar', name });
          flash('Categoria criada.');
          setName('');
          router.refresh();
        } catch (er) {
          setError(er instanceof Error ? er.message : 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field" style={{ flex: '1 1 220px', marginTop: 0 }}>
        <label htmlFor="cat-n">Nova categoria</label>
        <input id="cat-n" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
      </div>
      <button className="btn btn-gold" disabled={busy}>Criar categoria</button>
      {error ? <p className="err" style={{ width: '100%' }}>{error}</p> : null}
    </form>
  );
}

export function PayoutRefForm({ payoutId }: { payoutId: number }) {
  const router = useRouter();
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await postAdmin({ action: 'payout-marcar-pago', payoutId, reference: ref });
          flash('Transferência marcada como paga.');
          router.refresh();
        } catch (er) {
          setError(er instanceof Error ? er.message : 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <input
        value={ref}
        onChange={(e) => setRef(e.target.value)}
        required
        minLength={3}
        placeholder="Referência (comprovativo)"
        style={{ border: '1px solid var(--line)', borderRadius: 8, padding: '6px 10px', minWidth: 180 }}
        aria-label="Referência da transferência"
      />
      <button className="btn btn-ok btn-sm" disabled={busy}>Marcar paga</button>
      {error ? <p className="err" style={{ width: '100%' }}>{error}</p> : null}
    </form>
  );
}

export function ManualPayButton({ paymentId }: { paymentId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-ok btn-sm"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm('Confirmas que RECEBESTE o dinheiro desta encomenda?')) return;
        setBusy(true);
        try {
          await postAdmin({ action: 'manual-marcar-pago', paymentId });
          flash('Encomenda ficou paga — artista avisado.');
          router.refresh();
        } catch (er) {
          flash(er instanceof Error ? er.message : 'Falhou.', true);
        } finally {
          setBusy(false);
        }
      }}
    >
      Confirmar recebimento
    </button>
  );
}

export function DenunciaResolveForm({ reportId }: { reportId: number }) {
  const router = useRouter();
  const [res, setRes] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await postAdmin({ action: 'denuncia-resolver', reportId, resolution: res });
          flash('Denúncia resolvida.');
          router.refresh();
        } catch {
          flash('Falhou.', true);
        } finally {
          setBusy(false);
        }
      }}
    >
      <input
        value={res}
        onChange={(e) => setRes(e.target.value)}
        placeholder="Nota (opcional)"
        style={{ border: '1px solid var(--line)', borderRadius: 8, padding: '6px 10px', minWidth: 150 }}
        aria-label="Resolução"
      />
      <button className="btn btn-ok btn-sm" disabled={busy}>Resolver</button>
    </form>
  );
}

/** Adicionar música autorizada ao perfil de um artista (ficheiro de áudio, gerido pela equipa). */
export function MusicaAddForm({ artists }: { artists: { id: number; name: string }[] }) {
  const router = useRouter();
  const fRef = useRef<HTMLFormElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      ref={fRef}
      className="card"
      style={{ padding: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        fd.set('action', 'musica-add');
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/admin', { method: 'POST', body: fd });
          const d = (await r.json()) as { error?: string };
          if (!r.ok) throw new Error(d.error ?? 'Falhou.');
          flash('Música adicionada.');
          form.reset();
          router.refresh();
        } catch (er) {
          setError(er instanceof Error ? er.message : 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field" style={{ flex: '1 1 220px', marginTop: 0 }}>
        <label htmlFor="ma-artist">Artista</label>
        <select id="ma-artist" name="artistId" required>
          {artists.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>
      <div className="field" style={{ flex: '1 1 220px', marginTop: 0 }}>
        <label htmlFor="ma-title">Título</label>
        <input id="ma-title" name="title" required minLength={2} maxLength={180} style={{ minWidth: 180 }} />
      </div>
      <div className="field" style={{ flex: '1 1 260px', marginTop: 0 }}>
        <label htmlFor="ma-file">Ficheiro de áudio</label>
        <input id="ma-file" name="file" type="file" accept="audio/*" required />
      </div>
      <button className="btn btn-gold" style={{ marginTop: 24 }} disabled={busy}>{busy ? 'A enviar…' : 'Adicionar música'}</button>
      {error ? <p className="err" style={{ width: '100%' }}>{error}</p> : null}
    </form>
  );
}
