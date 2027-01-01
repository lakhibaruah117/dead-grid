import * as T from 'three';
export { T };
// inside the phone app files come without a type, so pictures and music are handed over with one
export const typed = async (u, type) => globalThis.__app ? URL.createObjectURL(new Blob([await (await fetch(u)).arrayBuffer()], { type })) : u;
/* One dropped request must not stop the game. Whatever does not arrive is asked for again, four times with a longer rest each time; then the title screen offers a button, and whoever presses it goes on with just the files that are missing. */
export const net = { stuck: null, got: null }; const nap = ms => new Promise(r => { const t = setTimeout(r, ms); addEventListener('online', () => { clearTimeout(t); setTimeout(r, 300); }, { once: true }); });
const again = async f => { for (let t = 0; ; t++) try { const q = await f(t); net.got?.(); return q; } catch (e) { console.warn(e?.message ?? e); if (t % 4 < 3) await nap([600, 1800, 4000][t % 4]); else await (net.stuck ? net.stuck(e) : nap(9000)); } };
export const pull = u => again(async t => { const c = new AbortController(), w = setTimeout(() => c.abort(), 30000); try { const r = await fetch(u, t ? { signal: c.signal, cache: 'reload' } : { signal: c.signal }); clearTimeout(w); if (r.status >= 400) throw Error(u + ' ' + r.status); return await r.json(); } finally { clearTimeout(w); } });
export const image = u => again(async () => { const q = await typed(u, 'image/webp'); return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error(u)); i.src = q; }); });
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = L => L[Math.random() * L.length | 0];
export const G = { t: 0 }, A = { m: {} };
// a fixed row of chances, so that the yard is the same every time
export const dice = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* what stands in the way: boxes turned any way, and round things */
export const walls = [];
export const wall = (x, z, w, d, ry = 0, h = 3, o = {}) => { const q = { x, z, hx: w / 2, hz: d / 2, c: Math.cos(ry), s: Math.sin(ry), h, on: true, R: Math.hypot(w, d) / 2, ...o }; walls.push(q); return q; };
export function collide(p, r) { let hit = null; for (const w of walls) { if (!w.on) continue; const dx = p.x - w.x, dz = p.z - w.z; if (dx * dx + dz * dz > (w.R + r) ** 2) continue; const lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c, cx = clamp(lx, -w.hx, w.hx), cz = clamp(lz, -w.hz, w.hz); let ex = lx - cx, ez = lz - cz, d = ex * ex + ez * ez; if (d >= r * r) continue; let nx, nz;
  if (d > 1e-8) { d = Math.sqrt(d); nx = cx + ex / d * r; nz = cz + ez / d * r; } else { const ax = w.hx - Math.abs(lx), az = w.hz - Math.abs(lz); nx = lx; nz = lz; if (ax < az) nx = Math.sign(lx || 1) * (w.hx + r); else nz = Math.sign(lz || 1) * (w.hz + r); }
  p.x = w.x + nx * w.c + nz * w.s; p.z = w.z - nx * w.s + nz * w.c; hit = w; } return hit; }
// the way a shot goes: how far until something taller than y stops it
export function ray(x, z, dx, dz, max, y = 1.2) { let best = max, hit = null; for (const w of walls) { if (!w.on || w.h < y) continue; const ox = x - w.x, oz = z - w.z, t0 = -(ox * dx + oz * dz); if (t0 < -w.R || t0 > best + w.R) continue; const ax = ox + dx * t0, az = oz + dz * t0; if (ax * ax + az * az > w.R * w.R) continue; const lx = ox * w.c - oz * w.s, lz = ox * w.s + oz * w.c, vx = dx * w.c - dz * w.s, vz = dx * w.s + dz * w.c; let a = -1e9, b = 1e9; if (Math.abs(vx) < 1e-6) { if (Math.abs(lx) > w.hx) continue; } else { const p = (-w.hx - lx) / vx, q = (w.hx - lx) / vx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } if (Math.abs(vz) < 1e-6) { if (Math.abs(lz) > w.hz) continue; } else { const p = (-w.hz - lz) / vz, q = (w.hz - lz) / vz; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } if (a <= b && a > 0 && a < best) { best = a; hit = w; } } return { d: best, w: hit }; }
export const sees = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1; return ray(ax, az, dx / l, dz / l, l).d >= l - .3; };
