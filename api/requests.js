import { randomBytes } from 'node:crypto';
import { TEAM, RX, teamOk, write, remove, idOk, readOne } from './_lib.js';
import { applies, createLeave, removeLeave } from './_frappe.js';
const emails = () => { try { return JSON.parse(process.env.CSM_EMAILS || '{}'); } catch { return {}; } };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!teamOk(req)) return res.status(401).json({ error: 'team' });
  try {
    if (req.method === 'POST') {
      const b = req.body || {};
      if (!TEAM.includes(b.person) || !RX.test(b.start) || !RX.test(b.end) || b.start > b.end)
        return res.status(400).json({ error: 'datos' });
      const id = randomBytes(12).toString('hex');
      const doc = {
        person: b.person, start: b.start, end: b.end,
        note: String(b.note || '').slice(0, 120), backup: String(b.backup || '').slice(0, 60),
        created: Date.now()
      };
      await write(`requests/${id}.json`, doc);
      let frappe = null;
      if (applies(b.person)) {
        try { frappe = await createLeave(doc, emails()[b.person]); if (frappe) await write(`requests/${id}.json`, { ...doc, frappe }); }
        catch (e) { console.error(e); frappe = null; }
      }
      return res.status(200).json({ id, frappe: !!frappe });
    }
    if (req.method === 'DELETE') {
      const id = req.query.id;
      if (!idOk(id)) return res.status(400).json({ error: 'id' });
      const prev = await readOne(`requests/${id}.json`);
      if (prev && prev.frappe) { try { await removeLeave(prev.frappe); } catch (e) { console.error(e); } }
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
