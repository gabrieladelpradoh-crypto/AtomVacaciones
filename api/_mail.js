import { notifySlack } from './_slack.js';
const CSM = ['Dulce', 'Jesus', 'Mario', 'Caro', 'Gaby Cid'];
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const LOGO = 'https://res.cloudinary.com/fpvx0ngy/image/upload/v1793311762/LOGO_ATOM.png';
const APP = 'https://atom-vacaciones.vercel.app';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = k => { const [y, m, d] = k.split('-').map(Number); return `${d} ${MES[m - 1]} ${y}`; };
const range = (s, e) => (s === e ? fmt(s) : `${fmt(s)} al ${fmt(e)}`);
const first = n => String(n).split(' ')[0];

function emails() {
  try { return JSON.parse(process.env.CSM_EMAILS || '{}'); } catch { return {}; }
}

export function buildEmail(r, status) {
  const ok = status === 'approved';
  const accent = ok ? '#13804a' : '#c0392b';
  const soft = ok ? '#e6f7ee' : '#fdecea';
  const title = ok ? '¡Tus vacaciones fueron aprobadas!' : 'Tu solicitud de vacaciones no fue aprobada';
  const intro = ok
    ? `Hola ${esc(first(r.person))}, Cris aprobó tu solicitud. Ya puedes organizar tus días con tranquilidad.`
    : `Hola ${esc(first(r.person))}, Cris revisó tu solicitud y por ahora no pudo aprobarla.`;
  const next = ok
    ? 'Antes de salir, deja tus pendientes en orden y avísale a tu equipo quién te cubre. ¡Que descanses mucho y disfrutes!'
    : 'Escríbele a <b>Cris por Slack</b> para revisar el caso juntos y encontrar las fechas que mejor funcionen para ti y para el equipo.';
  const subject = ok
    ? `Vacaciones aprobadas: ${range(r.start, r.end)}`
    : `Vacaciones no aprobadas: ${range(r.start, r.end)}`;
  const html = `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#f4f4f4;font-family:Inter,Arial,Helvetica,sans-serif;color:#0c0c0c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="padding:22px 28px;border-bottom:1px solid #eeeeee"><img src="${LOGO}" alt="Atom" height="34" style="display:block;height:34px;border:0"></td></tr>
<tr><td style="background:#ff6a13;padding:26px 28px;color:#ffffff">
<div style="font-size:13px;letter-spacing:.3px;opacity:.9">Vacaciones del equipo · POD de Educación y Retail</div>
<div style="font-size:26px;line-height:1.2;font-weight:700;margin-top:6px">${title}</div></td></tr>
<tr><td style="padding:26px 28px 8px;font-size:16px;line-height:1.6">${intro}</td></tr>
<tr><td style="padding:8px 28px 4px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${soft};border-left:4px solid ${accent};border-radius:10px">
<tr><td style="padding:16px 18px;font-size:15px;line-height:1.6">
<div style="font-size:13px;color:#555">Fechas</div><div style="font-size:19px;font-weight:700">${range(r.start, r.end)}</div>
<div style="margin-top:8px;font-size:13px;color:#555">Estado</div><div style="font-weight:700;color:${accent}">${ok ? 'Aprobado' : 'No aprobado'}</div>
${r.note ? `<div style="margin-top:8px;font-size:13px;color:#555">Tu nota</div><div>${esc(r.note)}</div>` : ''}
${r.comment ? `<div style="margin-top:8px;font-size:13px;color:#555">Comentario de Cris</div><div>${esc(r.comment)}</div>` : ''}
</td></tr></table></td></tr>
<tr><td style="padding:18px 28px 6px;font-size:16px;line-height:1.6">${next}</td></tr>
<tr><td style="padding:14px 28px 28px"><a href="${APP}" style="display:inline-block;background:#0c0c0c;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px">Ver el calendario</a></td></tr>
<tr><td style="padding:16px 28px;background:#fafafa;font-size:13px;color:#777;line-height:1.5">Con cariño, POD de Educación y Retail.<br>Este correo se envió automáticamente desde el calendario de vacaciones.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${title}\n\n${intro.replace(/<[^>]+>/g, '')}\n\nFechas: ${range(r.start, r.end)}\nEstado: ${ok ? 'Aprobado' : 'No aprobado'}\n\n${next.replace(/<[^>]+>/g, '')}\n\nVer el calendario: ${APP}`;
  return { subject, html, text };
}

export async function notify(r, status) {
  if (!CSM.includes(r.person) || (status !== 'approved' && status !== 'rejected')) return { sent: false, why: 'no-aplica' };
  const to = emails()[r.person];
  if (process.env.SLACK_BOT_TOKEN) return notifySlack(to, r, status);
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!to || !key || !from) return { sent: false, why: 'sin-config' };
  const { subject, html, text } = buildEmail(r, status);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text })
  });
  if (!res.ok) { console.error('correo', res.status, await res.text()); return { sent: false, why: 'error' }; }
  return { sent: true };
}
