import { one, q, tx } from '@/lib/db';
import { apiRole, readJson, json, errJson } from '@/lib/api';
import { hashPassword } from '@/lib/auth';
import { parsePrice, slugify } from '@/lib/format';
import { notify, logActivity } from '@/lib/notif';
import { setSetting } from '@/lib/settings';
import { saveUpload, deleteUpload } from '@/lib/files';
import crypto from 'node:crypto';

const EMAIL_TEST = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  const auth = await apiRole('admin');
  if (!auth.ok) return auth.res;
  const admin = auth.user;

  /* uploads do administrador (música autorizada) tocam o disco */
  const contentType = req.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    const fd = await req.formData();
    const action = String(fd.get('action') ?? '');
    if (action === 'musica-add') {
      const artistId = Number(fd.get('artistId') ?? 0);
      const title = String(fd.get('title') ?? '').trim().slice(0, 180);
      const file = fd.get('file');
      const artist = await one<{ artistic_name: string }>(`SELECT artistic_name FROM artists WHERE id = $1`, [artistId]);
      if (!artist) return errJson('Artista não encontrado.', 404);
      if (title.length < 2) return errJson('Diz o título da música.');
      if (!(file instanceof File) || file.size === 0) return errJson('Escolhe o ficheiro de áudio.');
      const saved = await saveUpload(file);
      if (!saved.ok) return errJson(saved.error);
      await q(
        `INSERT INTO works (artist_id, kind, source, title, storage_path, status) VALUES ($1, 'music', 'upload', $2, $3, 'published')`,
        [artistId, title, saved.storagePath],
      );
      await logActivity(admin.id, 'admin', 'musica-adicionada', `${title} — ${artist.artistic_name}`);
      return json({ ok: true });
    }
    return errJson('Ação desconhecida.', 404);
  }

  const body = await readJson<{
    action: string;
    artisticName?: string;
    country?: string;
    newRole?: string;
    artistId?: number;
    userId?: number;
    featured?: boolean;
    name?: string;
    email?: string;
    password?: string;
    categoryId?: number;
    experienceId?: number;
    bookingId?: number;
    status?: string;
    paymentId?: number;
    payoutId?: number;
    reference?: string;
    reviewId?: number;
    reportId?: number;
    resolution?: string;
    obraId?: number;
    /** definições */
    commission_rate?: string;
    contact_email?: string;
    hero_tagline?: string;
    site_announcement?: string;
    page_sobre?: string;
    page_ajuda?: string;
    page_termos?: string;
    page_privacidade?: string;
  }>(req);
  const id = (k: 'artistId' | 'userId' | 'categoryId' | 'experienceId' | 'bookingId' | 'paymentId' | 'payoutId' | 'reviewId' | 'reportId', min = 1) => {
    const n = Number(body[k] ?? 0);
    if (!Number.isInteger(n) || n < min) throw new Error(`id ausente (${k})`);
    return n;
  };
  try {
    switch (body.action) {
      case 'artistas-criar': {
        const name = String(body.name ?? '').trim();
        const email = String(body.email ?? '').trim().toLowerCase();
        const password = String(body.password ?? '');
        const artisticName = String(body.artisticName ?? '').trim();
        if (!EMAIL_TEST.test(email) || password.length < 8 || artisticName.length < 2 || name.length < 2) {
          return errJson('Preenche nome, email, passe (8+) e nome artístico.');
        }
        const dup = await one(`SELECT id FROM users WHERE lower(btrim(email)) = $1`, [email]);
        if (dup) return errJson('Já existe conta com este email.', 409);
        const hash = await hashPassword(password);
        const u = await one<{ id: number }>(
          `INSERT INTO users (email, password_hash, name, role) VALUES ($1,$2,$3,'artist') RETURNING id`,
          [email, hash, name],
        );
        if (!u) return errJson('Falhou ao criar.', 500);
        let slug = slugify(artisticName);
        if (await one(`SELECT id FROM artists WHERE slug = $1`, [slug])) slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
        await q(
          `INSERT INTO artists (user_id, artistic_name, slug, country, status) VALUES ($1, $2, $3, $4, 'approved')`,
          [u.id, artisticName, slug, String(body.country ?? '').trim()],
        );
        await logActivity(admin.id, 'admin', 'artista-criado', `${artisticName} (${email})`);
        return json({ ok: true });
      }

      case 'artista-acao': {
        const artistId = id('artistId');
        const a = await one<{ id: number; user_id: number; status: string; artistic_name: string }>(
          `SELECT id, user_id, status, artistic_name FROM artists WHERE id = $1`,
          [artistId],
        );
        if (!a) return errJson('Artista não encontrado.', 404);
        switch (body.status) {
          case 'aprovar':
            await q(`UPDATE artists SET status = 'approved', rejection_note = NULL WHERE id = $1`, [artistId]);
            await notify({
              userId: a.user_id,
              kind: 'artista-aprovado',
              title: 'Perfil de artista aprovado!',
              body: 'Já podes publicar vídeos e criar serviços. Bem-vindo ao palco!',
              link: '/painel',
            });
            break;
          case 'suspender':
            await q(`UPDATE artists SET status = 'suspended' WHERE id = $1`, [artistId]);
            break;
          case 'repor':
            await q(`UPDATE artists SET status = 'pending' WHERE id = $1`, [artistId]);
            break;
          case 'destacar':
          case 'nao-destacar':
            await q(`UPDATE artists SET featured = $1 WHERE id = $2`, [body.status === 'destacar', artistId]);
            break;
          case 'musica-ligar':
          case 'musica-desligar': {
            const ligar = body.status === 'musica-ligar';
            await q(`UPDATE artists SET music_enabled = $1 WHERE id = $2`, [ligar, artistId]);
            if (ligar) {
              await notify({
                userId: a.user_id,
                kind: 'musica-ligada',
                title: 'Reprodutor de música ligado',
                body: 'As tuas músicas autorizadas tocam no teu perfil. A equipa gere a lista.',
                link: '/painel',
              });
            }
            break;
          }
          case 'eliminar': {
            await tx(async (c) => {
              const works = await c.query(`SELECT storage_path, photo_path, cover_path FROM works w JOIN artists a ON w.artist_id = a.id WHERE artist_id = $1`, [artistId]);
              void works;
              const meta = await c.query(`SELECT photo_path, cover_path FROM artists WHERE id = $1`, [artistId]);
              for (const m of meta.rows as { photo_path: string | null; cover_path: string | null }[]) {
                await deleteUpload(m.photo_path);
                await deleteUpload(m.cover_path);
              }
              const gal = await c.query(`SELECT image_path FROM gallery WHERE artist_id = $1`, [artistId]);
              for (const r of gal.rows as { image_path: string }[]) await deleteUpload(r.image_path);
              const w2 = await c.query(`SELECT storage_path FROM works WHERE artist_id = $1 AND storage_path IS NOT NULL`, [artistId]);
              for (const r of w2.rows as { storage_path: string }[]) await deleteUpload(r.storage_path);
            });
            await q(`DELETE FROM users WHERE id = $1`, [a.user_id]);
            break;
          }
          default:
            return errJson('Ação de artista desconhecida.', 404);
        }
        await logActivity(admin.id, 'admin', `artista-${body.status}`, a.artistic_name);
        return json({ ok: true });
      }

      case 'utilizador-acao': {
        const userId = id('userId');
        const u0 = await one<{ id: number; role: string }>(`SELECT id, role FROM users WHERE id = $1`, [userId]);
        if (!u0) return errJson('Utilizador não encontrado.', 404);
        if (u0.role === 'admin') return errJson('Contas de administração são geridas fora do painel.', 403);
        if (body.status === 'suspender') await q(`UPDATE users SET status = 'suspended' WHERE id = $1`, [userId]);
        if (body.status === 'ativar') await q(`UPDATE users SET status = 'active' WHERE id = $1`, [userId]);
        if (body.status === 'eliminar') {
          await tx(async (c) => {
            const arts = await c.query(`SELECT id, photo_path, cover_path FROM artists WHERE user_id = $1`, [userId]);
            for (const a of arts.rows as { id: number }[]) {
              const w = await c.query(`SELECT storage_path FROM works WHERE artist_id = $1 AND storage_path IS NOT NULL`, [a.id]);
              for (const r of w.rows as { storage_path: string }[]) await deleteUpload(r.storage_path);
            }
            await c.query(`DELETE FROM users WHERE id = $1`, [userId]);
          });
        }
        await logActivity(admin.id, 'admin', `utilizador-${body.status}`, `id=${userId}`);
        return json({ ok: true });
      }

      case 'categoria-criar': {
        const name = String(body.name ?? '').trim().slice(0, 60);
        if (name.length < 2) return errJson('Nome da categoria curto demais.');
        const slug = slugify(name);
        const dup = await one(`SELECT id FROM categories WHERE slug = $1`, [slug]);
        if (dup) return errJson('Essa categoria já existe.', 409);
        await q(`INSERT INTO categories (name, slug) VALUES ($1, $2)`, [name, slug]);
        return json({ ok: true });
      }

      case 'categoria-apagar': {
        await q(`DELETE FROM categories WHERE id = $1`, [id('categoryId')]);
        return json({ ok: true });
      }

      case 'experiencia-acao': {
        const eid = id('experienceId');
        const e = await one<{ id: number; artist_id: number }>(`SELECT id, artist_id FROM experiences WHERE id = $1`, [eid]);
        if (!e) return errJson('Experiência não encontrada.', 404);
        if (body.status === 'pausar') await q(`UPDATE experiences SET status = 'paused' WHERE id = $1`, [eid]);
        else if (body.status === 'ativar') await q(`UPDATE experiences SET status = 'active' WHERE id = $1`, [eid]);
        else if (body.status === 'eliminar') {
          const used = await one(`SELECT id FROM bookings WHERE experience_id = $1`, [eid]);
          if (used) return errJson('Já tem encomendas — não pode ser apagada.', 409);
          await q(`DELETE FROM experiences WHERE id = $1`, [eid]);
        }
        await logActivity(admin.id, 'admin', `experiencia-${body.status}`, `id=${eid}`);
        return json({ ok: true });
      }

      case 'reserva-acao': {
        const bid = id('bookingId');
        const bk = await one<{ id: number; reference: string; status: string; price_cents: number; artist_id: number; scheduled_at: string | null }>(
          `SELECT id, reference, status, price_cents, artist_id, scheduled_at FROM bookings WHERE id = $1`,
          [bid],
        );
        if (!bk) return errJson('Encomenda não encontrada.', 404);
        if (body.status === 'cancelar') {
          if (!['pending_payment', 'paid', 'confirmed'].includes(bk.status)) return errJson('Estado não permite cancelar.', 409);
          await tx(async (c) => {
            if (bk.status !== 'pending_payment') {
              await c.query(`UPDATE payments SET status = 'refunded' WHERE booking_id = $1 AND status = 'paid'`, [bk.id]);
              await c.query(
                `INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note)
                 SELECT b.id, b.artist_id, 'refund', b.price_cents, 'Reembolso — ação do admin' FROM bookings b WHERE b.id = $1`,
                [bk.id],
              );
            }
            await c.query(`UPDATE bookings SET status = $2, updated_at = now() WHERE id = $1`, [bk.id, bk.status === 'pending_payment' ? 'cancelled' : 'refunded']);
            await c.query(`DELETE FROM payouts WHERE booking_id = $1 AND status = 'pending'`, [bk.id]);
            await c.query(
              `UPDATE availability SET booked_by = NULL WHERE artist_id = $2 AND booked_by IS NOT NULL AND starts_at = (SELECT scheduled_at FROM bookings WHERE id = $1)`,
              [bk.id, bk.artist_id],
            );
          });
        }
        if (body.status === 'concluir') {
          if (bk.status !== 'confirmed') return errJson('Só encomendas confirmadas podem ser concluídas.', 409);
          await q(`UPDATE bookings SET status = 'completed', updated_at = now() WHERE id = $1`, [bk.id]);
        }
        if (body.status === 'confirmar') {
          if (bk.status !== 'paid') return errJson('Só encomendas pagas são confirmáveis.', 409);
          await q(`UPDATE bookings SET status = 'confirmed', updated_at = now() WHERE id = $1`, [bk.id]);
        }
        await logActivity(admin.id, 'admin', `reserva-${body.status}`, `booking=${bk.reference}`);
        return json({ ok: true });
      }

      case 'manual-marcar-pago': {
        const pid = id('paymentId');
        const p = await one<{ id: number; booking_id: number; status: string; amount_cents: number }>(
          `SELECT id, booking_id, status, amount_cents FROM payments WHERE id = $1 AND method = 'manual'`,
          [pid],
        );
        if (!p) return errJson('Pagamento não encontrado.', 404);
        if (p.status === 'paid') return errJson('Já estava marcado como pago.', 409);
        const bk = await one<{ reference: string; artist_id: number; artist_user: number; fan_user: number; fan_email: string | null; payout_cents: number; commission_cents: number; title: string }>(
          `SELECT b.reference, b.artist_id, b.payout_cents, b.commission_cents, a.user_id AS artist_user, b.fan_id AS fan_user, f.email AS fan_email, e.title
           FROM bookings b JOIN artists a ON a.id = b.artist_id JOIN users f ON f.id = b.fan_id JOIN experiences e ON e.id = b.experience_id
           WHERE b.id = $1`,
          [p.booking_id],
        );
        if (!bk) return errJson('Encomenda do pagamento não encontrada.', 404);
        await tx(async (c) => {
          await c.query(`UPDATE payments SET status = 'paid', paid_at = now() WHERE id = $1 AND status = 'pending'`, [pid]);
          const r = await c.query(`UPDATE bookings SET status = 'paid', updated_at = now() WHERE id = $1 AND status = 'pending_payment' RETURNING id`, [p.booking_id]);
          if ((r.rowCount ?? 0) > 0) {
            await c.query(`INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note) VALUES ($1, $2, 'charge', $3, 'Recebido por transferência')`, [p.booking_id, bk.artist_id, p.amount_cents]);
            await c.query(`INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note) VALUES ($1, $2, 'commission', $3, 'Comissão da plataforma')`, [p.booking_id, bk.artist_id, bk.commission_cents]);
            const po = await c.query(`INSERT INTO payouts (artist_id, booking_id, amount_cents) VALUES ($1, $2, $3) RETURNING id`, [bk.artist_id, p.booking_id, bk.payout_cents]);
            await c.query(`INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note) VALUES ($1, $2, 'payout', $3, $4)`, [p.booking_id, bk.artist_id, bk.payout_cents, `Payout #${po.rows[0].id} pendente`]);
            await c.query(`UPDATE artists SET popularity = popularity + 1 WHERE id = $1`, [bk.artist_id]);
          }
        });
        await notify({
          userId: bk.artist_user,
          kind: 'pagamento',
          title: `Encomenda paga — ${bk.title}`,
          body: `A encomenda ${bk.reference} ficou paga. Confirma no painel.`,
          link: '/painel/reservas',
        });
        if (bk.fan_user && bk.fan_email) {
          await notify({
            userId: bk.fan_user,
            toEmail: bk.fan_email,
            kind: 'pagamento',
            title: `Pagamento confirmado — ${bk.title}`,
            body: `O teu pagamento da encomenda ${bk.reference} foi confirmado.`,
            link: '/conta/reservas',
          });
        }
        await logActivity(admin.id, 'admin', 'pagamento-manual-confirmado', `booking=${bk.reference}`);
        return json({ ok: true });
      }

      case 'payout-marcar-pago': {
        const pid = id('payoutId');
        const reference = String(body.reference ?? '').trim().slice(0, 120);
        if (reference.length < 3) return errJson('Guarda a referência da transferência (nº do comprovativo, IBAN…).');
        const po = await one<{ id: number; artist_id: number; booking_id: number; amount_cents: number; status: string }>(
          `SELECT id, artist_id, booking_id, amount_cents, status FROM payouts WHERE id = $1 AND status = 'pending'`,
          [pid],
        );
        if (!po) return errJson('Transferência não encontrada ou já paga.', 404);
        await tx(async (c) => {
          await c.query(`UPDATE payouts SET status = 'paid', paid_at = now(), reference = $1 WHERE id = $2`, [reference, pid]);
          await c.query(`UPDATE transactions SET note = note || ' / pago: ' || $1 WHERE booking_id = $2 AND kind = 'payout' AND note LIKE 'Payout #%'`, [reference, po.booking_id]);
        });
        await logActivity(admin.id, 'admin', 'payout-pago', `payout=#${pid} ref=${reference}`);
        return json({ ok: true });
      }

      case 'avaliacao-acao': {
        const rid = id('reviewId');
        const r = await one<{ id: number; status: string; artist_user: number }>(
          `SELECT r.id, r.status, a.user_id AS artist_user FROM reviews r JOIN artists a ON a.id = r.artist_id WHERE r.id = $1`,
          [rid],
        );
        if (!r) return errJson('Avaliação não encontrada.', 404);
        await q(`UPDATE reviews SET status = $1 WHERE id = $2`, [body.status === 'esconder' ? 'hidden' : 'published', rid]);
        await logActivity(admin.id, 'admin', `avaliacao-${body.status}`, `id=${rid}`);
        return json({ ok: true });
      }

      case 'denuncia-resolver': {
        const rid = id('reportId');
        const resolution = String(body.resolution ?? '').trim().slice(0, 500) || 'Resolvida';
        await q(`UPDATE reports SET status = 'resolved', resolution = $1, resolved_at = now() WHERE id = $2`, [resolution, rid]);
        await logActivity(admin.id, 'admin', 'denuncia-resolvida', `id=${rid}`);
        return json({ ok: true });
      }

      case 'musica-del': {
        const obraId = Number(body.obraId ?? 0);
        const w = await one<{ storage_path: string | null }>(`SELECT storage_path FROM works WHERE id = $1 AND kind = 'music'`, [obraId]);
        if (!w) return errJson('Música não encontrada.', 404);
        await q(`DELETE FROM works WHERE id = $1`, [obraId]);
        await deleteUpload(w.storage_path);
        await logActivity(admin.id, 'admin', 'musica-removida', `id=${obraId}`);
        return json({ ok: true });
      }

      case 'definicoes': {
        if (body.commission_rate !== undefined) {
          const rate = Number(body.commission_rate);
          if (!Number.isFinite(rate) || rate < 0 || rate > 90) return errJson('Comissão entre 0 e 90 (%).');
          await setSetting('commission_rate', String(Math.round(rate)));
        }
        for (const k of ['contact_email', 'hero_tagline', 'site_announcement'] as const) {
          if (body[k] !== undefined) await setSetting(k, String(body[k]).slice(0, 500));
        }
        for (const [k, v] of Object.entries({
          page_sobre: body.page_sobre,
          page_ajuda: body.page_ajuda,
          page_termos: body.page_termos,
          page_privacidade: body.page_privacidade,
        })) {
          if (v !== undefined) await setSetting(k, String(v).slice(0, 20000));
        }
        await logActivity(admin.id, 'admin', 'definicoes', 'guardadas');
        return json({ ok: true });
      }

      default:
        return errJson('Ação desconhecida.', 404);
    }
  } catch (e) {
    return errJson(e instanceof Error && e.message.startsWith('id ausente') ? e.message : 'Falhou a operação. Tenta outra vez.', 400);
  }
}

