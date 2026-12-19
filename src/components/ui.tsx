import Link from 'next/link';
import { IconStar, IconMusic, IconPlay } from '@/components/icons';
import React from 'react';
import { BOOKING_STATUS_LABELS, KIND_LABELS } from '@/lib/format';

export function fileUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^(https?:)?\/\//i.test(path)) return path;
  return `/api/files/${path}`;
}

/** Monograma neutro com iniciais — usado onde ainda não há fotografia. */
import type { CSSProperties } from 'react';
export function Monogram({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) {
  const initials = name
    .split(/\s+/)
    .filter((w) => /[\p{L}]/u.test(w) && !/^(de|da|do|dos|das|e)$/i.test(w))
    .slice(0, 2)
    .map((w) => [...w][0])
    .join('')
    .toUpperCase();
  return <span className={`monogram ${className ?? ''}`} style={style} aria-hidden="true">{initials || '♪'}</span>;
}

export function Badge({ status }: { status: string }) {
  const label = BOOKING_STATUS_LABELS[status] ?? status;
  const cls: Record<string, string> = {
    pending_payment: 'badge-warn',
    pending: 'badge-warn',
    paid: 'badge-gold',
    confirmed: 'badge-ok',
    declined: 'badge-bad',
    completed: 'badge-navy',
    cancelled: 'badge-mute',
    refunded: 'badge-mute',
    approved: 'badge-ok',
    active: 'badge-ok',
    suspended: 'badge-bad',
    hidden: 'badge-mute',
    published: 'badge-ok',
    open: 'badge-warn',
    resolved: 'badge-mute',
  };
  return <span className={`badge ${cls[status] ?? 'badge-mute'}`}>{label}</span>;
}

export function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  const full = Math.round(rating);
  return (
    <span className="stars" aria-label={`${rating} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <IconStar key={i} size={size} className={i <= full ? 'star-fill' : undefined} style={i <= full ? undefined : { opacity: 0.25 }} />
      ))}
    </span>
  );
}

export function EmptyState({
  title,
  text,
  href,
  cta,
  icon = 'start',
}: {
  title: string;
  text: string;
  href?: string;
  cta?: string;
  icon?: string;
}) {
  const glyph = icon === 'music' ? <IconMusic size={28} /> : icon === 'play' ? <IconPlay size={26} /> : '♪';
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true">{glyph}</div>
      <strong>{title}</strong>
      <p className="muted small" style={{ margin: '4px 0 0' }}>{text}</p>
      {href && cta ? (
        <Link className="btn btn-gold btn-sm" href={href}>{cta}</Link>
      ) : null}
    </div>
  );
}

export function kindLabel(kind: string): string {
  return KIND_LABELS[kind] ?? kind;
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <h1 style={{ fontSize: 'clamp(24px,4vw,34px)' }}>{title}</h1>
      {sub ? <p className="muted" style={{ margin: '6px 0 0', maxWidth: '62ch' }}>{sub}</p> : null}
    </div>
  );
}
