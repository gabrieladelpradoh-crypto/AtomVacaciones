import { randomBytes } from 'node:crypto';
import { TEAM, RX, teamOk, write, remove, idOk } from './_lib.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!teamOk(req)) return res.status(401).json({ error: 'team' });
  try {
    if (req.method === 'POST') {
      const b = req.body || {};
      if (!TEAM.includes(b.person) || !RX.test(b.start) || !RX.test(b.end) || b.start > b.end)
        return res.status(400).json({ error: 'datos' });
      const id = randomBytes(12).toString('hex');
      await write(`requests/${id}.json`, {
        person: b.person, start: b.start, end: b.end,
        note: String(b.note || '').slice(0, 120), backup: String(b.backup || '').slice(0, 60),
        created: Date.now()
      });
      return res.status(200).json({ id });
    }
    if (req.method === 'DELETE') {
      const id = req.query.id;
      if (!idOk(id)) return res.status(400).json({ error: 'id' });
      await remove(`requests/${id}.json`);
      try { await remove(`decisions/${id}.json`); } catch {}
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'method' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server' });
  }
}
