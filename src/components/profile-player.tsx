'use client';

import { PlayerProvider, PlayerBar } from '@/components/player';
import type { ReactNode } from 'react';

/**
 * Leitor de música dentro do perfil do artista (só quando o administrador
 * ligou o reprodutor deste artista). O som fica confinado à página do perfil —
 * não há leitor global, e a contratação de serviços continua o produto principal.
 */
export function ProfilePlayer({ children }: { children: ReactNode }) {
  return (
    <PlayerProvider>
      {children}
      <PlayerBar />
    </PlayerProvider>
  );
}
