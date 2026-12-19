import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { DefinicoesForm } from '@/components/admin-tools';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Definições' };

const NAV = [
  { href: '/admin', label: 'Visão geral' },
  { href: '/admin/artistas', label: 'Artistas' },
  { href: '/admin/utilizadores', label: 'Utilizadores' },
  { href: '/admin/categorias', label: 'Categorias' },
  { href: '/admin/experiencias', label: 'Serviços' },
  { href: '/admin/musicas', label: 'Músicas' },
  { href: '/admin/reservas', label: 'Encomendas' },
  { href: '/admin/pagamentos', label: 'Pagamentos' },
  { href: '/admin/avaliacoes', label: 'Avaliações' },
  { href: '/admin/denuncias', label: 'Denúncias' },
  { href: '/admin/definicoes', label: 'Definições' },
];

export default async function AdminDefinicoes() {
  const settings = await q<{ key: string; value: string }>(`SELECT key, value FROM settings`);
  const s = Object.fromEntries(settings.map((r) => [r.key, r.value]));

  return (
    <PanelShell nav={NAV} title="Definições">
      <DefinicoesForm
        commissionRate={Number(s.commission_rate ?? 20)}
        contactEmail={s.contact_email ?? ''}
        heroTagline={s.hero_tagline ?? ''}
        announcement=""
        pages={{
          sobre: s.page_sobre ?? '',
          ajuda: s.page_ajuda ?? '',
          termos: s.page_termos ?? '',
          privacidade: s.page_privacidade ?? '',
        }}
      />
    </PanelShell>
  );
}
