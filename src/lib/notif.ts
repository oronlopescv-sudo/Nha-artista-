import { q } from '@/lib/db';
import { sendMail } from '@/lib/mail';

/** Notificação in-app (sempre) + email (quando há chave Resend). */
export async function notify(opts: {
  userId: number;
  toEmail?: string | null;
  kind: string;
  title: string;
  body?: string;
  link?: string;
}): Promise<void> {
  await q(
    `INSERT INTO notifications (user_id, kind, title, body, link) VALUES ($1,$2,$3,$4,$5)`,
    [opts.userId, opts.kind, opts.title, opts.body ?? '', opts.link ?? null],
  );
  if (opts.toEmail) {
    await sendMail({
      to: opts.toEmail,
      subject: opts.title,
      html: (
        opts.body
          ? `<p style="margin:0 0 12px">${escapeHtml(opts.body)}</p>`
          : ''
      ) + (opts.link ? `<p style="margin:0"><a href="${process.env.APP_URL ?? ''}${opts.link}" style="color:#d4a63f">Abrir no Nhá Artista →</a></p>` : ''),
    });
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string,
  );
}

export async function logActivity(
  actorId: number | null,
  actorRole: string,
  action: string,
  detail = '',
): Promise<void> {
  await q(`INSERT INTO activity_log (actor_id, actor_role, action, detail) VALUES ($1,$2,$3,$4)`, [
    actorId,
    actorRole,
    action,
    detail,
  ]);
}
