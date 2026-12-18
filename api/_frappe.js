// Sincroniza las solicitudes de CSM con Frappe HR (Leave Application).
// Solo funciona si existen FRAPPE_URL, FRAPPE_API_KEY y FRAPPE_API_SECRET.
const CSM = ['Dulce', 'Jesus', 'Mario', 'Caro', 'Gaby Cid'];
const on = () => !!(process.env.FRAPPE_URL && process.env.FRAPPE_API_KEY && process.env.FRAPPE_API_SECRET);
const base = () => process.env.FRAPPE_URL.replace(/\/+$/, '');
const LEAVE_TYPE = () => process.env.FRAPPE_LEAVE_TYPE || 'Tiempo off';
const APPROVER = () => process.env.FRAPPE_APPROVER || 'cristopher.valencia@atomchat.io';

async function call(path, opts = {}) {
  const res = await fetch(base() + path, {
    ...opts,
    headers: { Authorization: `token ${process.env.FRAPPE_API_KEY}:${process.env.FRAPPE_API_SECRET}`, Accept: 'application/json', 'Content-Type': 'application/json', ...(opts.headers || {}) }
  });
  const txt = await res.text();
  let j = null; try { j = JSON.parse(txt); } catch {}
  if (!res.ok) { const e = new Error(`frappe ${res.status}: ${txt.slice(0, 300)}`); e.status = res.status; throw e; }
  return j;
}
const enc = encodeURIComponent;

async function employeeFor(email) {
  for (const field of ['user_id', 'company_email', 'personal_email']) {
    const j = await call(`/api/resource/Employee?filters=${enc(JSON.stringify([[field, '=', email], ['status', '=', 'Active']]))}&fields=${enc('["name"]')}&limit_page_length=1`);
    if (j && j.data && j.data[0]) return j.data[0].name;
  }
  return null;
}

export const applies = person => on() && CSM.includes(person);

export async function createLeave(r, email) {
  if (!applies(r.person) || !email) return null;
  const employee = await employeeFor(email);
  if (!employee) { console.error('frappe: empleado no encontrado', r.person); return null; }
  const doc = {
    employee, leave_type: LEAVE_TYPE(), from_date: r.start, to_date: r.end,
    description: (r.note ? r.note + ' · ' : '') + 'Creada desde el calendario de vacaciones',
    leave_approver: APPROVER(), status: 'Open', follow_via_email: 0
  };
  const j = await call('/api/resource/Leave Application', { method: 'POST', body: JSON.stringify(doc) });
  return j && j.data ? j.data.name : null;
}

export async function decideLeave(name, status) {
  if (!on() || !name) return;
  const s = status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Open';
  if (s === 'Open') return; // regresar a pendiente: no se toca un documento ya enviado
  await call(`/api/resource/Leave Application/${enc(name)}`, { method: 'PUT', body: JSON.stringify({ status: s }) });
  await call(`/api/resource/Leave Application/${enc(name)}`, { method: 'PUT', body: JSON.stringify({ docstatus: 1 }) });
}

export async function removeLeave(name) {
  if (!on() || !name) return;
  const j = await call(`/api/resource/Leave Application/${enc(name)}`);
  const ds = j && j.data ? j.data.docstatus : null;
  if (ds === 0) await call(`/api/resource/Leave Application/${enc(name)}`, { method: 'DELETE' });
  else if (ds === 1) await call(`/api/resource/Leave Application/${enc(name)}`, { method: 'PUT', body: JSON.stringify({ docstatus: 2 }) });
}
