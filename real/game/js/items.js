// Things worth taking: rounds and first aid, on tables and counters.
import * as T from 'three';
import { matter } from './gfx.js';
import { glb, tex } from './assets.js';
import { wor, roomAt, R } from './room.js';
export const L = [ // what, where: room, along, in, height, turn
  ['ammo', 'hardware', 14.45, -2.72, 1.02, .2], ['aid', 'hardware', 12.75, -2.7, 1.02, .1], ['aid', 'pharmacy', 5.2, -6.0, 1.07, -.2], ['aid', 'pharmacy', 10.6, -5.98, 1.07, .25], ['ammo', 'pharmacy', 7.7, -6.0, 1.07, -.1],
  ['ammo', 'house', 10.35, -2.6, .78, 1.4], ['aid', 'house', 11.05, -7.98, .962, .3], ['ammo', 'house', 1.5, -5.42, 0, 0]].slice(0, 7).map(([k, r, u, w, h, a]) => ({ k, r, u, w, h, a, off: 0, p: new T.Vector3() }));
export async function items(W) { const S = {}; await Promise.all(['ammo', 'aid'].map(async k => { const [g, c, n, m] = await Promise.all([glb(k), tex(k + '_c.webp', { srgb: 1 }), tex(k + '_n.webp'), tex(k + '_m.webp')]); let ge; g.scene.traverse(o => { if (o.isMesh) ge = o.geometry; }); S[k] = [ge, matter('prop', { map: c, normalMap: n, metalnessMap: m, metalness: 1, snowK: 0, tint: k === 'aid' ? '#fff' : '#c9c4b4' })]; }));
  for (const i of L) { const r = R.list.find(q => q.name === i.r), [x, z] = wor(r, i.u, i.w); i.p.set(x, r.o[1] + i.h + .003, z); i.m = new T.Mesh(...S[i.k]); i.m.scale.setScalar(i.k === 'ammo' ? .72 : .85); i.ry = i.a - Math.PI / 2 * 0 + Math.PI / 2; i.m.position.copy(i.p); i.m.rotation.y = i.ry; i.m.castShadow = i.m.receiveShadow = true; W.scene.add(i.m); } }
export function near(P) { let b = null, m = 1.15; if (!roomAt(P.p.x, P.p.z)) return null; for (const i of L) { if (i.off) continue; const d = Math.hypot(i.p.x - P.p.x, i.p.z - P.p.z); if (d < m) { m = d; b = i; } } return b; }
export function back(dt, P) { for (const i of L) if (i.off > 0 && (i.off -= dt) <= 0) { if (Math.hypot(i.p.x - P.p.x, i.p.z - P.p.z) < 12) { i.off = 5; continue; } i.off = 0; i.m.visible = true; i.m.position.copy(i.p); i.m.rotation.set(0, i.ry, 0); } }
