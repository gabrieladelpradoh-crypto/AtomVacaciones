const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const APP = 'https://atom-vacaciones.vercel.app';
const fmt = k => { const [y, m, d] = k.split('-').map(Number); return `${d} ${MES[m - 1]} ${y}`; };
const range = (s, e) => (s === e ? fmt(s) : `${fmt(s)} al ${fmt(e)}`);
const first = n => String(n).split(' ')[0];
const clean = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

async function slack(method, token, body) {
  const res = await fetch(`https://slack.com/api/${method}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body)
  });
  return res.json();
}
async function slackGet(method, token, params) {
  const res = await fetch(`https://slack.com/api/${method}?${new URLSearchParams(params)}`, { headers: { Authorization: `Bearer ${token}` } });
  return res.json();
}

export function buildSlack(r, status) {
  const ok = status === 'approved';
  const title = ok ? '✅ ¡Tus vacaciones fueron aprobadas!' : 'Tu solicitud de vacaciones no fue aprobada';
  const intro = ok
    ? `Hola ${clean(first(r.person))}, Cris aprobó tu solicitud. Ya puedes organizar tus días con tranquilidad.`
    : `Hola ${clean(first(r.person))}, Cris revisó tu solicitud y por ahora no pudo aprobarla.`;
  const next = ok
    ? 'Antes de salir, deja tus pendientes en orden y avísale a tu equipo quién te cubre. ¡Que descanses mucho y disfrutes! 🌴'
    : '💬 Escríbele a *Cris por Slack* para revisar el caso juntos y encontrar las fechas que mejor funcionen para ti y para el equipo.';
  const fields = [
    { type: 'mrkdwn', text: `*Fechas*\n${range(r.start, r.end)}` },
    { type: 'mrkdwn', text: `*Estado*\n${ok ? 'Aprobado' : 'No aprobado'}` }
  ];
  const blocks = [
    { type: 'header', text: { type: 'plain_text', text: title, emoji: true } },
    { type: 'section', text: { type: 'mrkdwn', text: intro } },
    { type: 'section', fields },
    ...(r.note ? [{ type: 'context', elements: [{ type: 'mrkdwn', text: `Tu nota: ${clean(r.note)}` }] }] : []),
    ...(r.comment ? [{ type: 'section', text: { type: 'mrkdwn', text: `*Comentario de Cris*\n>${clean(r.comment).replace(/\n/g, '\n>')}` } }] : []),
    { type: 'section', text: { type: 'mrkdwn', text: next } },
    { type: 'actions', elements: [{ type: 'button', text: { type: 'plain_text', text: 'Ver el calendario' }, url: APP, style: 'primary' }] },
    { type: 'context', elements: [{ type: 'mrkdwn', text: 'Con cariño, POD de Educación y Retail.' }] }
  ];
  return { text: `${title} · ${range(r.start, r.end)}`, blocks };
}

export async function notifySlack(email, r, status) {
  const token = process.env.SLACK_BOT_TOKEN;
  if (!token || !email) return { sent: false, why: 'sin-config' };
  const u = await slackGet('users.lookupByEmail', token, { email });
  if (!u.ok) { console.error('slack lookup', u.error); return { sent: false, why: u.error }; }
  const im = await slack('conversations.open', token, { users: u.user.id });
  if (!im.ok) { console.error('slack open', im.error); return { sent: false, why: im.error }; }
  const msg = await slack('chat.postMessage', token, { channel: im.channel.id, ...buildSlack(r, status) });
  if (!msg.ok) { console.error('slack post', msg.error); return { sent: false, why: msg.error }; }
  return { sent: true, via: 'slack' };
}
