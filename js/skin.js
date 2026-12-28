// Photographs of real surfaces, one sheet with all of them: brick, planks, slabs, asphalt. Everything built out of boxes and the ground wear them.
import { T, typed } from './core.js';
export const NK = 18, SK = { c: { value: null }, n: { value: null } };
// how many metres one picture covers
const SIZE = [2.4, 2.4, 3.6, 2.2, 2.4, 2.6, 3.2, 4.4, 5, 5.5, 4, 4.5, 4.2, 5, 1.7, 1.9, 2.6, 4.2];
export const SKIN = `uniform highp sampler2DArray tC,tK;const float SZ[${NK}]=float[${NK}](${SIZE.map(q => (1 / q).toFixed(4)).join(',')});`;
export const skinOn = s => { s.uniforms.tC = SK.c; s.uniforms.tK = SK.n; };
async function sheet(u, srgb) { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; typed(u, 'image/webp').then(q => i.src = q); }), S = 512, n = im.naturalHeight / S, d = new Uint8Array(S * S * 4 * n), c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < n; i++) { x.drawImage(im, 0, i * S, S, S, 0, 0, S, S); d.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); } c.width = 0; const t = new T.DataArrayTexture(d, S, S, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t; }
export async function loadSkin() { [SK.c.value, SK.n.value] = await Promise.all([sheet('t/w_c.webp', true), sheet('t/w_n.webp', false)]); }
