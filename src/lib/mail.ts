import { Resend } from 'resend';

type Mail = { to: string; subject: string; html: string };

function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#0b0b0d;padding:24px 8px;font-family:Arial,Helvetica,sans-serif">
  <table style="max-width:520px;margin:0 auto;background:#121215;border-radius:12px;border:1px solid #2a2a30">
   <tr><td style="padding:28px 28px 4px">
     <p style="margin:0;font-size:12px;letter-spacing:3px;color:#d4a63f;font-weight:bold">NHÁ ARTISTA</p>
     <h2 style="margin:10px 0 0;color:#fff;font-size:20px">${title}</h2>
   </td></tr>
   <tr><td style="padding:14px 28px 28px;font-size:14px;line-height:1.6;color:#d8d8dc">${bodyHtml}</td></tr>
   <tr><td style="padding:12px 28px;border-top:1px solid #2a2a30;font-size:11px;color:#8a8a92">
     Nhá Artista — liga talentos com fãs. Esta é uma mensagem automática.
   </td></tr>
  </table></body></html>`;
}

export async function sendMail({ to, subject, html }: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from) return false;
  try {
    const resend = new Resend(key);
    const r = await resend.emails.send({ from, to, subject, html: layout(subject, html) });
    if (r.error) {
      console.error('resend:', r.error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.error('resend:', e instanceof Error ? e.message : e);
    return false;
  }
}
