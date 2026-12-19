import Link from 'next/link';
import { Logo } from '@/components/header';
import { IconYouTube, IconInstagram, IconFacebook, IconTikTok, IconXSign, IconShield, IconHeadphone, IconGem, IconUsers } from '@/components/icons';
import { getSetting } from '@/lib/settings';

export const TRUST_ITEMS = [
  { ic: <IconShield size={18} />, label: 'Pagamento Seguro' },
  { ic: <IconHeadphone size={18} />, label: 'Suporte 24/7' },
  { ic: <IconGem size={18} />, label: 'Experiências Exclusivas' },
  { ic: <IconUsers size={18} />, label: 'Comunidade de Artistas' },
] as const;

export const SOCIALS = [
  { name: 'YouTube', ic: <IconYouTube size={17} /> },
  { name: 'Instagram', ic: <IconInstagram size={17} /> },
  { name: 'Facebook', ic: <IconFacebook size={17} /> },
  { name: 'TikTok', ic: <IconTikTok size={17} /> },
  { name: 'X', ic: <IconXSign size={14} /> },
] as const;

export default async function Footer() {
  let contactEmail = '';
  try {
    contactEmail = await getSetting('contact_email');
  } catch {
    /* base indisponível — rodapé continua */
  }
  const social = process.env.SOCIAL_LINKS ? JSON.parse(process.env.SOCIAL_LINKS) as Record<string, string> : null;

  return (
    <>
      <footer className="site-footer">
        <div className="wrap">
          <div className="cols">
            <div>
              <div style={{ color: '#fff' }}>
                <Logo />
              </div>
              <p className="small" style={{ marginTop: 12, maxWidth: '30ch' }}>
                Liga talentos com fãs: música, vídeos e experiências exclusivas com os teus artistas.
              </p>
              <div className="socials" aria-label="Redes sociais">
                {SOCIALS.map((s) => (
                  <a
                    key={s.name}
                    href={social?.[s.name.toLowerCase()] ?? '#'}
                    aria-label={s.name}
                    title={`${s.name} — em breve`}
                  >
                    {s.ic}
                  </a>
                ))}
              </div>
            </div>
            <div>
              <h4>Descobrir</h4>
              <Link href="/artistas">Artistas</Link>
              <Link href="/experiencias">Experiências</Link>
              <Link href="/musicas">Músicas</Link>
              <Link href="/videos">Vídeos</Link>
            </div>
            <div>
              <h4>Plataforma</h4>
              <Link href="/sobre">Sobre</Link>
              <Link href="/ajuda">Ajuda</Link>
              <Link href="/registar/artista">Seres artista</Link>
              <Link href="/conta">A minha conta</Link>
            </div>
            <div>
              <h4>Contactos</h4>
              {contactEmail ? (
                <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
              ) : (
                <p className="small" style={{ margin: 0 }}>Em breve — a definir pelo administrador.</p>
              )}
              <h4 style={{ marginTop: 14 }}>Legal</h4>
              <Link href="/termos">Termos</Link>
              <Link href="/privacidade">Privacidade</Link>
            </div>
          </div>
          <div className="legal">
            <span>© {new Date().getFullYear()} Nhá Artista</span>
            <span>Todos os direitos reservados</span>
          </div>
        </div>
      </footer>
    </>
  );
}
