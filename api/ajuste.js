import { readOne, write, idOk } from './_lib.js';

// Ajuste puntual (temporal): divide la solicitud de Caro para que trabaje el 28 dic.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.APPROVER_KEY || req.query.key !== process.env.APPROVER_KEY) return res.status(403).json({ error: 'key' });
  const id = '6fa20b8548d21feccd408377', nid = '6fa20b8548d21feccd408378';
  const r = await readOne(`requests/${id}.json`);
  if (!r || r.person !== 'Caro') return res.status(404).json({ error: 'no encontrada' });
  if (r.end === '2026-12-27') return res.status(200).json({ ya: true });
  await write(`requests/${id}.json`, { ...r, start: '2026-12-24', end: '2026-12-27' });
  await write(`requests/${nid}.json`, { ...r, start: '2026-12-29', end: '2026-12-31', created: Date.now() });
  res.status(200).json({ ok: true, idOk: idOk(nid) });
}
