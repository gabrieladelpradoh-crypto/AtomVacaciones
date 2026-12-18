import { TEAM, RX, idOk, write, readOne } from './_lib.js';

// Importación puntual (temporal). Requiere la clave de aprobador.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.APPROVER_KEY || req.query.key !== process.env.APPROVER_KEY) return res.status(403).json({ error: 'key' });
  let rows = [];
  try { rows = JSON.parse(process.env.IMPORT_JSON || '[]'); } catch {}
  const done = [];
  for (const r of rows) {
    if (!idOk(r.id) || !TEAM.includes(r.person) || !RX.test(r.start) || !RX.test(r.end)) continue;
    if (await readOne(`requests/${r.id}.json`)) { done.push({ id: r.id, ya: true }); continue; }
    await write(`requests/${r.id}.json`, { person: r.person, start: r.start, end: r.end, note: String(r.note || '').slice(0, 120), backup: String(r.backup || '').slice(0, 60), created: r.created || Date.now() });
    done.push({ id: r.id, ok: true });
  }
  res.status(200).json({ done });
}
