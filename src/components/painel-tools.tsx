'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { flash } from '@/components/action-button';
import { SEM_DATA_KINDS } from '@/lib/format';

/* ------------------------------- perfil ------------------------------- */
export function PerfilForm({
  artist,
}: {
  artist: {
    artistic_name: string;
    tagline: string;
    bio: string;
    country: string;
    social_links: Record<string, string> | null;
    photo_path: string | null;
    cover_path: string | null;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [f, setF] = useState({
    artistic_name: artist.artistic_name,
    tagline: artist.tagline,
    bio: artist.bio,
    country: artist.country,
    website: artist.social_links?.website ?? '',
    instagram: artist.social_links?.instagram ?? '',
    tiktok: artist.social_links?.tiktok ?? '',
    youtube: artist.social_links?.youtube ?? '',
    facebook: artist.social_links?.facebook ?? '',
    x: artist.social_links?.x ?? '',
  });

  async function submit(e: React.FormEvent & { currentTarget: HTMLFormElement }) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setOk(false);
    try {
      const fd = new FormData();
      fd.set('action', 'perfil');
      fd.set('artistic_name', f.artistic_name);
      fd.set('tagline', f.tagline);
      fd.set('bio', f.bio);
      fd.set('country', f.country);
      fd.set('social_links', JSON.stringify({
        website: f.website, instagram: f.instagram, tiktok: f.tiktok, youtube: f.youtube, facebook: f.facebook, x: f.x,
      }));
      const form = e.currentTarget;
      const photo = (form.elements.namedItem('photo') as HTMLInputElement | null)?.files?.[0];
      const cover = (form.elements.namedItem('cover') as HTMLInputElement | null)?.files?.[0];
      if (photo) fd.set('photo', photo);
      if (cover) fd.set('cover', cover);
      const r = await fetch('/api/painel', { method: 'POST', body: fd });
      const d = (await r.json()) as { error?: string };
      if (r.ok) {
        setOk(true);
        router.refresh();
      } else setError(d.error ?? 'Falhou.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" style={{ padding: 16 }} onSubmit={submit}>
      <h3 style={{ fontSize: 17, marginBottom: 8 }}>Perfil público</h3>
      <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))' }}>
        <div className="field">
          <label htmlFor="an">Nome artístico</label>
          <input id="an" value={f.artistic_name} onChange={(e) => setF({ ...f, artistic_name: e.target.value })} required minLength={2} />
        </div>
        <div className="field">
          <label htmlFor="co">País</label>
          <input id="co" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="tg">Frase curta</label>
        <input id="tg" value={f.tagline} maxLength={140} onChange={(e) => setF({ ...f, tagline: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="bi">Biografia</label>
        <textarea id="bi" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} style={{ minHeight: 130 }} />
      </div>
      <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))' }}>
        <div className="field">
          <label htmlFor="ph">Nova foto de perfil <span className="muted small">(JPG/PNG ≤10MB)</span></label>
          <input id="ph" type="file" name="photo" accept="image/*" />
        </div>
        <div className="field">
          <label htmlFor="cv">Nova imagem de capa</label>
          <input id="cv" type="file" name="cover" accept="image/*" />
        </div>
      </div>

      <h3 style={{ fontSize: 15, margin: '10px 0 4px' }}>Ligações (redes)</h3>
      <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
        {(['website', 'instagram', 'tiktok', 'youtube', 'facebook', 'x'] as const).map((k) => (
          <div className="field" key={k}>
            <label htmlFor={`s-${k}`}>{k === 'website' ? 'Website' : k.charAt(0).toUpperCase() + k.slice(1)}</label>
            <input id={`s-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder="https://…" type="url" />
          </div>
        ))}
      </div>

      {ok ? <p className="ok-box">Perfil guardado.</p> : null}
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" disabled={busy}>{busy ? 'A guardar…' : 'Guardar perfil'}</button>
    </form>
  );
}

/* ------------------------------- galeria ------------------------------- */
export function GaleriaForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="card"
      style={{ padding: 16, display: 'flex', gap: 10, alignItems: 'end', flexWrap: 'wrap' }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const fd = new FormData();
          fd.set('action', 'galeria');
          const input = (e.currentTarget.elements.namedItem('files') as HTMLInputElement | null);
          const caption = (e.currentTarget.elements.namedItem('caption') as HTMLInputElement | null)?.value ?? '';
          fd.set('caption', caption);
          for (const file of input?.files ?? []) fd.append('files', file);
          if (!input?.files?.length) {
            setError('Escolhe pelo menos uma fotografia.');
            return;
          }
          const r = await fetch('/api/painel', { method: 'POST', body: fd });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            flash('Fotografias adicionadas.');
            router.refresh();
          } else setError(d.error ?? 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field" style={{ flex: '1 1 220px' }}>
        <label htmlFor="gf">Fotografias (até 8 por vez)</label>
        <input id="gf" type="file" name="files" accept="image/*" multiple />
      </div>
      <div className="field" style={{ flex: '1 1 180px' }}>
        <label htmlFor="gc">Legenda (opcional)</label>
        <input id="gc" name="caption" placeholder="Ex.: ensaio do novo álbum" />
      </div>
      <button className="btn btn-gold" disabled={busy}>{busy ? 'A enviar…' : 'Adicionar'}</button>
      {error ? <p className="err" style={{ width: '100%' }}>{error}</p> : null}
    </form>
  );
}

/* ------------------------------- obras (música/vídeo) ------------------------------- */
export function ObraForm({ kind }: { kind: 'music' | 'video' }) {
  const router = useRouter();
  const [source, setSource] = useState<'upload' | 'youtube'>('upload');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="card"
      style={{ padding: 16 }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const fd = new FormData();
          fd.set('action', 'obra');
          fd.set('kind', kind);
          fd.set('title', (e.currentTarget.elements.namedItem('title') as HTMLInputElement | null)?.value ?? '');
          if (source === 'upload') fd.set('file', ((e.currentTarget.elements.namedItem('file') as HTMLInputElement | null)?.files ?? [])[0] ?? new File([], ''));
          else fd.set('link', (e.currentTarget.elements.namedItem('link') as HTMLInputElement | null)?.value ?? '');
          const r = await fetch('/api/painel', { method: 'POST', body: fd });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            flash(kind === 'music' ? 'Música publicada.' : 'Vídeo publicado.');
            router.refresh();
            e.currentTarget.reset();
          } else setError(d.error ?? 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 style={{ fontSize: 17 }}>{kind === 'music' ? 'Publicar música' : 'Publicar vídeo'}</h3>
      <div className="field">
        <label htmlFor={`t-${kind}`}>Título</label>
        <input id={`t-${kind}`} name="title" required minLength={2} placeholder="Nome da faixa ou do clip" />
      </div>
      <div className="chips" style={{ marginBottom: 6 }}>
        <button type="button" className="chip" aria-pressed={source === 'upload'} onClick={() => setSource('upload')}>
          {kind === 'music' ? 'Ficheiro MP3/M4A/WAV/OGG (≤25MB)' : 'Ficheiro MP4/WEBM (≤80MB)'}
        </button>
        {kind === 'video' ? (
          <button type="button" className="chip" aria-pressed={source === 'youtube'} onClick={() => setSource('youtube')}>
            Link do YouTube
          </button>
        ) : null}
      </div>
      {source === 'upload' ? (
        <div className="field">
          <label htmlFor={`f-${kind}`}>Ficheiro</label>
          <input id={`f-${kind}`} type="file" name="file" accept={kind === 'music' ? 'audio/*' : 'video/*'} required={source === 'upload'} />
        </div>
      ) : (
        <div className="field">
          <label htmlFor={`l-${kind}`}>Link do YouTube</label>
          <input id={`l-${kind}`} name="link" type="url" placeholder="https://www.youtube.com/watch?v=…" />
        </div>
      )}
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" disabled={busy}>{busy ? 'A publicar…' : 'Publicar'}</button>
    </form>
  );
}

/* ------------------------------- experiências ------------------------------- */
const EXP_KINDS = [
  { v: 'video_call', l: 'Videochamada privada' },
  { v: 'call', l: 'Chamada telefónica' },
  { v: 'custom_video', l: 'Vídeo personalizado' },
  { v: 'video_message', l: 'Mensagem gravada em vídeo' },
  { v: 'greeting', l: 'Mensagem de felicitação' },
  { v: 'meeting', l: 'Encontro presencial' },
  { v: 'dinner', l: 'Jantar exclusivo' },
  { v: 'party', l: 'Participação em festa' },
  { v: 'show', l: 'Atuação em evento privado' },
  { v: 'other', l: 'Outro serviço' },
];

export function ExperienciaForm({ exp }: { exp?: { id: number; kind: string; title: string; description: string; duration_min: number; price_cents: number; booking_mode: string; status: string } }) {
  const router = useRouter();
  const [f, setF] = useState({
    kind: exp?.kind ?? 'video_call',
    title: exp?.title ?? '',
    description: exp?.description ?? '',
    price: exp ? String(exp.price_cents / 100) : '',
    duration_min: exp?.duration_min ? String(exp.duration_min) : '15',
    mode: exp?.booking_mode ?? 'slot',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="card"
      style={{ padding: 16 }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/painel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'experiencia-save', id: exp?.id, ...f, duration_min: Number(f.duration_min) }),
          });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            flash(exp ? 'Serviço atualizado.' : 'Serviço criado.');
            router.refresh();
          } else setError(d.error ?? 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 style={{ fontSize: 16 }}>{exp ? 'Editar serviço' : 'Novo serviço'}</h3>
      <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}>
        <div className="field">
          <label htmlFor={`k-${exp?.id ?? 'n'}`}>Tipo</label>
          <select id={`k-${exp?.id ?? 'n'}`} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, mode: SEM_DATA_KINDS.includes(e.target.value) ? 'anytime' : 'slot' })}>
            {EXP_KINDS.map((k) => (
              <option key={k.v} value={k.v}>{k.l}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`ti-${exp?.id ?? 'n'}`}>Título</label>
          <input id={`ti-${exp?.id ?? 'n'}`} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required minLength={3} placeholder="Ex.: Chamada de vídeo de 15 minutos" />
        </div>
        <div className="field">
          <label htmlFor={`p-${exp?.id ?? 'n'}`}>Preço (€)</label>
          <input id={`p-${exp?.id ?? 'n'}`} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} required placeholder="25" inputMode="decimal" />
        </div>
        <div className="field">
          <label htmlFor={`d-${exp?.id ?? 'n'}`}>Duração (min)</label>
          <input id={`d-${exp?.id ?? 'n'}`} value={f.duration_min} onChange={(e) => setF({ ...f, duration_min: e.target.value })} inputMode="numeric" />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`de-${exp?.id ?? 'n'}`}>Descrição <span className="muted small">(o que o fã vai viver, condições…)</span></label>
        <textarea id={`de-${exp?.id ?? 'n'}`} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} style={{ minHeight: 80 }} />
      </div>
      <p className="hint">{f.mode === 'slot' ? 'Com data: o fã escolhe uma franja do teu calendário.' : 'Sem data fixa: a hora combina-se após o pagamento' + (SEM_DATA_KINDS.includes(f.kind) ? ' — chamadas e gravações realizam-se fora do site, coordenadas pela equipa.' : '.')}</p>
      {error ? <p className="err">{error}</p> : null}
      <button className="btn btn-gold" disabled={busy}>{busy ? 'A guardar…' : exp ? 'Guardar alterações' : 'Criar serviço'}</button>
    </form>
  );
}

/* ------------------------------- disponibilidade ------------------------------- */
export function SlotForm({ defaultDuration }: { defaultDuration: number }) {
  const router = useRouter();
  const [starts, setStarts] = useState('');
  const [dur, setDur] = useState(String(defaultDuration));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="card"
      style={{ padding: 16, display: 'flex', gap: 10, alignItems: 'end', flexWrap: 'wrap' }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          // o valor do DOM é a fonte de verdade: se o utilizador preencheu
          // antes da hidratação, o estado React é ignorado sem perder o preenchimento
          const form = e.currentTarget;
          const elSt = form.elements.namedItem('st') as HTMLInputElement | null;
          const elDur = form.elements.namedItem('sdu') as HTMLInputElement | null;
          const st = starts || elSt?.value || '';
          const durVal = elDur?.value || dur;
          const r = await fetch('/api/painel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'slot-add', starts: st, duration_min: Number(durVal) }),
          });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            flash('Franja aberta.');
            setStarts('');
            router.refresh();
          } else setError(d.error ?? 'Falhou.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="field">
        <label htmlFor="st">Data e hora <span className="muted small">— horário de Cabo Verde (UTC-1)</span></label>
        <input id="st" type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} required />
      </div>
      <div className="field">
        <label htmlFor="sdu">Duração (min)</label>
        <input id="sdu" value={dur} onChange={(e) => setDur(e.target.value)} inputMode="numeric" style={{ width: 110 }} />
      </div>
      <button className="btn btn-gold" disabled={busy}>{busy ? 'A abrir…' : 'Abrir franja'}</button>
      {error ? <p className="err" style={{ width: '100%' }}>{error}</p> : null}
    </form>
  );
}

/* ------------------------------- pagamento manual / stripe button reusado do fan ------------------------------- */
export function ReservaPendButton({ bookingId }: { bookingId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        className="btn btn-gold btn-sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await fetch('/api/conta', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'pagar', bookingId }),
            });
            const d = (await r.json()) as { url?: string; error?: string };
            if (r.ok && d.url) {
              window.location.href = d.url;
              return;
            }
            flash(d.error ?? 'Pagamento online indisponível — usa a transferência.', !!d.error);
          } finally {
            setBusy(false);
          }
        }}
      >
        Pagar
      </button>
      <button
        className="btn btn-ghost btn-sm"
        onClick={async () => {
          const r = await fetch('/api/conta', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'pagar', bookingId, payMethod: 'manual' }),
          });
          const d = (await r.json()) as { error?: string };
          if (r.ok) {
            flash('Pedido de recebimento enviado à equipa.');
            router.refresh();
          } else flash(d.error ?? 'Falhou.', true);
        }}
      >
        Transferência
      </button>
    </>
  );
}

export function Box({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="card" style={{ padding: 16, marginBottom: 14 }}>
      {title ? <div className="box-t"><h3 style={{ fontSize: 16 }}>{title}</h3></div> : null}
      {children}
    </div>
  );
}

/** Fotografia de um serviço (mostrada no cartão do catálogo de serviços). */
export function ServicioFotoButton({ experienceId }: { experienceId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <form
      style={{ display: 'inline-flex' }}
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set('action', 'experiencia-foto');
        fd.set('experienceId', String(experienceId));
        setBusy(true);
        try {
          const r = await fetch('/api/painel', { method: 'POST', body: fd });
          const d = (await r.json()) as { error?: string };
          if (!r.ok) throw new Error(d.error ?? 'Falhou.');
          flash('Fotografia do serviço guardada.');
          router.refresh();
        } catch (er) {
          flash(er instanceof Error ? er.message : 'Falhou.', true);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
        {busy ? 'A guardar…' : 'Foto do serviço'}
        <input name="file" type="file" accept="image/*" hidden onChange={(e) => e.currentTarget.form?.requestSubmit()} />
      </label>
    </form>
  );
}
