import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.join(process.cwd(), '.data', 'uploads');

const ALLOWED: Record<string, { ext: string; mime: string; max: number }> = {
  'image/jpeg': { ext: 'jpg', mime: 'image/jpeg', max: 10 * 1024 * 1024 },
  'image/png': { ext: 'png', mime: 'image/png', max: 10 * 1024 * 1024 },
  'image/webp': { ext: 'webp', mime: 'image/webp', max: 10 * 1024 * 1024 },
  'image/gif': { ext: 'gif', mime: 'image/gif', max: 10 * 1024 * 1024 },
  'audio/mpeg': { ext: 'mp3', mime: 'audio/mpeg', max: 25 * 1024 * 1024 },
  'audio/mp4': { ext: 'm4a', mime: 'audio/mp4', max: 25 * 1024 * 1024 },
  'audio/wav': { ext: 'wav', mime: 'audio/wav', max: 25 * 1024 * 1024 },
  'audio/ogg': { ext: 'ogg', mime: 'audio/ogg', max: 25 * 1024 * 1024 },
  'video/mp4': { ext: 'mp4', mime: 'video/mp4', max: 80 * 1024 * 1024 },
  'video/webm': { ext: 'webm', mime: 'video/webm', max: 80 * 1024 * 1024 },
};

export type SaveResult =
  | { ok: true; storagePath: string; size: number }
  | { ok: false; error: string };

export async function saveUpload(file: File): Promise<SaveResult> {
  const spec = ALLOWED[file.type];
  if (!spec) return { ok: false, error: 'Formato não suportado (usa JPG/PNG/WEBP, MP3/M4A/WAV/OGG ou MP4/WEBM).' };
  if (file.size <= 0) return { ok: false, error: 'Ficheiro vazio.' };
  if (file.size > spec.max) {
    return { ok: false, error: `Ficheiro demasiado grande (máximo ${Math.round(spec.max / 1024 / 1024)} MB).` };
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const id = crypto.randomBytes(10).toString('hex');
  const name = `${id}.${spec.ext}`;
  await fs.mkdir(ROOT, { recursive: true });
  await fs.writeFile(path.join(ROOT, name), buf);
  return { ok: true, storagePath: name, size: buf.length };
}

export async function readUpload(storagePath: string): Promise<{ buf: Buffer; mime: string } | null> {
  if (!/^[a-f0-9]{20}\.[a-z0-9]{2,4}$/.test(storagePath)) return null;
  try {
    const buf = await fs.readFile(path.join(ROOT, storagePath));
    const ext = storagePath.split('.').pop() ?? '';
    const mime =
      Object.values(ALLOWED).find((s) => s.ext === ext)?.mime ?? 'application/octet-stream';
    return { buf, mime };
  } catch {
    return null;
  }
}

export async function deleteUpload(storagePath: string | null | undefined): Promise<void> {
  if (!storagePath || !/^[a-f0-9]{20}\.[a-z0-9]{2,4}$/.test(storagePath)) return;
  try {
    await fs.unlink(path.join(ROOT, storagePath));
  } catch {
    /* já não existe */
  }
}
