import { readUpload } from '@/lib/files';

export async function GET(_req: Request, { params }: { params: Promise<{ path: string }> }) {
  const { path: raw } = await params;
  const storagePath = decodeURIComponent(raw);
  const file = await readUpload(storagePath);
  if (!file) return new Response('Não encontrado', { status: 404 });
  return new Response(new Uint8Array(file.buf), {
    status: 200,
    headers: {
      'Content-Type': file.mime,
      'Content-Length': String(file.buf.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Accept-Ranges': 'bytes',
    },
  });
}
