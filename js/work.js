// Hands that do something: chopping, digging, hammering, cooking. The same poses for Eli and for everybody in the camp.
import { T, v3, clamp, lerp, smooth, rnd } from './core.js';
import { newGeo, PM } from './levels.js';
const UP = v3(0, 1, 0), F = v3(), Q = v3(), D = v3(), P = v3(), TD = v3(), q0 = new T.Quaternion(), shapes = {};
const wood = '#7a5a3c', iron = '#9aa1a8', MAKE = {
  axe: g => { g.kind(0, 0, .4); g.rod([0, -.12, 0], [0, .72, 0], .02, wood, 6); g.kind(0, 0, .1, .2); g.box(.07, .66, 0, .2, .13, .035, iron, { b: .012 }); g.box(.17, .66, 0, .03, .19, .02, '#c9d0d6', { b: .008 }); },
  pick: g => { g.kind(0, 0, .4); g.rod([0, -.12, 0], [0, .74, 0], .021, wood, 6); g.kind(0, 0, .1, .3); g.rod([-.3, .62, 0], [0, .72, 0], .025, '#6d747b', 6); g.rod([0, .72, 0], [.3, .62, 0], .025, '#6d747b', 6); },
  hammer: g => { g.kind(0, 0, .4); g.rod([0, -.05, 0], [0, .26, 0], .016, wood, 6); g.kind(0, 0, .1); g.box(0, .27, 0, .15, .06, .06, iron, { b: .012 }); },
  hoe: g => { g.kind(0, 0, .4); g.rod([0, -.3, 0], [0, .95, 0], .018, wood, 6); g.kind(0, 0, .1, .3); g.box(.08, .94, 0, .16, .02, .15, '#7c848b', { b: .008 }); },
  ladle: g => { g.kind(0, 0, .1); g.rod([0, 0, 0], [0, .42, 0], .011, '#b9c0c6', 5); g.cyl(0, .43, 0, .05, .04, '#b9c0c6', 8); },
  rod: g => { g.kind(0, 0, .3); g.rod([0, -.2, 0], [0, 1.9, 0], .012, '#5a4030', 5); g.rod([0, 1.9, 0], [0, .5, 1.6], .003, '#dfe6ee', 3); },
  saw: g => { g.kind(0, 0, .2); g.box(0, .05, 0, .04, .12, .1, wood, { b: .02 }); g.box(0, .36, 0, .012, .5, .1, '#c3cad0', { b: .004 }); },
  wrench: g => { g.kind(0, 0, .1, .2); g.rod([0, 0, 0], [0, .28, 0], .014, iron, 6); g.box(0, .3, 0, .08, .07, .02, iron, { b: .01 }); }
};
const toolOf = n => { const g = shapes[n] ??= (() => { const e = newGeo(3); MAKE[n](e); return e.done(); })(), m = new T.Mesh(g, PM()); m.castShadow = true; return m; };
// name: tool, seconds for one round, when it lands, how the arms go
export const WORK = {
  chop: { tool: 'axe', T: 1.25, hit: .74, a0: -.25, a1: 2.15, s0: .5, s1: -.22, snd: 'chop' }, mine: { tool: 'pick', T: 1.35, hit: .74, a0: -.55, a1: 2.1, s0: .62, s1: -.2, snd: 'pick' },
  hoe: { tool: 'hoe', T: 1.5, hit: .6, a0: -.8, a1: .25, s0: .55, s1: .2, snd: 'dig', one: 1 }, dig: { tool: 'hoe', T: 1.3, hit: .6, a0: -.9, a1: .2, s0: .7, s1: .2, snd: 'dig' },
  hammer: { tool: 'hammer', T: .62, hit: .62, a0: -.35, a1: .95, s0: .32, s1: .18, snd: 'hammer', right: 1 }, build: { tool: 'hammer', T: .7, hit: .62, a0: .1, a1: 1.3, s0: .12, s1: 0, snd: 'hammer', right: 1 },
  saw: { tool: 'saw', T: .7, hit: .5, slide: 1, snd: 'scrape' }, wrench: { tool: 'wrench', T: 1.1, hit: .5, slide: 1, snd: 'servo', low: 1 }, cook: { tool: 'ladle', T: 1.6, hit: 2, stir: 1 }, search: { T: .9, hit: .5, dig: 1, snd: 'cloth' }, kneel: { T: 1.4, hit: .5, dig: 1, low: 1, snd: 'cloth' }, unpack: { T: 1.0, hit: .5, dig: 1, low: 1, snd: 'cloth' }, fish: { tool: 'rod', T: 3, hit: 2, hold: 1 }, talk: { T: 3.2, hit: 2, talk: 1 }, warm: { T: 2.4, hit: 2, warm: 1 }, eat: { T: 1.1, hit: .5, eat: 1, snd: 'chew' }
};
export function drop(f) { if (f.tool) { f.tool.removeFromParent(); f.tool = f.toolN = null; } f.workT = 0; }
// after the body has been set for this picture
// getting into a car and out of it. sit: how much he sits, reach: the hand at the door, duck: the head under the roof
function ridePose(f) { const R = f.rig, r = f.rd ?? {}, w = r.sit ?? 0; F.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)); Q.set(F.z, 0, -F.x); if (f.tool) { f.tool.removeFromParent(); f.tool = f.toolN = null; } R.m.position.y += ((r.y ?? .5) - .95) * w; R.o.updateMatrixWorld(true); if (w > .01) for (const [s, m] of [['L', 1], ['R', -1]]) { r.wide ? (D.copy(F).multiplyScalar(.8).addScaledVector(Q, m * .55).addScaledVector(UP, -.32), P.copy(UP).multiplyScalar(-1).addScaledVector(F, -.12)) : (D.copy(F).addScaledVector(Q, m * .12).addScaledVector(UP, .04), P.copy(UP).multiplyScalar(-.85).addScaledVector(F, .5)); legs(R, s, D, P, w); }
  const d = r.duck ?? 0; if (d) { R.bend('Spine1', Q, .62 * d); R.bend('Head', Q, .3 * d); } if (w > .3) { const a = (w - .3) / .7; for (const [s, m] of [['L', 1], ['R', -1]]) { D.copy(F).multiplyScalar(.75).addScaledVector(UP, -.6).addScaledVector(Q, m * .12); P.copy(F).multiplyScalar(1).addScaledVector(UP, r.wide ? -.05 : .12).addScaledVector(Q, -m * .1); R.arm(s, D, P, a); } }
  const h = r.reach ?? 0; if (h > .01) { D.copy(F).multiplyScalar(.9).addScaledVector(UP, -.42); P.copy(F).addScaledVector(UP, -.05); R.arm(r.hand ?? 'R', D, P, h); } return false; }
export function pose(f, dt) { if (f.work === 'ride') return ridePose(f); const k = f.work, w = WORK[k], R = f.rig; if (f.toolN !== w.tool) { f.tool?.removeFromParent(); f.tool = w.tool ? toolOf(w.tool) : null; f.toolN = w.tool; if (f.tool) R.o.parent.add(f.tool); } const t0 = f.workT ?? 0; f.workT = t0 + dt / w.T * (f.pace ?? 1); const p = f.workT % 1; const hit = t0 % 1 < w.hit && p >= w.hit || t0 % 1 > p && w.hit < p; F.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)); Q.set(F.z, 0, -F.x); f.on1 = Math.min(1, (f.on1 ?? 0) + dt * 5); const o = f.on1;
  if (w.low) { const e = .42 * o; R.m.position.y -= e; R.o.updateMatrixWorld(true); const pt = (s, a, b) => { R.b[s + '_Thigh'] && legs(R, s, a, b, o); }; pt('L', D.copy(F).multiplyScalar(.95).addScaledVector(UP, -.35), P.copy(UP).multiplyScalar(-1)); pt('R', D.copy(F).multiplyScalar(.15).addScaledVector(UP, -1), P.copy(F).multiplyScalar(-1).addScaledVector(UP, -.25)); }
  const arm = (s, a, side, l2 = .12) => { const m = s === 'L' ? 1 : -1; D.copy(F).multiplyScalar(Math.cos(a)).addScaledVector(UP, Math.sin(a)).addScaledVector(Q, m * side); P.copy(F).multiplyScalar(Math.cos(a + l2)).addScaledVector(UP, Math.sin(a + l2)).addScaledVector(Q, -m * .32); R.arm(s, D, P, o); };
  let ta = 0, tl = 0;
  if (w.a1 !== undefined) { const up = w.hit - .18, u = p < up ? smooth(0, up, p) : p < w.hit ? 1 - (p - up) / (w.hit - up) : 0, a = lerp(w.a0, w.a1, u); R.bend('Spine1', Q, lerp(w.s0, w.s1, u) * o); if (w.right) { arm('R', a, .12); arm('L', -.55, .05, .5); } else { arm('L', a, .02); arm('R', a, .02); } ta = a + (w.right ? .9 : .35) * (u > .5 ? 1 : .4 + u); }
  else if (w.slide) { const u = Math.sin(p * 6.283) * .5 + .5; R.bend('Spine1', Q, .38 * o); arm('R', lerp(-1.0, -.35, u), .1, .35); arm('L', -.5, .1, .4); ta = -.2; }
  else if (w.stir) { const a = p * 6.283; R.bend('Spine1', Q, .18 * o); arm('R', -.55 + Math.sin(a) * .08, .1 + Math.cos(a) * .14, .5); arm('L', -1.2, .12, .8); ta = -1.35; }
  else if (w.dig) { const a = p * 6.283; R.bend('Spine1', Q, (w.low ? .5 : .42) * o + Math.sin(a) * .05); R.bend('Head', Q, .2 * o); arm('R', -.62 + Math.sin(a) * .22, .1, .3); arm('L', -.62 - Math.sin(a) * .22, .1, .3); }
  else if (w.hold) { arm('R', -.45 + Math.sin(p * 6.283) * .04, .02, .35); arm('L', -.55 + Math.sin(p * 6.283) * .04, .02, .3); ta = .75 + Math.sin(p * 6.283) * .05; }
  else if (w.talk) { const a = p * 6.283; arm('R', -.75 + Math.max(0, Math.sin(a)) * .35, .2, .9); if (p > .5) arm('L', -.8 + Math.max(0, -Math.sin(a)) * .3, .2, .8); R.bend('Head', Q, Math.sin(a * 2) * .06); }
  else if (w.warm) { arm('R', -.35 + Math.sin(p * 6.283) * .04, .05, .15); arm('L', -.38 - Math.sin(p * 6.283) * .04, .05, .15); R.bend('Spine1', Q, .14 * o); }
  else if (w.eat) { const u = Math.sin(p * 6.283) * .5 + .5; arm('R', lerp(-.9, -.5, u), .05, lerp(1.3, 2.0, u)); arm('L', -.95, .05, 1.1); R.bend('Head', Q, .15 * u); }
  if (f.tool) { R.o.updateMatrixWorld(true); const h = R.pos('R_Hand'); if (!w.right && !w.slide && !w.stir) h.lerp(R.pos('L_Hand'), .4); TD.copy(F).multiplyScalar(Math.cos(ta)).addScaledVector(UP, Math.sin(ta)); f.tool.position.copy(h); f.tool.quaternion.setFromUnitVectors(UP, TD); q0.setFromAxisAngle(TD, 0); if (k === 'chop' || k === 'mine' || k === 'hoe' || k === 'dig' || k === 'hammer' || k === 'build') { const x = v3(1, 0, 0).applyQuaternion(f.tool.quaternion), want = v3().copy(F).multiplyScalar(-Math.sin(ta) * -1).addScaledVector(UP, -Math.cos(ta)); const a = Math.atan2(v3().crossVectors(x, want).dot(TD), x.dot(want)); f.tool.quaternion.premultiply(q0.setFromAxisAngle(TD, a)); } f.tool.visible = R.vis !== false; }
  return hit; }
import { point } from './hold.js';
const legs = (R, s, a, b, k) => { point(R.b[s + '_Thigh'], R.b[s + '_Calf'], a, k); point(R.b[s + '_Calf'], R.b[s + '_Foot'], b, k); };
