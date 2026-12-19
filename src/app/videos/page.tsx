import { redirect } from 'next/navigation';

/**
 * Os vídeos vivem no perfil de cada artista (apresentação + galeria).
 * A listagem global passou — leva o visitante ao catálogo de artistas.
 */
export default function VideosPage() {
  redirect('/artistas');
}
