'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { IconMic, IconMenu, IconClose, IconSearch, IconBell, IconUser, IconChevD, IconLogout } from '@/components/icons';
import type { SessionUser } from '@/lib/auth';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="logo" aria-label="Nhá Artista — página inicial">
      <IconMic size={compact ? 26 : 30} className="logo-ic" style={{ color: 'var(--gold-strong)' }} />
      <span className="logo-txt">
        NHÁ ARTISTA
        <small>TALENTOS COM FÃS</small>
      </span>
    </Link>
  );
}

const NAV = [
  { href: '/', label: 'Início' },
  { href: '/artistas', label: 'Artistas' },
  { href: '/experiencias', label: 'Experiências' },
  { href: '/musicas', label: 'Músicas' },
  { href: '/videos', label: 'Vídeos' },
  { href: '/sobre', label: 'Sobre' },
  { href: '/ajuda', label: 'Ajuda' },
];

export default function Header({ user, unread }: { user: SessionUser | null; unread: number }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const accRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (accRef.current && !accRef.current.contains(e.target as Node)) setAccountOpen(false);
    }
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, []);

  useEffect(() => setMenuOpen(false), [router]);

  function dashLink() {
    if (!user) return null;
    if (user.role === 'admin') return '/admin';
    if (user.role === 'artist') return '/painel';
    return '/conta';
  }

  return (
    <>
      <header className="site-header">
        <div className="wrap row">
          <Logo />
          <button className="icon-btn burger" onClick={() => setMenuOpen(true)} aria-label="Abrir menu" aria-expanded={menuOpen}>
            <IconMenu />
          </button>
          <nav className="site-nav" aria-label="Navegação principal">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href}>{n.label}</Link>
            ))}
          </nav>
          <div className="header-actions">
            <button className="icon-btn" aria-label="Pesquisar" onClick={() => setSearchOpen((v) => !v)} aria-expanded={searchOpen}>
              <IconSearch />
            </button>
            {user ? (
              <>
                <Link href={user.role === 'fan' ? '/conta/notificacoes' : user.role === 'artist' ? '/painel/notificacoes' : '/admin'} className="icon-btn" aria-label={`Notificações${unread > 0 ? `, ${unread} por ler` : ''}`}>
                  <IconBell />
                  {unread > 0 ? <span className="dot">{unread > 99 ? '99+' : unread}</span> : null}
                </Link>
                <div className="account-menu" ref={accRef}>
                  <button className="icon-btn" aria-label="Minha conta" aria-expanded={accountOpen} onClick={() => setAccountOpen((v) => !v)}>
                    <IconUser />
                  </button>
                  {accountOpen ? (
                    <div className="account-pop">
                      <div className="small" style={{ padding: '6px 12px', fontWeight: 700 }}>{user.name}</div>
                      <div className="muted small" style={{ padding: '0 12px 8px' }}>{dashLink() === '/admin' ? 'Administração' : dashLink() === '/painel' ? 'Painel de artista' : 'Área do fã'}</div>
                      <Link href={dashLink() ?? '/'}>Ir para o meu painel</Link>
                      <Link href={user.role === 'fan' ? '/conta/favoritos' : '/'}>Favoritos</Link>
                      <button
                        className="menu-item"
                        onClick={async () => {
                          await fetch('/api/auth/logout', { method: 'POST' });
                          location.href = '/';
                        }}
                      >
                        <IconLogout size={16} /> Terminar sessão
                      </button>
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <Link className="btn btn-ghost btn-sm" href="/entrar">Entrar</Link>
                <Link className="btn btn-gold btn-sm" href="/registar">Registar</Link>
              </>
            )}
          </div>
        </div>
        {searchOpen ? (
          <div className="wrap" style={{ paddingBottom: 10 }}>
            <form
              className="searchbar"
              action="/artistas"
              method="GET"
              role="search"
              onSubmit={() => setSearchOpen(false)}
            >
              <IconSearch size={18} className="muted" />
              <input name="q" placeholder="Pesquisar artista..." autoFocus />
              <button className="btn btn-gold btn-sm" type="submit">Pesquisar</button>
            </form>
          </div>
        ) : null}
      </header>

      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)}>
        <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Menu">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Logo compact />
            <button className="icon-btn" aria-label="Fechar menu" onClick={() => setMenuOpen(false)}>
              <IconClose />
            </button>
          </div>
          <div className="sep" />
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>{n.label}</Link>
          ))}
          <div className="sep" />
          {user ? (
            <>
              <Link href={dashLink() ?? '/'}><IconUser size={16} /> {dashLink() === '/admin' ? 'Administração' : dashLink() === '/painel' ? 'Painel de artista' : 'A minha conta'}</Link>
              <Link href={user.role === 'fan' ? '/conta/notificacoes' : '/painel/notificacoes'}><IconBell size={16} /> Notificações{unread > 0 ? ` (${unread})` : ''}</Link>
              <button
                className="menu-item"
                style={{ padding: '12px 10px', border: 'none', background: 'none', fontSize: 15, fontWeight: 700, display: 'flex', gap: 8 }}
                onClick={async () => {
                  await fetch('/api/auth/logout', { method: 'POST' });
                  setMenuOpen(false);
                  location.href = '/';
                }}
              >
                <IconLogout size={16} /> Terminar sessão
              </button>
            </>
          ) : (
            <>
              <Link href="/entrar"><IconUser size={16} /> Entrar</Link>
              <Link href="/registar"><IconUser size={16} /> Registar</Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
