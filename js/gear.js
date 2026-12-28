// What some of the dead still carry, so that one knows them from above: the riot helmet and shield, the yellow hard hat and the sledgehammer, and the sac of a spitter.
import { T, v3, wrap } from './core.js';
import * as L from './levels.js';
const MAX = 30, K = {}, X = v3(), Y = v3(), Z = v3(), p = v3(), n = v3(), m = new T.Matrix4(), WEARS = { riot: ['helmet', 'shield'], wreck: ['hat', 'sledge'], spit: ['sac'] };
function shape(k) { const g = L.newGeo(3); if (k === 'helmet') { g.kind(0, 0, .2, .1); for (let i = 0; i < 5; i++) { const r = [.165, .172, .155, .115, .06][i]; g.rod([0, .02 + i * .045, 0], [0, .075 + i * .045, -.004 * i], r, i === 2 ? '#e8e8e4' : '#15181f', 12); } g.box(0, .03, .15, .24, .15, .03, '#5b7a96', { b: .012, rx: -.15 }); g.box(0, .02, -.15, .22, .12, .05, '#12151b', { b: .02 }); }
  if (k === 'hat') { g.kind(0, 0, .15, .05); g.rod([0, .05, .015], [0, .068, .015], .172, '#e0a11c', 14); for (let i = 0; i < 4; i++) g.rod([0, .08 + i * .038, 0], [0, .122 + i * .038, 0], [.148, .138, .112, .07][i], '#f0b024', 12); g.box(0, .19, 0, .05, .07, .27, '#f6c040', { b: .02 }); }
  if (k === 'shield') { g.kind(0, 0, .2, .1); g.box(0, .1, 0, .56, .98, .035, '#20262f', { b: .015 }); g.box(0, .34, .02, .44, .3, .02, '#6c8ba6', { b: .008 }); g.box(0, .02, .022, .44, .12, .012, '#e8e8e4', { b: .004 }); g.box(0, -.26, .03, .5, .05, .03, '#3a424e', { b: .01 }); }
  if (k === 'sledge') { g.kind(0, 0, .5); g.rod([0, -.25, 0], [0, .78, 0], .024, '#8a6a43', 7); g.kind(0, 0, .3, .3); g.box(0, .8, 0, .34, .14, .14, '#4a4f56', { b: .025 }); g.box(.16, .8, 0, .03, .13, .13, '#9aa0a6', { b: .01 }); }
  if (k === 'sac') { g.kind(0, 0, .5); for (const [x, y, z, r, c] of [[0, -.18, .13, .15, '#93b83a'], [.11, -.13, .09, .1, '#b4d04e'], [-.11, -.15, .1, .105, '#a3c244'], [0, -.05, -.14, .09, '#8aa838']]) g.rod([x, y - r * .7, z], [x, y + r * .7, z], r, c, 9); }
  return g.done(); }
const at = (k, i) => { const q = K[k]; q.setMatrixAt(i, m); };
export function tick(scene, foes, look, w, h) { const c = {}; for (const e of foes) { const L0 = WEARS[e.kind]; if (!L0 || e.off || Math.abs(e.x - look.x) > w || Math.abs(e.z - look.z) > h) continue; const cu = e.rig.cuts ?? {}, s = e.s;
    for (const k of L0) { const i = c[k] ??= 0; if (i >= MAX) continue; if (!K[k]) { const q = K[k] = new T.InstancedMesh(shape(k), L.PM(), MAX); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; } if (K[k].parent !== scene) scene.add(K[k]);
      const hd = k === 'helmet' || k === 'hat' || k === 'sac'; if (hd ? cu.Head : k === 'shield' ? cu.L_Forearm || cu.L_UpperArm : cu.R_Forearm || cu.R_UpperArm) continue;
      const F = Z.set(Math.sin(e.yaw), 0, Math.cos(e.yaw)); if (hd) { e.rig.b.Head.getWorldPosition(p); e.rig.b.Neck.getWorldPosition(n); Y.subVectors(p, n).normalize(); if (!(Y.y > .15)) Y.y = .4; Y.normalize(); Y.lerp(n.set(0, 1, 0), .35).normalize(); p.addScaledVector(Y, (k === 'hat' ? .125 : .065) * s); }
      else if (k === 'shield') { e.rig.b.L_Hand.getWorldPosition(p); Y.set(0, 1, 0); p.addScaledVector(F, .1 * s); p.y -= .05; } else { e.rig.b.R_Hand.getWorldPosition(p); e.rig.b.R_Forearm.getWorldPosition(n); Y.subVectors(p, n).normalize(); Y.y += .75; Y.normalize(); }
      X.crossVectors(Y, F).normalize(); Z.crossVectors(X, Y).normalize(); m.makeBasis(X.multiplyScalar(s), Y.clone().multiplyScalar(s), Z.multiplyScalar(s)).setPosition(p); at(k, c[k]++); } }
  for (const k in K) { K[k].count = c[k] ?? 0; K[k].visible = K[k].count > 0; K[k].instanceMatrix.needsUpdate = true; } }
