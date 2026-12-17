import { isApprover, write, remove, idOk } from './_lib.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!isApprover(req)) return res.status(403).json({ error: 'approver' });
  const { id, status } = req.body || {};
  if (!idOk(id)) return res.status(400).json({ error: 'id' });
  try {
    if (status === 'approved' || status === 'rejected') await write(`decisions/${id}.json`, { status, at: Date.now() });
    else if (status === null) await remove(`decisions/${id}.json`);
    else return res.status(400).json({ error: 'status' });
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server' });
  }
}
