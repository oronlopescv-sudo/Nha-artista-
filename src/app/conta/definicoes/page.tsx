import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { DefinicoesFanForm } from '@/components/fan-tools';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Definições de conta' };

export default async function ContaDefinicoes() {
  const user = await getSessionUser();
  if (!user) return null;

  return (
    <PanelShell
      title="Definições da conta"
      nav={[
        { href: '/conta', label: 'Visão geral' },
        { href: '/conta/reservas', label: 'Encomendas' },
        { href: '/conta/favoritos', label: 'Favoritos' },
        { href: '/conta/notificacoes', label: 'Notificações' },
        { href: '/conta/definicoes', label: 'Definições' },
      ]}
    >
      <DefinicoesFanForm name={user.name} />
      <p className="muted small" style={{ marginTop: 12 }}>
        O email ({user.email}) é o teu identificador na plataforma e não se altera aqui. Para mudar de
        email, fala com a equipa pelo rodapé de contactos.
      </p>
    </PanelShell>
  );
}
