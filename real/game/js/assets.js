// Everything is fetched here, once, with a count for the bar.
import * as T from 'three';
import { GLTFLoader } from '../lib/GLTFLoader.js';
let done = 0, all = 0, cb = () => { }; export const onProg = f => cb = f; const tick = p => { all++; return p.then(r => { done++; cb(done / all); return r; }); };
const get = u => fetch(u).then(r => { if (r.ok === false) throw new Error(u); return r; });
export const json = u => tick(get(u).then(r => r.json())), bin = u => tick(get(u).then(r => r.arrayBuffer()));
export const image = u => tick(new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u; }));
export async function tex(u, o = {}) { const t = new T.Texture(await image('t/' + u)); t.colorSpace = o.srgb ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = !!o.flip; if (o.rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? T.LinearFilter : T.LinearMipmapLinearFilter; t.anisotropy = o.an ?? 4; t.needsUpdate = true; return t; }
const gl = new GLTFLoader(); export const glb = n => bin(`m/${n}.glb`).then(b => new Promise((ok, no) => gl.parse(b, '', ok, no)));
function pixels(i, s) { if (i.data) return i.data; const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, s, s); const d = x.getImageData(0, 0, s, s).data; c.width = c.height = 0; return d; }
export async function layers(pre, n, s, srgb) { const L = await Promise.all(Array.from({ length: n }, (_, i) => image(`t/${pre}${i}.webp`))), D = new Uint8Array(s * s * 4 * n); L.forEach((i, k) => D.set(pixels(i, s), k * s * s * 4)); const t = new T.DataArrayTexture(D, s, s, n); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; }
