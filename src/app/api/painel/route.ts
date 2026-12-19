import { one, q, tx } from '@/lib/db';
import { apiRole, readJson, json, errJson } from '@/lib/api';
import { saveUpload, deleteUpload } from '@/lib/files';
import { parsePrice, youtubeId, SEM_DATA_KINDS } from '@/lib/format';
import { notify, logActivity } from '@/lib/notif';
import { rateLimit, tooMany } from '@/lib/rate-limit';

type Ctx = { artistId: number };
async function artistOf(userId: number): Promise<Ctx | null> {
  const row = await one<{ id: number; status: string }>(`SELECT id, status FROM artists WHERE user_id = $1`, [userId]);
  if (!row || row.status !== 'approved') return null;
  return { artistId: row.id };
}

const KINDS = ['video_call', 'custom_video', 'meeting', 'other'];

export async function POST(req: Request) {
  const auth = await apiRole(['artist', 'admin']);
  if (!auth.ok) return auth.res;
  const user = auth.user;
  const ctx = user.role === 'artist' ? await artistOf(user.id) : null;
  if (!ctx) {
    return errJson('O teu perfil de artista ainda não está aprovado.', 403);
  }
  const { artistId } = ctx;
  const contentType = req.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    // uploads tocam o disco: 20 por hora por artista chega para trabalho normal
    if (!rateLimit(`up:${user.id}`, 20, 3_600_000)) return tooMany(5);
    const fd = await req.formData();
    const action = String(fd.get('action') ?? '');
    void user;

    if (action === 'experiencia-foto') {
      const expId = Number(fd.get('experienceId') ?? 0);
      const file = fd.get('file');
      const own = await one<{ image_path: string | null }>(`SELECT image_path FROM experiences WHERE id = $1 AND artist_id = $2`, [expId, artistId]);
      if (!own) return errJson('Serviço não encontrado.', 404);
      if (!(file instanceof File) || file.size === 0) return errJson('Escolhe a fotografia do serviço.');
      const saved = await saveUpload(file);
      if (!saved.ok) return errJson(saved.error);
      await q(`UPDATE experiences SET image_path = $1 WHERE id = $2`, [saved.storagePath, expId]);
      await deleteUpload(own.image_path);
      return json({ ok: true });
    }

    if (action === 'perfil') {
      const name = String(fd.get('artistic_name') ?? '').trim();
      if (name.length < 2) return errJson('O nome artístico precisa de pelo menos 2 caracteres.');
      const sets: string[] = [];
      const vals: unknown[] = [];
      const push = (col: string, val: unknown, cast = '') => {
        vals.push(val);
        sets.push(`${col} = $${vals.length}${cast}`);
      };
      push('artistic_name', name);
      push('tagline', String(fd.get('tagline') ?? '').trim().slice(0, 140));
      push('bio', String(fd.get('bio') ?? '').trim().slice(0, 4000));
      push('country', String(fd.get('country') ?? '').trim());
      const socialsRaw = String(fd.get('social_links') ?? '{}');
      const socials: Record<string, string> = {};
      try {
        const parsed = JSON.parse(socialsRaw) as Record<string, unknown>;
        for (const k of ['website', 'instagram', 'tiktok', 'youtube', 'facebook', 'x']) {
          const v = String(parsed[k] ?? '').trim().slice(0, 200);
          if (/^https?:\/\//i.test(v)) socials[k] = v;
        }
      } catch {
        /* default {} */
      }
      push('social_links', JSON.stringify(socials), '::jsonb');

      const photo = fd.get('photo');
      if (photo instanceof File && photo.size > 0) {
        const saved = await saveUpload(photo);
        if (!saved.ok) return errJson(`Fotografia de perfil: ${saved.error}`);
        const old = await one<{ photo_path: string | null }>(`SELECT photo_path FROM artists WHERE id = $1`, [artistId]);
        await deleteUpload(old?.photo_path);
        push('photo_path', saved.storagePath);
      }
      const cover = fd.get('cover');
      if (cover instanceof File && cover.size > 0) {
        const saved = await saveUpload(cover);
        if (!saved.ok) return errJson(`Imagem de capa: ${saved.error}`);
        const old = await one<{ cover_path: string | null }>(`SELECT cover_path FROM artists WHERE id = $1`, [artistId]);
        await deleteUpload(old?.cover_path);
        push('cover_path', saved.storagePath);
      }

      vals.push(artistId);
      await q(`UPDATE artists SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals);
      await logActivity(user.id, 'artist', 'perfil-editado', `artista=${artistId}`);
      return json({ ok: true });
    }

    if (action === 'galeria') {
      const files = fd.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
      if (!files.length) return errJson('Escolhe pelo menos uma fotografia.');
      let added = 0;
      for (const f of files.slice(0, 8)) {
        const saved = await saveUpload(f);
        if (saved.ok) {
          await q(`INSERT INTO gallery (artist_id, image_path, caption) VALUES ($1, $2, $3)`, [
            artistId,
            saved.storagePath,
            String(fd.get('caption') ?? '').slice(0, 200),
          ]);
          added++;
        }
      }
      if (added === 0) return errJson('Nenhuma fotografia passou os limites de formato/tamanho.');
      return json({ ok: true, added });
    }

    if (action === 'obra') {
      const kind = String(fd.get('kind') ?? '') === 'video' ? 'video' : 'music';
      const title = String(fd.get('title') ?? '').trim().slice(0, 180);
      if (title.length < 2) return errJson('Diz o título da obra.');
      const link = String(fd.get('link') ?? '').trim();
      const file = fd.get('file');
      if (kind === 'video' && link) {
        const id = youtubeId(link);
        if (!id) return errJson('O link de vídeo precisa de ser do YouTube.');
        await q(
          `INSERT INTO works (artist_id, kind, source, title, storage_path) VALUES ($1, 'video', 'youtube', $2, $3)`,
          [artistId, title, `yt:${id}`],
        );
        return json({ ok: true });
      }
      if (!(file instanceof File) || file.size === 0) {
        return errJson('Escolhe o ficheiro de áudio' + (kind === 'video' ? ' ou vídeo a enviar.' : ' a enviar.'));
      }
      const saved = await saveUpload(file);
      if (!saved.ok) return errJson(saved.error);
      await q(
        `INSERT INTO works (artist_id, kind, source, title, storage_path) VALUES ($1, $2, 'upload', $3, $4)`,
        [artistId, kind, title, saved.storagePath],
      );
      await logActivity(user.id, 'artist', 'obra-publicada', `kind=${kind} title`);
      return json({ ok: true });
    }

    return errJson('Ação desconhecida.', 404);
  }

  /* --------------------------- JSON actions --------------------------- */
  const body = await readJson<{
    action: string;
    id?: number;
    /** galeria */ imageId?: number;
    obraId?: number;
    slotId?: number;
    starts?: string;
    kind?: string;
    title?: string;
    description?: string;
    price?: string;
    duration_min?: number;
    booking_mode?: 'slot' | 'anytime';
    status?: 'active' | 'paused';
    reserveId?: number;
  }>(req);

  if (body.action === 'galeria-del') {
    const img = await one<{ id: number; image_path: string }>(`SELECT id, image_path FROM gallery WHERE id = $1 AND artist_id = $2`, [Number(body.imageId ?? 0), artistId]);
    if (!img) return errJson('Fotografia não encontrada.', 404);
    await q(`DELETE FROM gallery WHERE id = $1`, [img.id]);
    await deleteUpload(img.image_path);
    return json({ ok: true });
  }

  if (body.action === 'obra-del') {
    const w = await one<{ id: number; storage_path: string | null }>(`SELECT id, storage_path FROM works WHERE id = $1 AND artist_id = $2`, [Number(body.obraId ?? 0), artistId]);
    if (!w) return errJson('Obra não encontrada.', 404);
    await q(`DELETE FROM works WHERE id = $1`, [w.id]);
    await deleteUpload(w.storage_path);
    await logActivity(user.id, 'artist', 'obra-apagada', `id=${w.id}`);
    return json({ ok: true });
  }

  if (body.action === 'experiencia-save') {
    const title = String(body.title ?? '').trim().slice(0, 160);
    const kind = String(body.kind ?? '');
    const price = parsePrice(body.price);
    const duration = Math.max(5, Math.min(600, Number(body.duration_min ?? 15)));
    const mode = body.booking_mode === 'anytime' || SEM_DATA_KINDS.includes(kind) ? 'anytime' : 'slot';
    if (title.length < 3 || !KINDS.includes(kind) || price === null) {
      return errJson('Verifica título, tipo e preço do serviço.');
    }
    if (body.id) {
      const own = await one(`SELECT id FROM experiences WHERE id = $1 AND artist_id = $2`, [Number(body.id), artistId]);
      if (!own) return errJson('Serviço não encontrado.', 404);
      await q(
        `UPDATE experiences SET kind = $1, title = $2, description = $3, duration_min = $4, price_cents = $5, booking_mode = $6, status = $7 WHERE id = $8`,
        [kind, title, String(body.description ?? '').trim().slice(0, 2000), duration, price, mode, body.status === 'paused' ? 'paused' : 'active', body.id],
      );
    } else {
      await q(
        `INSERT INTO experiences (artist_id, kind, title, description, duration_min, price_cents, booking_mode, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')`,
        [artistId, kind, title, String(body.description ?? '').trim().slice(0, 2000), duration, price, mode],
      );
    }
    await logActivity(user.id, 'artist', 'experiencia-salva', `title=${title}`);
    return json({ ok: true });
  }

  if (body.action === 'experiencia-status') {
    const id = Number(body.id ?? 0);
    const own = await one(`SELECT id FROM experiences WHERE id = $1 AND artist_id = $2`, [id, artistId]);
    if (!own) return errJson('Serviço não encontrado.', 404);
    await q(`UPDATE experiences SET status = $1 WHERE id = $2`, [body.status === 'paused' ? 'paused' : 'active', id]);
    return json({ ok: true });
  }

  if (body.action === 'experiencia-del') {
    const id = Number(body.id ?? 0);
    const own = await one(`SELECT id FROM experiences WHERE id = $1 AND artist_id = $2`, [id, artistId]);
    if (!own) return errJson('Serviço não encontrado.', 404);
    const used = await one(`SELECT id FROM bookings WHERE experience_id = $1 AND status NOT IN ('cancelled','declined','refunded')`, [id]);
    if (used) return errJson('O serviço já tem encomendas — pausa em vez de apagar.', 409);
    await q(`DELETE FROM experiences WHERE id = $1`, [id]);
    return json({ ok: true });
  }

  if (body.action === 'slot-add') {
    const raw = String(body.starts ?? '');
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(raw);
    if (!m) return errJson('Escolhe a data e a hora da franja.');
    // o input chega em horário de Cabo Verde (UTC-1); guardamos em UTC
    const epoch = Date.parse(raw + ':00Z') + 3600_000;
    const starts = new Date(epoch);
    const dur = Math.max(15, Math.min(600, Number(body.duration_min ?? 15)));
    const ends = new Date(epoch + dur * 60_000);
    const dupe = await one<{ id: number }>(
      `SELECT id FROM availability WHERE artist_id = $1 AND starts_at = $2`,
      [artistId, starts.toISOString()],
    );
    if (dupe) return errJson('Já existe uma franja nessa hora.');
    const conflict = await one<{ id: number }>(
      `SELECT id FROM availability WHERE artist_id = $1 AND NOT (ends_at <= $2 OR starts_at >= $3)`,
      [artistId, ends.toISOString(), starts.toISOString()],
    );
    if (conflict) return errJson('Já existe uma franja que se sobrepõe a essa hora.');
    await q(`INSERT INTO availability (artist_id, starts_at, ends_at) VALUES ($1, $2, $3)`, [
      artistId,
      starts.toISOString(),
      ends.toISOString(),
    ]);
    return json({ ok: true });
  }

  if (body.action === 'slot-del') {
    const s = await one<{ id: number; booked_by: number | null }>(
      `SELECT id, booked_by FROM availability WHERE id = $1 AND artist_id = $2`,
      [Number(body.slotId ?? 0), artistId],
    );
    if (!s) return errJson('Franja não encontrada.', 404);
    if (s.booked_by) return errJson('Essa franja já tem encomenda — gere na secção Encomendas.', 409);
    await q(`DELETE FROM availability WHERE id = $1`, [s.id]);
    return json({ ok: true });
  }

  /* --------------------------- reservas do artista --------------------------- */
  if (['confirmar', 'recusar', 'concluir'].includes(String(body.action))) {
    const id = Number(body.reserveId ?? 0);
    const bk = await one<{ id: number; reference: string; status: string; scheduled_at: string | null; title: string; fan_user: number | null; fan_email: string | null; artist_id: number }>(
      `SELECT b.id, b.reference, b.status, b.scheduled_at, b.artist_id, e.title,
              f.id AS fan_user, f.email AS fan_email
       FROM bookings b JOIN experiences e ON e.id = b.experience_id JOIN users f ON f.id = b.fan_id
       WHERE b.id = $1 AND b.artist_id = $2`,
      [id, artistId],
    );
    if (!bk) return errJson('Encomenda não encontrada.', 404);

    const own = await one<{ user_id: number }>(
      `SELECT user_id FROM artists WHERE user_id = $1`,
      [user.id],
    );
    if (!own) return errJson('Sem permissão para esta encomenda.', 403);

    if (body.action === 'confirmar') {
      if (bk.status !== 'paid') return errJson('Só encomendas pagas podem ser confirmadas.', 409);
      await q(`UPDATE bookings SET status = 'confirmed', updated_at = now() WHERE id = $1`, [bk.id]);
      if (bk.fan_user) {
        await notify({
          userId: bk.fan_user,
          toEmail: bk.fan_email,
          kind: 'confirmar',
          title: `Encomenda confirmada — ${bk.title}`,
          body: `O artista confirmou a tua encomenda ${bk.reference}.`,
          link: '/conta/reservas',
        });
      }
    }
    if (body.action === 'recusar') {
      if (!['paid', 'confirmed', 'pending_payment'].includes(bk.status)) return errJson('Estado da encomenda não permite recusar.', 409);
      await tx(async (c) => {
        if (bk.status !== 'pending_payment') {
          await c.query(`UPDATE payments SET status = 'refunded' WHERE booking_id = $1 AND status = 'paid'`, [bk.id]);
          await c.query(
            `INSERT INTO transactions (booking_id, artist_id, kind, amount_cents, note)
             SELECT b.id, b.artist_id, 'refund', b.price_cents, 'Reembolso — recusada pelo artista' FROM bookings b WHERE b.id = $1`,
            [bk.id],
          );
        }
        await c.query(`UPDATE bookings SET status = 'declined', updated_at = now() WHERE id = $1`, [bk.id]);
        await c.query(`DELETE FROM payouts WHERE booking_id = $1 AND status = 'pending'`, [bk.id]);
        await c.query(
          `UPDATE availability SET booked_by = NULL
           WHERE artist_id = $2 AND booked_by IS NOT NULL
             AND starts_at = (SELECT scheduled_at FROM bookings WHERE id = $1)`,
          [bk.id, artistId],
        );
      });
      if (bk.fan_user) {
        await notify({
          userId: bk.fan_user,
          toEmail: bk.fan_email,
          kind: 'recusar',
          title: `Encomenda recusada — ${bk.title}`,
          body: bk.status === 'pending_payment' ? 'O artista recusou o pedido. Não houve pagamento.' : 'O artista recusou. O reembolso está registado.',
          link: '/conta/reservas',
        });
      }
    }
    if (body.action === 'concluir') {
      if (bk.status !== 'confirmed') return errJson('Só encomendas confirmadas podem ser concluídas.', 409);
      await q(`UPDATE bookings SET status = 'completed', updated_at = now() WHERE id = $1`, [bk.id]);
      if (bk.fan_user) {
        await notify({
          userId: bk.fan_user,
          kind: 'concluir',
          title: `Experiência concluída — deixa a tua avaliação`,
          body: `A contratação ${bk.reference} terminou. A tua avaliação ajuda outros fãs.`,
          link: '/conta/reservas',
        });
      }
    }
    await logActivity(user.id, 'artist', `reserva-${body.action}`, `booking=${bk.reference}`);
    return json({ ok: true });
  }

  return errJson('Ação desconhecida.', 404);
}
