// What stands still throws the same shadow in every picture. It is drawn once, kept, and laid under the shadows of whoever moves.
import * as T from 'three';
const st = { on: true, drawn: 0 }; export { st as shade };
const STILL = new Set(), nul = new T.OrthographicCamera(-.01, .01, .01, -.01, 0, .01), off = [], cast = []; nul.position.set(0, -9e3, 0); nul.lookAt(0, -1e4, 0.001); nul.updateMatrixWorld();
let rt = null, tiny = null, ok = false, want = true, t = 9, clr = null, R = null, live = null, all = true, d0 = new T.Vector3(9, 9, 9), c0 = new T.Vector3(1e9, 0, 0);
// a mesh that never moves; the caller says so
export const still = m => { STILL.add(m); m.castShadow = all; want = true; };
export const drop = g => g.traverse(m => STILL.delete(m));
export const again = () => { want = true; };
const every = v => { if (all === v) return; all = v; for (const m of STILL) m.castShadow = v; };
function init(r, sun) { R = r; const s = sun.shadow.mapSize.x; rt?.depthTexture.dispose(); rt?.dispose(); rt = sun.shadow.map.clone(); rt.depthTexture = new T.DepthTexture(s, s, sun.shadow.map.depthTexture.type); rt.depthTexture.compareFunction = sun.shadow.map.depthTexture.compareFunction; tiny ??= new T.WebGLRenderTarget(1, 1, { depthBuffer: false }); ok = false;
  if (!clr) { clr = r.clear; r.clear = function (...a) { if (ok && live && !all && r.getRenderTarget() === live) { const gl = r.getContext(), a0 = r.properties.get(rt).__webglFramebuffer, b0 = r.properties.get(live).__webglFramebuffer, n = rt.width; if (a0 && b0) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a0); gl.blitFramebuffer(0, 0, n, n, 0, 0, n, n, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b0); return; } } return clr.apply(this, a); }; } }
/* once a picture. dir: where the sun is; c: the middle of what is seen; torch: the lamp in his hand draws its own shadow now, that needs everything */
export function update(r, scene, sun, dir, c, dt, torch) { const on = st.on && STILL.size > 0 && sun.intensity > .02; if (!on) { every(true); ok = false; live = null; sun.target.position.copy(c); sun.position.copy(c).addScaledVector(dir, 42); return; }
  if (!rt || rt.width !== sun.shadow.mapSize.x) init(r, sun); t += dt; if (st.redo) ok = st.redo = false; const moved = c0.x !== c.x || c0.z !== c.z; if (moved || !ok || want && t > .12 || t > .5) { c0.copy(c); d0.copy(dir); t = 0; want = false; sun.target.position.copy(c0); sun.position.copy(c0).addScaledVector(d0, 42); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    live = null; every(true); off.length = cast.length = 0; for (const o of scene.children) { if (o.isLight || !o.visible) continue; if (o.userData.tile) { for (const m of o.children) if (!STILL.has(m) && m.visible) { m.visible = false; off.push(m); } } else if (!STILL.has(o)) { o.visible = false; off.push(o); } }
    const s = sun.shadow, m = s.map, au = s.autoUpdate, lamps = scene.children.filter(o => o.isLight && o !== sun && o.castShadow), la = lamps.map(l => l.shadow.autoUpdate), was = r.getRenderTarget(), bg = scene.background; for (const l of lamps) l.shadow.autoUpdate = false; s.map = rt; s.autoUpdate = true; scene.background = null; r.setRenderTarget(tiny); r.render(scene, nul); scene.background = bg; s.map = m; s.autoUpdate = au; lamps.forEach((l, i) => { l.shadow.autoUpdate = la[i]; }); r.setRenderTarget(was); for (const o of off) o.visible = true; ok = true; st.drawn++; s.needsUpdate = true; /* what moves has to follow at once */ }
  live = sun.shadow.map; every(!!torch); }
export const rest = () => { live = null; ok = false; };
