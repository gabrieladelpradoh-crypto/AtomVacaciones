import { readAll, teamOk, seedOnce, isApprover } from './_lib.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'method' });
  if (!teamOk(req)) return res.status(401).json({ error: 'team' });
  try {
    await seedOnce();
    const [reqs, decs] = await Promise.all([readAll('requests/'), readAll('decisions/')]);
    const requests = reqs.map(r => ({ id: r.path.slice(9, -5), ...r.data }));
    const decisions = {};
    for (const d of decs) decisions[d.path.slice(10, -5)] = { status: d.data.status };
    res.status(200).json({ requests, decisions, approver: isApprover(req) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server' });
  }
}
