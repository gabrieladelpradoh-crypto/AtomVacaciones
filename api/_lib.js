import { put, list, get, del } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

export const TEAM = ['Cris','Dulce','Jesus','Mario','Caro','Gaby Cid','Dan','Raiti','Bryan','Mariana','Jorge Suyen'];
export const RX = /^\d{4}-\d{2}-\d{2}$/;
const ACC = { access: 'private' };

function same(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}
export const isApprover = req => !!process.env.APPROVER_KEY && same(req.headers['x-approver-key'], process.env.APPROVER_KEY);
export const teamOk = req => !process.env.TEAM_KEY || same(req.headers['x-team-key'], process.env.TEAM_KEY) || isApprover(req);

export async function readOne(pathname) {
  const g = await get(pathname, { ...ACC, useCache: false });
  if (!g || g.statusCode !== 200) return null;
  try { return JSON.parse(await new Response(g.stream).text()); } catch { return null; }
}
export async function readAll(prefix) {
  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    blobs.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  const rows = await Promise.all(blobs.map(async b => ({ path: b.pathname, data: await readOne(b.pathname) })));
  return rows.filter(r => r.data);
}
export const write = (pathname, obj) =>
  put(pathname, JSON.stringify(obj), { ...ACC, addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
export const remove = pathname => del(pathname);
export const idOk = id => typeof id === 'string' && /^[a-z0-9]{8,40}$/i.test(id);

let seeded = false;
export async function seedOnce() {
  if (seeded || !process.env.SEED_JSON) return;
  const marker = await list({ prefix: 'meta/seeded', limit: 1 });
  if (marker.blobs.length) { seeded = true; return; }
  let rows = [];
  try { rows = JSON.parse(process.env.SEED_JSON); } catch {}
  for (const r of rows) {
    if (!idOk(r.id) || !TEAM.includes(r.person) || !RX.test(r.start) || !RX.test(r.end)) continue;
    await write(`requests/${r.id}.json`, { person: r.person, start: r.start, end: r.end, note: String(r.note || '').slice(0, 120), backup: String(r.backup || '').slice(0, 60), created: r.created || Date.now() });
  }
  await write('meta/seeded.json', { at: Date.now(), count: rows.length });
  seeded = true;
}
