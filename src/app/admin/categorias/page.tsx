import { q } from '@/lib/db';
import PanelShell from '@/components/panel-shell';
import { CategoriaForm } from '@/components/admin-tools';
import { ActionButton } from '@/components/action-button';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Categorias' };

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

export default async function AdminCategorias() {
  const rows = await q<{ id: number; name: string; slug: string; artistas: string }>(
    `SELECT c.id, c.name, c.slug, (SELECT count(*)::text FROM artists a WHERE a.category_id = c.id) AS artistas
     FROM categories c ORDER BY c.name`,
  );

  return (
    <PanelShell nav={NAV} title="Categorias">
      <CategoriaForm />
      <div className="table-scroll" style={{ marginTop: 16 }}>
        <table className="nha">
          <thead><tr><th>Categoria</th><th>ID</th><th>Artistas</th><th>Ações</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong><br /><span className="muted small">{c.slug}</span></td>
                <td className="num">{c.id}</td>
                <td className="num">{c.artistas}</td>
                <td>
                  <ActionButton endpoint="/api/admin" body={{ action: 'categoria-apagar', categoryId: c.id }} label="Apagar" className="btn btn-sm btn-bad" confirmText={`Apagar a categoria «${c.name}»? Os artistas ficam sem categoria.`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PanelShell>
  );
}
