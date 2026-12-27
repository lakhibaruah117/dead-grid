// How a body falls. Fifteen weighted points, tied together like bones and joints, drop, hit the ground, fold and come to rest.
// It starts from the very pose the shot found, so no two ever lie the same way.
import { T, rnd, clamp, v3, collide } from './core.js';
const floorAt = () => 0;
import { point } from './hold.js';
const B = ['Pelvis', 'Neck', 'Head', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot'], [PE, NE, HE, LS, LE, LH, RS, RE, RH, LT, LK, LF, RT, RK, RF] = B.map((_, i) => i), N = 15;
const RAD = [.125, .1, .1, .085, .055, .045, .085, .055, .045, .1, .07, .075, .1, .07, .075], LIGHT = [.45, .5, .9, .7, 1.4, 1.9, .7, 1.4, 1.9, .55, 1.1, 1.4, .55, 1.1, 1.4], SOLID = [PE, NE, HE, LH, RH, LK, RK, LF, RF];
// ties: [a, b, how stiff]
const TIE = [[NE, HE, 1], [NE, LS, 1], [NE, RS, 1], [LS, RS, 1], [LS, LE, 1], [LE, LH, 1], [RS, RE, 1], [RE, RH, 1], [PE, LT, 1], [PE, RT, 1], [LT, RT, 1], [LT, LK, 1], [LK, LF, 1], [RT, RK, 1], [RK, RF, 1], [PE, NE, .9], [LS, LT, .55], [RS, RT, .55], [LS, RT, .55], [RS, LT, .55], [PE, LS, .6], [PE, RS, .6], [NE, LT, .5], [NE, RT, .5]];
// limits: [a, b, not nearer than, not further than] in parts of the leg (hip to ankle)
const LIM = [[LK, RK, .17, 1], [LF, RF, .15, 1.3], [LK, RF, .13, 9], [RK, LF, .13, 9], [LT, LF, .5, 9], [RT, RF, .5, 9], [LS, LH, .38, 9], [RS, RH, .38, 9], [LH, PE, .24, 9], [RH, PE, .24, 9], [LH, NE, .2, 9], [RH, NE, .2, 9], [LH, RH, .1, 9], [LE, RS, .3, 9], [RE, LS, .3, 9], [LE, PE, .3, 9], [RE, PE, .3, 9], [LK, NE, .5, 9], [RK, NE, .5, 9], [HE, LS, .2, 9], [HE, RS, .2, 9]];
const a = v3(), b = v3(), c = v3(), d = v3(), M = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), Pq = new T.Quaternion();
const at = (R, i, o) => o.set(R.p[i * 3], R.p[i * 3 + 1], R.p[i * 3 + 2]), dir = (R, i, j, o) => o.set(R.p[j * 3] - R.p[i * 3], R.p[j * 3 + 1] - R.p[i * 3 + 1], R.p[j * 3 + 2] - R.p[i * 3 + 2]);
// which way a part of the trunk is turned: x from left to right, y along the spine, z out of the back
const frame = (R, l, r, o) => { dir(R, l, r, a).normalize(); dir(R, PE, NE, b); b.addScaledVector(a, -a.dot(b)).normalize(); c.crossVectors(a, b); M.makeBasis(a, b, c); return o.setFromRotationMatrix(M); };
const setW = (bone, q) => { bone.parent.getWorldQuaternion(Pq); bone.quaternion.copy(Pq.invert().multiply(q)); bone.updateMatrixWorld(true); };
// rig: who falls; dx, dz: where the blow came from; k: how hard; vx, vz: how fast he was going
export function drop(rig, dx, dz, k, vx, vz) {
  const p = new Float32Array(N * 3), o = new Float32Array(N * 3), R = { rig, p, o, t: 0, acc: 0, done: false, n: 0 }; rig.o.updateMatrixWorld(true); for (let i = 0; i < N; i++) { rig.b[B[i]].getWorldPosition(a); p[i * 3] = a.x; p[i * 3 + 1] = a.y; p[i * 3 + 2] = a.z; }
  R.sc = rig.o.scale.y; R.leg = Math.hypot(p[LT * 3] - p[LK * 3], p[LT * 3 + 1] - p[LK * 3 + 1], p[LT * 3 + 2] - p[LK * 3 + 2]) + Math.hypot(p[LK * 3] - p[LF * 3], p[LK * 3 + 1] - p[LF * 3 + 1], p[LK * 3 + 2] - p[LF * 3 + 2]); R.L = TIE.map(([i, j]) => Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]));
  R.fp = frame(R, LT, RT, new T.Quaternion()).invert(); R.fc = frame(R, LS, RS, new T.Quaternion()).invert(); R.w = {}; for (const n of ['Pelvis', 'Spine', 'Spine1', 'Spine2']) R.w[n] = rig.b[n].getWorldQuaternion(new T.Quaternion());
  // the blow. Some are knocked flat, some go down on their knees first, some spin half round
  const F = c.set(0, 0, -1).applyQuaternion(q1.copy(R.fp).invert()); F.y = 0; F.normalize(); const st = Math.random(), h = 1 / 60, spin = rnd(-1, 1) * (st > .7 ? 2.6 : 1), give = st < .45 ? rnd(1.4, 2.6) : rnd(0, .7), side = rnd() < .5 ? 0 : 1, V = (i, x, y, z) => { o[i * 3] = p[i * 3] - x * h; o[i * 3 + 1] = p[i * 3 + 1] - y * h; o[i * 3 + 2] = p[i * 3 + 2] - z * h; };
  const y0 = p[LF * 3 + 1], H0 = p[HE * 3 + 1] - y0 || 1.6, cx = p[PE * 3], cz = p[PE * 3 + 2]; for (let i = 0; i < N; i++) { const up = clamp((p[i * 3 + 1] - y0) / H0, 0, 1), rx = p[i * 3] - cx, rz = p[i * 3 + 2] - cz, s = k * (.08 + .8 * up * up); let x = vx * .3 + dx * s + rz * spin * (.4 + up), y = up > .9 ? rnd(0, .4) * k * .3 : 0, z = vz * .3 + dz * s - rx * spin * (.4 + up); if (i === LK && side !== 1 || i === RK && side !== 0 || st < .2 && (i === LK || i === RK)) { x += F.x * give; z += F.z * give; } if (i === PE) y -= give * .4; if (i === LH || i === RH) { x += rnd(-1.4, 1.4); y += rnd(-.4, 1.4); z += rnd(-1.4, 1.4); } V(i, x, y, z); }
  return R;
}
const pull = (p, i, j, L, s) => { const x = p[j * 3] - p[i * 3], y = p[j * 3 + 1] - p[i * 3 + 1], z = p[j * 3 + 2] - p[i * 3 + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-4, wi = LIGHT[i], wj = LIGHT[j], k = (l - L) / l * s / (wi + wj); p[i * 3] += x * k * wi; p[i * 3 + 1] += y * k * wi; p[i * 3 + 2] += z * k * wi; p[j * 3] -= x * k * wj; p[j * 3 + 1] -= y * k * wj; p[j * 3 + 2] -= z * k * wj; };
// a joint that only bends one way: m must stay on the side of f of the line from i to j
const hinge = (p, i, m, j, f, s) => { const mx = (p[i * 3] + p[j * 3]) / 2, my = (p[i * 3 + 1] + p[j * 3 + 1]) / 2, mz = (p[i * 3 + 2] + p[j * 3 + 2]) / 2, w = (p[m * 3] - mx) * f.x + (p[m * 3 + 1] - my) * f.y + (p[m * 3 + 2] - mz) * f.z - .015; if (w >= 0) return; const k = -w * s; p[m * 3] += f.x * k; p[m * 3 + 1] += f.y * k; p[m * 3 + 2] += f.z * k; for (const e of [i, j]) { p[e * 3] -= f.x * k * .5; p[e * 3 + 1] -= f.y * k * .5; p[e * 3 + 2] -= f.z * k * .5; } };
const qc = { x: 0, z: 0 }, Fp = v3(), Fc = v3();
function step(R) {
  const { p, o, leg, sc } = R, h = 1 / 60, g = 11.5 * h * h; R.n++; let mv = 0;
  for (let i = 0; i < N; i++) { const k = i * 3; for (let e = 0; e < 3; e++) { const v = clamp((p[k + e] - o[k + e]) * .985, -.16, .16); o[k + e] = p[k + e]; p[k + e] += v - (e === 1 ? g : 0); if (e !== 1) mv = Math.max(mv, Math.abs(v)); } }
  const walls = R.n % 2 === 0; for (let it = 0; it < 7; it++) {
    for (let n = 0; n < TIE.length; n++) { const [i, j, s] = TIE[n]; pull(p, i, j, R.L[n], s); }
    for (const [i, j, lo, hi] of LIM) { const x = p[j * 3] - p[i * 3], y = p[j * 3 + 1] - p[i * 3 + 1], z = p[j * 3 + 2] - p[i * 3 + 2], l = Math.sqrt(x * x + y * y + z * z), A = lo * leg, C = hi * leg; if (l < A) pull(p, i, j, A, .7); else if (l > C) pull(p, i, j, C, .7); }
    if (it % 3 === 0) { frame(R, LT, RT, q1); Fp.set(0, 0, -1).applyQuaternion(q1); frame(R, LS, RS, q1); Fc.set(0, 0, 1).applyQuaternion(q1); hinge(p, LT, LK, LF, Fp, .8); hinge(p, RT, RK, RF, Fp, .8); hinge(p, LS, LE, LH, Fc, .35); hinge(p, RS, RE, RH, Fc, .35); }
    if (walls && it === 5) for (const i of SOLID) { const k = i * 3; qc.x = p[k]; qc.z = p[k + 2]; if (collide(qc, .07)) { o[k] += (qc.x - p[k]) * .9; o[k + 2] += (qc.z - p[k + 2]) * .9; p[k] = qc.x; p[k + 2] = qc.z; } }
    for (let i = 0; i < N; i++) { const k = i * 3, y = (it ? R.fl[i] : R.fl[i] = floorAt(p[k], p[k + 2])) + RAD[i] * sc; if (p[k + 1] < y) { p[k + 1] = y; if (it === 6) { const fr = i === LH || i === RH || i === LE || i === RE ? .3 : .42; o[k] = p[k] - (p[k] - o[k]) * fr; o[k + 2] = p[k + 2] - (p[k + 2] - o[k + 2]) * fr; if (o[k + 1] > p[k + 1]) o[k + 1] = p[k + 1] + (o[k + 1] - p[k + 1]) * .2; } } }
  }
  return mv;
}
// lay the body over the points
function wear(R) {
  const { rig, p } = R, n = rig.b; frame(R, LT, RT, q1).multiply(R.fp); frame(R, LS, RS, q2).multiply(R.fc); n.Pelvis.getWorldPosition(a); at(R, PE, d).sub(a); rig.o.position.add(d); rig.o.updateMatrixWorld(true);
  setW(n.Pelvis, q3.copy(q1).multiply(R.w.Pelvis)); setW(n.Spine, q3.slerpQuaternions(q1, q2, .15).multiply(R.w.Spine)); setW(n.Spine1, q3.slerpQuaternions(q1, q2, .55).multiply(R.w.Spine1)); setW(n.Spine2, q3.copy(q2).multiply(R.w.Spine2));
  // from where the joint really is to where the point lies, so that hands and feet end up on the ground and not in it
  const reach = (u, e, k) => { n[u].getWorldPosition(a); point(n[u], n[e], at(R, k, d).sub(a)); }; reach('Neck', 'Head', HE); reach('L_UpperArm', 'L_Forearm', LE); reach('L_Forearm', 'L_Hand', LH); reach('R_UpperArm', 'R_Forearm', RE); reach('R_Forearm', 'R_Hand', RH); reach('L_Thigh', 'L_Calf', LK); reach('L_Calf', 'L_Foot', LF); reach('R_Thigh', 'R_Calf', RK); reach('R_Calf', 'R_Foot', RF);
}
// one picture's worth of falling. True when the body has come to rest
export function fall(R, dt) {
  if (R.done) return true; R.fl ??= new Float32Array(N); R.t += dt; R.acc = Math.min(R.acc + dt, .07); let mv = 1; while (R.acc >= 1 / 60) { R.acc -= 1 / 60; mv = step(R); } wear(R); if (R.t > .9 && mv < .0022 || R.t > 3) R.done = true; return R.done;
}
export const midst = R => [R.p[0], R.p[1], R.p[2]];
