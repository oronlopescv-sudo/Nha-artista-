import { redirect } from 'next/navigation';

/**
 * A música não é produto da plataforma — vive dentro do perfil do artista,
 * quando o administrador ligou o reprodutor desse perfil.
 * Esta página de listagem já não faz sentido: manda para o catálogo.
 */
export default function MusicasPage() {
  redirect('/artistas');
}
