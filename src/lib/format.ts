
/** Preços: sempre cêntimos por dentro, EUR por fora. */
export function eur(cents: number): string {
  return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(
    cents / 100,
  );
}

/** Cêntimos válidos a partir de texto tipo "25,50" ou "25.50". */
export function parsePrice(raw: unknown): number | null {
  const s = String(raw ?? '').replace(/\s|€/g, '').replace(/,/g, '.');
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  const cents = Math.round(n * 100);
  return cents < 100_000_00 ? cents : null;
}

function asDate(d: Date | string, midDay = false): Date {
  if (typeof d === 'string') {
    // datas "só dia" (YYYY-MM-DD) não devem deslizar com fuso: fixa ao meio-dia
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      return new Date(d + (midDay ? 'T12:00:00Z' : 'T00:00:00Z'));
    }
    return new Date(d);
  }
  return d;
}

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return '';
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Atlantic/Cape_Verde',
  }).format(asDate(d, true));
}

export function fmtDateTime(d: Date | string | null | undefined): string {
  if (!d) return '';
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Atlantic/Cape_Verde',
  }).format(asDate(d));
}

export function slugify(s: string): string {
  const base = s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  return base || crypto.randomUUID().slice(0, 8);
}

export function bookingRef(): string {
  // 8 hex dígitos — suficiente para referências de encomenda, sem depender de node:crypto
  return 'NA-' + Math.floor(Math.pow(2, 32) + Math.random() * Math.pow(2, 32)).toString(16).toUpperCase().slice(1, 9);
}

export const KIND_LABELS: Record<string, string> = {
  video_call: 'Videochamada privada',
  call: 'Chamada telefónica',
  custom_video: 'Vídeo personalizado',
  video_message: 'Mensagem gravada em vídeo',
  greeting: 'Mensagem de felicitação',
  meeting: 'Encontro presencial',
  dinner: 'Jantar exclusivo',
  party: 'Participação em festa',
  show: 'Atuação em evento privado',
  other: 'Outro serviço',
};

/** Serviços de chamada/gravação: sem franja no calendário — a hora combina-se
 * após o pagamento (as chamadas realizam-se fora do site; quem coordina é a equipa). */
export const SEM_DATA_KINDS: string[] = ['video_call', 'call', 'custom_video', 'video_message', 'greeting'];

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  pending_payment: 'Aguarda pagamento',
  paid: 'Paga — por confirmar',
  confirmed: 'Confirmada',
  declined: 'Recusada',
  completed: 'Concluída',
  cancelled: 'Cancelada',
  refunded: 'Reembolsada',
};

export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.endsWith('youtu.be')) return u.pathname.slice(1).split('/')[0] || null;
    if (u.hostname.endsWith('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const i = parts.indexOf('embed');
      return i >= 0 ? (parts[i + 1] ?? null) : null;
    }
  } catch {
    /* url inválida */
  }
  return null;
}
