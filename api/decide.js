import { isApprover, write, remove, idOk, readOne } from './_lib.js';
import { notify } from './_mail.js';
import { decideLeave } from './_frappe.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!isApprover(req)) return res.status(403).json({ error: 'approver' });
  const { id, status } = req.body || {};
  const comment = String((req.body || {}).comment || '').trim().slice(0, 400);
  if (!idOk(id)) return res.status(400).json({ error: 'id' });
  try {
    let mail = null, frappe = null;
    if (status === 'approved' || status === 'rejected') {
      const [prev, r] = await Promise.all([readOne(`decisions/${id}.json`), readOne(`requests/${id}.json`)]);
      if (!r) return res.status(404).json({ error: 'request' });
      await write(`decisions/${id}.json`, { status, at: Date.now(), ...(status === 'rejected' && comment ? { comment } : {}) });
      if (r.frappe && (!prev || prev.status !== status)) {
        try { await decideLeave(r.frappe, status); frappe = true; } catch (e) { console.error(e); frappe = false; }
      }
      if (!prev || prev.status !== status) {
        try { mail = await notify({ ...r, comment: status === 'rejected' ? comment : '' }, status); } catch (e) { console.error(e); mail = { sent: false, why: 'error' }; }
      }
    } else if (status === null) await remove(`decisions/${id}.json`);
    else return res.status(400).json({ error: 'status' });
    res.status(200).json({ ok: true, mail, frappe });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server' });
  }
}
