// The ground, worked out once. Snow, asphalt, grain and slopes are painted into a sheet that goes along with the camera; a picture only reads it.
// New ground is painted at the edge it comes in from, a strip at a time. What moves (prints, blowing snow, light, shadow) is still done live.
import * as T from 'three';
import { base, N, NG, SNOW, GRASS, TIME } from './look.js';
import { SKIN, skinOn } from './skin.js';
import { NOISE } from './props.js';
import { TRK, TC, ON } from './trail.js';
import { MIR, MIR_F } from './mirror.js';
const BL = 64, st = { on: true, k: 1, live: false, painted: 0 }; export { st as bed };
let G = null, rt = null, D = 0, NX = 48, NZ = 28, x0 = 0, z0 = 0, have = false, lvl = 0, sn = [], lite = null, W = 0, H = 0; const sc = new T.Scene(), cam = new T.Camera(), L = new Map(), uL = { value: 0 }, uB = { a: { value: null }, b: { value: null }, s: { value: new T.Vector2() } }, uR = { value: new T.Vector4() };
export const glsl = g => { G = g; };
function paint(uG) { return new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.NoBlending, glslVersion: T.GLSL3, uniforms: { ...uG, tN: N, tQ: NG, uT: TIME, uSnow: SNOW, uGrass: GRASS, tT: { value: null }, uTC: TC, uOn: { value: 0 }, tC: { value: null }, tK: { value: null }, uR },
  vertexShader: 'uniform vec4 uR;out vec2 vG;out vec3 vU;void main(){vec4 q=modelMatrix*vec4(position,1.);vG=q.xz;vec3 n=normalize(mat3(modelMatrix)*normal);vU=vec3(n.x/max(n.y,.3),q.y,n.z/max(n.y,.3));gl_Position=vec4((q.xz-uR.xy)*uR.zw*2.-1.,0.,1.);}',
  fragmentShader: `precision highp sampler2DArray;\nlayout(location=0) out vec4 o0;layout(location=1) out vec4 o1;\n${G.head.replaceAll('varying', 'in')}${NOISE}${SKIN}\n#define BAKE 1\n${G.fn}\nfloat cd(float v){v=clamp(v*.5,-1.,1.);return 128./255.+sign(v)*sqrt(abs(v))*127./255.;}\nvoid main(){vec4 diffuseColor=vec4(1.);\n${G.col.replace('if(uSnow>.02)wind=', 'if(false)wind=')}\n${G.nor.replace(/vec3 n=normalize\(vec3\((.*?),1\.3,(.*?)\)\);normal=.*$/s, 'o1.x=cd($1);o1.y=cd($2);}')}
  float r1=1.-smoothstep(.35,.62,textureGrad(tN,vG*.21+.13,gx*.21,gy*.21).r);o1.z=gRo*(.55+.40*r1)*.8;o1.w=hs*mix(.5,1.,co);o0=vec4(sqrt(clamp(diffuseColor.rgb,0.,1.)),swG);}` }); }
function light() { const m = new T.MeshLambertMaterial(); m.customProgramCacheKey = () => 'bed'; m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, MIR, { tN: N, uT: TIME, uSnow: SNOW, tT: TRK, uTC: TC, uOn: ON, uB0: uB.a, uB1: uB.b, uBS: uB.s });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;\n#if NUM_POINT_LIGHTS>0\nstruct PointLight{vec3 position;vec3 color;float distance;float decay;};uniform PointLight pointLights[NUM_POINT_LIGHTS];flat varying vec4 vPL[NUM_POINT_LIGHTS];\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz;\n#if NUM_POINT_LIGHTS>0\n{/* where the lamps stand in the world, once and not for every dot */mat4 iv=inverse(viewMatrix);for(int i=0;i<NUM_POINT_LIGHTS;i++)vPL[i]=vec4((iv*vec4(pointLights[i].position,1.)).xyz,step(.01,pointLights[i].color.r));}\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;\n#if NUM_POINT_LIGHTS>0\nflat varying vec4 vPL[NUM_POINT_LIGHTS];\n#endif\nuniform sampler2D tN,tT,uB0,uB1;uniform vec2 uTC,uBS;uniform float uOn,uT,uSnow;vec2 pr=vec2(0.);vec4 k0,k1;float dc(float v){v=(v-128./255.)*255./127.;return sign(v)*v*v*2.;}').replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n#ifdef AIR\n${MIR_F}\n#endif`).replace('#include <color_fragment>', `#include <color_fragment>
  k0=texture2D(uB0,vG*uBS);k1=texture2D(uB1,vG*uBS);{vec3 g=k0.rgb*k0.rgb;vec2 e=abs(vG-uTC);float f=max(e.x,e.y);if(uOn>.5&&f<23.5){pr=textureLod(tT,vG/48.,0.).rg*(1.-smoothstep(21.,23.5,f));if(pr.r+pr.g>.004){float hd=min(1.,k1.a*2.);if(hd*k0.a>.01){float o=smoothstep(.25,.85,pr.r)*hd*min(1.,k0.a*1.25);g=mix(g,mix(vec3(.172,.180,.208),vec3(.40,.39,.395),smoothstep(.5,1.,k1.a)),o);k0.a*=1.-o;}/* on the road a wheel goes through to the ground */g*=mix(vec3(1.),vec3(.56,.63,.77),pr.r*min(1.,k0.a*1.15));g+=pr.g*(1.-pr.r)*.03*k0.a;
  #if NUM_DIR_LIGHTS>0
  if(pr.r>.05){/* the edge of a print throws its shadow into it */vec3 sl=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;vec2 s2=sl.xz/max(sl.y,.25)*.075;s2*=min(1.,.13/max(length(s2),.001));float hi=min(textureLod(tT,(vG+s2*.45)/48.,0.).r,textureLod(tT,(vG+s2)/48.,0.).r);g*=mix(vec3(1.),vec3(.50,.58,.76),smoothstep(.08,.55,pr.r-hi)*min(1.,k0.a*1.15));}
  #endif
  g*=1.-.22*pr.r*hd*(1.-k0.a);/* a wet sole on bare asphalt */
  }}
  if(uSnow>.02&&k1.a<.45)g=mix(g,vec3(.86,.89,.96),smoothstep(.56,.74,texture2D(tN,vec2(vG.x*.022-uT*.055,vG.y*.075+uT*.012)).b)*uSnow*.13*(1.-k1.a*2.2));diffuseColor.rgb=g;}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec2 n=vec2(dc(k1.x),dc(k1.y));if(pr.r+pr.g>.004&&k0.a>.02){
  #define TH(p) dot(textureLod(tT,(p)/48.,0.).rg,vec2(-.115,.055))
  float q=.026;n-=vec2(TH(vG+vec2(q,0.))-TH(vG-vec2(q,0.)),TH(vG+vec2(0.,q))-TH(vG-vec2(0.,q)))/(2.*q)*k0.a*1.5*(1.-smoothstep(20.,23.,length(vG-uTC)));}normal=normalize((viewMatrix*vec4(normalize(vec3(n.x,1.3,n.y)),0.)).xyz);}`).replace('#include <opaque_fragment>', `
  #ifdef AIR
  {/* damp asphalt by lamplight. One walk over the lamps gives the dull shine and the long soft stripe under each of them; signs and windows come from the small picture of the town, well blurred */
  float wet=uMK.x>0.&&k1.w>.2&&k0.a<.7&&aC.b<.45?(1.-smoothstep(.12,.45,aC.b))*(1.-min(1.,k0.a*1.3))*smoothstep(.2,.4,k1.w)*mix(1.,.6,smoothstep(.6,.8,k1.w))*uMK.x:0.;
  if(k1.z>.004||wet>.03){vec4 wn=texture2D(tN,vG*.13+.6);vec3 sh=vec3(0.),st=vec3(0.),G0=vec3(vG.x,0.,vG.y),V=normalize(cameraPosition-G0),Nw=normalize((vec4(normal,0.)*viewMatrix).xyz);float wv=.80+.34*smoothstep(.30,.70,wn.r);vec2 wb=(wn.ra-.5)*vec2(.05,.10);
  #if NUM_POINT_LIGHTS>0
  #pragma unroll_loop_start
  for(int i=0;i<NUM_POINT_LIGHTS;i++){if(vPL[i].w>0.){vec3 l=vPL[i].xyz-G0;float D=dot(l,l);if(D<240.){vec3 K=l*inversesqrt(D)+V;float nh=max(dot(Nw,K),0.);nh*=nh/dot(K,K);/* the square already */float n2=nh*nh;n2*=n2;float n3=n2*n2;n3*=n3;float E=n3*.14+n2*.075;E*=k1.z*1.25/(D+2.);
  vec2 q=K.xz/K.y+wb;float e=q.x*q.x*190.+q.y*q.y*9.;if(e<5.){float a=exp(-e);E+=(a*.17+a*a*a*.15)*wet*wv/(D+8.);}sh+=pointLights[i].color*E;}}}
  #pragma unroll_loop_end
  #endif
  if(wet>.03)st=mirL(vG,(wn.ra-.5)*.6)*.45;
  outgoingLight+=sh+st*wet*wv*.5;}
  if(uMK.x>0.&&k1.w>.2&&k0.a<.6&&aC.b>.20){/* melted and frozen again: by day the road is a mirror here. Few and large, on the asphalt, none on the pavement */float w1=texture2D(tN,vG*.0205+.21).a;if(w1*.70+.27>uMK.y){vec4 w2=texture2D(tN,vG*.11+.4);float w=smoothstep(uMK.y,uMK.y+.05,w1*.70+w2.r*.20+(k1.z-.6)*.16)*(1.-min(1.,k0.a*1.6))*(1.-smoothstep(.62,.80,k1.w))*smoothstep(.3,.45,k1.w)*smoothstep(.20,.45,aC.b);if(w>.01){vec3 d=normalize(vec3(vG.x,0.,vG.y)-cameraPosition),e=mirG(vG,vec2(dc(k1.x),dc(k1.y))*.10+(w2.ra-.5)*.25,d);float el=dot(e,vec3(.3,.59,.11));outgoingLight=outgoingLight*(1.-w*uMK.x*(.14+.50*aC.b))+mix(vec3(el),e,.66)*w*uMK.x*uMK.z;}}}}
  #endif
  #ifdef AIR
  {/* amber light beside blue night made the snow pink, and close under a lamp it was only white: both are held back on the ground */
  vec3 oL=outgoingLight;float mg=oL.r>oL.b?mix(oL.b,oL.r,.37):mix(oL.r,oL.b,.34);outgoingLight.g=max(oL.g,mg);float Lm=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight*=mix(1.,1./(1.+max(0.,Lm-.34)*1.35),min(1.,k0.a*1.2)*(1.-smoothstep(.2,.5,aC.b)));}
  #endif
  #include <opaque_fragment>`); }; return m; }
// a tile of the city has come, or is gone. wet: open water moves, that stays live
export function came(key, ms, uG, wet, hw, cx, cz) { gone(key); const m = paint(uG); skinOn(m); const c = ms.map((q, i) => { const e = new T.Mesh(q.geometry, m); q.updateWorldMatrix(true, false); e.matrixAutoUpdate = false; e.matrix.copy(q.matrixWorld); e.matrixWorldAutoUpdate = false; e.matrixWorld.copy(q.matrixWorld); e.frustumCulled = false; e.renderOrder = i; sc.add(e); return e; }); L.set(key, { ms, c, m, wet, full: ms[0].material, x0: cx - hw, x1: cx + hw, z0: cz - hw, z1: cz + hw, fresh: true }); }
export function gone(key) { const t = L.get(key); if (!t) return; for (const e of t.c) e.removeFromParent(); t.m.dispose(); L.delete(key); }
export function forget() { have = false; }
function room() { const w = NX * BL, h = NZ * BL; if (rt && rt.width === w && rt.height === h) return; rt?.dispose(); W = w; H = h; rt = new T.WebGLRenderTarget(w, h, { count: 2, depthBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }); rt.scissorTest = true; uB.a.value = rt.textures[0]; uB.b.value = rt.textures[1]; have = false; }
const mod = (a, n) => ((a % n) + n) % n;
// blocks bx..bx+nx, bz..bz+nz of the world, wherever they lie on the sheet
function put(r, bx, bz, nx, nz) { if (nx <= 0 || nz <= 0) return; const u = mod(bx, NX), v = mod(bz, NZ), a = Math.min(nx, NX - u), b = Math.min(nz, NZ - v), m = BL / D; for (const [i, w, p] of [[bx, a, u], [bx + a, nx - a, 0]]) for (const [j, h, q] of [[bz, b, v], [bz + b, nz - b, 0]]) { if (w <= 0 || h <= 0) continue; const X = i * m, Z = j * m, w1 = w * m, h1 = h * m; let any = false; for (const t of L.values()) { const s = t.x1 > X && t.x0 < X + w1 && t.z1 > Z && t.z0 < Z + h1; for (const e of t.c) e.visible = s; any ||= s; } if (!any) continue; uR.value.set(X, Z, 1 / w1, 1 / h1); rt.viewport.set(p * BL, q * BL, w * BL, h * BL); rt.scissor.copy(rt.viewport); r.setRenderTarget(rt); r.render(sc, cam); st.painted += w * h; } for (let i = 0; i < nx; i++) sn[mod(bx + i, NX)] = nz === NZ ? SNOW.value + GRASS.value : sn[mod(bx + i, NX)]; }
const P = new T.Vector3(), box = [0, 0, 0, 0]; function foot(c) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.set(x, y, .5).unproject(c).sub(c.position); if (P.y > -.02) return null; const t = -c.position.y / P.y, X = c.position.x + P.x * t, Z = c.position.z + P.z * t; a = Math.min(a, X); b = Math.max(b, X); d = Math.min(d, Z); e = Math.max(e, Z); } box[0] = a; box[1] = b; box[2] = d; box[3] = e; return box; }
const WIDE = [40, 66];
// once a picture, before anything is drawn
export function update(r, c) { const big = st.k > 0 ? 48 : 32; if (big !== NX) { NX = big; NZ = big === 48 ? 28 : 19; D = 0; have = false; } const f = st.on && L.size ? foot(c) : null; let l = -1; if (f) for (let i = 0; i < WIDE.length; i++) { const m = WIDE[i] / NX, k = i === lvl ? 1 : .94; if (f[1] - f[0] < (NX - 2) * m * k && f[3] - f[2] < (NZ - 2) * m * k) { l = i; break; } }
  st.live = l >= 0; uL.value = l >= 0 ? 1 : 0; if (l >= 0) { room(); lite ??= light(); const d = W / WIDE[l]; if (d !== D) { D = d; lvl = l; have = false; uB.s.value.set(D / W, D / H); } const m = BL / D, x = Math.round((f[0] + f[1]) / 2 / m - NX / 2), z = Math.round((f[2] + f[3]) / 2 / m - NZ / 2), was = r.getRenderTarget(), ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; const s = SNOW.value + GRASS.value;
    if (!have || Math.abs(x - x0) >= NX || Math.abs(z - z0) >= NZ) { put(r, x, z, NX, NZ); have = true; }
    else { const dx = x - x0, dz = z - z0; if (dz) { const n = Math.abs(dz); put(r, x0, dz > 0 ? z0 + NZ : z, NX, n); } if (dx) { const n = Math.abs(dx); put(r, dx > 0 ? x0 + NX : x, z, n, NZ); }
      for (const t of L.values()) if (t.fresh) { const a = Math.max(x, Math.floor(t.x0 / m)), b = Math.min(x + NX, Math.ceil(t.x1 / m)), e = Math.max(z, Math.floor(t.z0 / m)), g = Math.min(z + NZ, Math.ceil(t.z1 / m)); put(r, a, e, b - a, g - e); }
      let n = 0, w = 0, wi = -1; for (let i = 0; i < NX; i++) { const q = Math.abs((sn[mod(x + i, NX)] ?? -9) - s); if (q > w) { w = q; wi = i; } } if (w > .3) put(r, x, z, NX, NZ); else if (w > .005) for (let i = 0; i < NX && n < (w > .05 ? 4 : 1); i++) { const j = (wi + i) % NX; if (Math.abs((sn[mod(x + j, NX)] ?? -9) - s) > .005) { put(r, x + j, z, 1, NZ); n++; } } }
    x0 = x; z0 = z; for (const t of L.values()) t.fresh = false; r.setRenderTarget(was); r.autoClear = ac; r.shadowMap.autoUpdate = sh; }
  for (const t of L.values()) { const m = l >= 0 && !(t.wet && SNOW.value < .755) ? lite : t.full; if (t.ms[0].material !== m) for (const q of t.ms) q.material = m; } }
export const sheet = { ...uB, l: uL };
