import { one, q } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import PanelShell from '@/components/panel-shell';
import { painelNav, artistBadges } from '@/lib/painel-nav';
import { PerfilForm, GaleriaForm } from '@/components/painel-tools';
import { ActionButton } from '@/components/action-button';
import { fileUrl } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Perfil do artista' };

export default async function PerfilPage() {
  const user = await getSessionUser();
  if (!user) return null;
  const a = await one<{
    id: number; artistic_name: string; tagline: string; bio: string; country: string; category_id: number | null;
    social_links: Record<string, string>; photo_path: string | null; cover_path: string | null;
  }>(
    `SELECT id, artistic_name, tagline, bio, country, category_id, social_links, photo_path, cover_path
     FROM artists WHERE user_id = $1`,
    [user.id],
  );
  if (!a) return null;
  const cats = await q<{ id: number; name: string }>(`SELECT id, name FROM categories ORDER BY name`);
  const badge = await artistBadges(a.id, user.id);
  const gal = await q<{ id: number; image_path: string; caption: string }>(`SELECT id, image_path, caption FROM gallery WHERE artist_id = $1 ORDER BY created_at DESC`, [a.id]);

  return (
    <PanelShell nav={painelNav(badge)} title="Perfil">
      <PerfilForm
        artist={{
          artistic_name: a.artistic_name, tagline: a.tagline, bio: a.bio, country: a.country,
          category_id: a.category_id, social_links: a.social_links ?? {}, photo_path: a.photo_path, cover_path: a.cover_path,
        }}
        categories={cats}
      />

      <div className="box-t" style={{ marginTop: 18 }}>
        <h3 style={{ fontSize: 18 }}>Galeria</h3>
      </div>
      <GaleriaForm />
      {gal.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10, marginTop: 12 }}>
          {gal.map((g) => (
            <div key={g.id} style={{ position: 'relative' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl(g.image_path)!} alt={g.caption || 'Fotografia'} style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 10 }} />
              <div style={{ position: 'absolute', top: 6, right: 6 }}>
                <ActionButton
                  endpoint="/api/painel"
                  body={{ action: 'galeria-del', imageId: g.id }}
                  label="✕"
                  className="btn btn-sm btn-bad"
                  confirmText="Apagar esta fotografia?"
                />
              </div>
              {g.caption ? <div className="small muted" style={{ marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.caption}</div> : null}
            </div>
          ))}
        </div>
      ) : (
        <p className="muted small" style={{ marginTop: 10 }}>Ainda sem fotografias na galeria.</p>
      )}
    </PanelShell>
  );
}
