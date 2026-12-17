import { notify } from './_mail.js';

// Envía un aviso de prueba solo a Gaby Cid. Requiere la clave de aprobador.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.APPROVER_KEY || req.query.key !== process.env.APPROVER_KEY) return res.status(403).json({ error: 'key' });
  const status = req.query.status === 'rejected' ? 'rejected' : 'approved';
  try {
    const out = await notify({ person: 'Gaby Cid', start: '2026-12-28', end: '2026-12-29', note: 'Mensaje de prueba' }, status);
    res.status(200).json(out);
  } catch (e) { console.error(e); res.status(500).json({ error: 'server' }); }
}
