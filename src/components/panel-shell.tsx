import Link from 'next/link';
import type { ReactNode } from 'react';

export type NavKey = { href: string; label: string; badge?: number };

export default function PanelShell({
  nav,
  title,
  children,
  headExtra,
}: {
  nav: NavKey[];
  title: string;
  children: ReactNode;
  headExtra?: ReactNode;
}) {
  return (
    <div className="wrap section" style={{ minHeight: '60vh' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        <h1 style={{ fontSize: 'clamp(22px,3.6vw,30px)' }}>{title}</h1>
        {headExtra}
      </div>
      <div className="dash">
        <nav className="dash-nav" aria-label="Navegação do painel">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={'page'}>
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.label}</span>
              {typeof n.badge === 'number' && n.badge > 0 ? <span className="cnt">{n.badge}</span> : null}
            </Link>
          ))}
        </nav>
        <div style={{ minWidth: 0 }}>{children}</div>
      </div>
    </div>
  );
}
