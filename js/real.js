// Real models. Every map part gathers the ones that stand in it and sends them out as one piece, all wearing the same sheet of pictures.
import { T, typed } from './core.js';
import { base, N, GLOW, SNOW } from './look.js';
const b64 = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
export const REAL = {}, SHEETS = ['real_cars', 'real_things', 'real_big', 'real_arms', 'real_home'], mat = {}, tex = {};
const tl = new T.TextureLoader(), C = new T.Color(), O = new T.Object3D(), M = new T.Matrix4(), Q = new T.Matrix3(), V = new T.Vector3();
export async function loadReal() { await Promise.all(SHEETS.map(async s => { const [J, t] = await Promise.all([fetch(`d/${s}.json`).then(r => r.json()), typed(`t/${s}.webp`, 'image/webp').then(u => tl.loadAsync(u))]); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; tex[s] = t; mat[s] = realMat(t);
  for (const n in J) { const o = J[n]; REAL[n] = { sheet: s, n: o.n, b: o.b, s: o.s, p: new Int16Array(b64(o.p)), q: new Int8Array(b64(o.q)), u: new Uint16Array(b64(o.u)), a: new Uint8Array(b64(o.a)), c: new Uint8Array(b64(o.c)), i: new Uint16Array(b64(o.i)) }; } })); }
/* k: what it is (0 plain, 1 paint, 2 glass, 3 front lamp, 4 rear lamp), how open to the sky, lamps on, how much snow */
function realMat(map, loc) { const m = new T.MeshLambertMaterial({ map, vertexColors: true }); m.onBeforeCompile = s => { base(s); s.uniforms.uSnow = SNOW; s.uniforms.uGlow = GLOW; s.uniforms.tN = N;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 k;varying vec4 vK;varying vec3 vW;varying vec3 vWn;').replace('#include <project_vertex>', `#include <project_vertex>\nvK=vec4(k.x,k.y/255.,k.z,k.w/128.);{vec4 q=vec4(transformed,1.);vec3 n=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;n=mat3(instanceMatrix)*n;\n#endif\nvW=(modelMatrix*q).xyz;vWn=normalize(mat3(modelMatrix)*n);}`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSnow,uGlow;uniform sampler2D tN;varying vec4 vK;varying vec3 vW;varying vec3 vWn;float gls,dm=0.;
#ifdef DENT
/* broken glass: cells with a bright rim, some of them fallen out. x: rim, y: which cell */
vec2 shard(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),h=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5453),r=g+h-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h.x;}else b=min(b,d);}return vec2(sqrt(b)-sqrt(a),id);}
#endif`).replace('#include <color_fragment>', `#include <color_fragment>
  float paint=step(.5,vK.x)*step(vK.x,1.5),glass=step(1.5,vK.x)*step(vK.x,2.5),lampF=step(2.5,vK.x)*step(vK.x,3.5),lampR=step(3.5,vK.x);vec3 raw=diffuseColor.rgb;{vec3 a=abs(vWn);vec2 uv=a.y>a.x&&a.y>a.z?vW.xz:a.x>a.z?vW.zy:vW.xy;vec4 t=texture2D(tN,uv*.31);float n=t.r;vec3 b=raw;
  float dirt=smoothstep(.42,.72,texture2D(tN,uv*.13+.4).r*.6+t.a*.4+(1.-smoothstep(0.,.7,vW.y))*.22);b*=.90+.2*n;b=mix(b,vec3(.17,.155,.14)*(.6+dot(raw,vec3(.33))),dirt*(paint*.45+glass*.12+.16));b*=mix(.52,1.16,vK.y);
  vec4 f1=texture2D(tN,vW.xz*.93+vW.y*.27);float sm=smoothstep(.40,.70,vK.y)*step(.01,vK.w)*uSnow,sq=vWn.y*.86+(texture2D(tN,vW.xz*.17+vW.y*.09).r-.5)*.52+(f1.r-.5)*.36+(f1.a-.5)*.14-.27+vK.w*.18,sn=smoothstep(.46,.62,sq)*step(.30,vWn.y)*sm;b*=1.-.32*smoothstep(.34,.50,sq)*(1.-sn)*step(.3,vWn.y)*sm;sn=max(sn,glass*uSnow*.42*smoothstep(.45,.7,t.a)*step(.2,vWn.y));
  #ifdef DENT
  sn*=1.-smoothstep(.05,.45,(1.-vColor.a)+(t.r-.5)*.25*step(vColor.a,.985));
  #endif
  b=mix(b,vec3(.80,.845,.93)*(.93+.11*t.g)*mix(.88,1.,smoothstep(.53,.70,sq)),sn);gls=(1.-sn)*(glass+paint*.34*(1.-dirt*.7)+(lampF+lampR)*.5+.05);
  /* what a crash did to it: paint off the folds, bare metal, scratches; glass in pieces */
  #ifdef DENT
  dm=1.-vColor.a;if(dm>.015){vec4 d1=texture2D(tN,uv*1.9+.1),d2=texture2D(tN,uv*vec2(.55,5.2)+.6);
  if(glass>.5){vec2 v=shard(uv*mix(4.5,8.,dm)+d1.rg*.8);float fw=fwidth(uv.x)*9.,rim=1.-smoothstep(.015,.045+fw,v.x);vec3 gc=mix(raw*.8+.02,vec3(.50,.57,.62)*(.62+.45*v.y),dm*.62);gc=mix(gc,vec3(.80,.86,.90),rim*min(1.,dm*2.4)*.75);float hole=smoothstep(.70,.74,dm*(.72+.55*texture2D(tN,uv*.45+.2).r)+(v.y-.5)*.16);b=mix(gc,vec3(.010,.011,.013),hole);gls=mix(gls,.25,dm)*(1.-hole);}
  else if(lampF+lampR>.5){b=mix(vec3(.02),vec3(.35,.37,.40),step(.62,d1.r))*(.5+d1.g);gls*=.4;}
  else{float q=dm*1.10-(d1.r*.44+d1.a*.24+d2.b*.46),ch=smoothstep(-.02,.09,q),ed=smoothstep(-.16,-.02,q)*(1.-ch),sc=smoothstep(.56,.66,d2.b*.7+d1.g*.3)*smoothstep(.04,.3,dm);vec3 mt=mix(vec3(.13,.125,.125),vec3(.46,.47,.49),d2.b*.75+d1.g*.35-.15);mt=mix(mt,vec3(.20,.095,.045),smoothstep(.58,.74,d1.a)*.55);
  b=mix(b,raw*(.55+.5*d1.r),smoothstep(.06,.4,dm)*(1.-dirt*.5));b=mix(b,vec3(.33,.32,.31)*(.6+.6*d1.g),ed*.75);b=mix(b,mt,max(ch,sc*.6));b*=1.-.45*dm*smoothstep(.62,.35,d1.r);gls=mix(gls,.30,max(ch,sc*.5));}}
  #endif
  diffuseColor.rgb=b;}`)
  .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
\n#ifdef DENT\n/* creased sheet metal has facets */if(dm>.03){vec3 nf=normalize(cross(dFdx(-vViewPosition),dFdy(-vViewPosition)));normal=normalize(mix(normal,nf,smoothstep(.03,.35,dm)*.8));}\n#endif`)
  .replace('#include <emissivemap_fragment>', `{float on=vK.z*(lampF+lampR);totalEmissiveRadiance+=on*mix(vec3(1.5,1.2,.75),vec3(1.7,.10,.05),lampR)*(.25+raw);}`)
  .replace('#include <opaque_fragment>', `{vec3 vd=normalize(vViewPosition);float fr=pow(1.-max(dot(normal,vd),0.),3.);vec3 rw=reflect(-normalize(cameraPosition-vW),normalize(vWn));vec3 sk=mix(vec3(.05,.055,.065),vec3(.30,.38,.52),smoothstep(-.1,.9,rw.y))*(.7+.6*texture2D(tN,rw.xz*.35).r);vec3 sh=sk*(.16+fr*.55);
    #ifdef AIR
    if(gls>.12){vec3 vw=normalize(vW-cameraPosition),nw=normalize((vec4(normal,0.)*viewMatrix).xyz);vec3 e=envC(reflect(vw,nw),mix(.22,.85,uSnow));sh+=e*(glass*.20+paint*.10+fr*.75);
    #if NUM_DIR_LIGHTS>0
    {float ls=dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33))*dot(directionalLights[0].color,vec3(.33))*RECIPROCAL_PI*max(dot(normal,directionalLights[0].direction),.05),1e-4),hd=max(dot(normal,normalize(directionalLights[0].direction+vd)),0.);sh+=directionalLights[0].color*(pow(hd,240.)*.9+pow(hd,28.)*.045)*clamp(ls,0.,1.);}
    #endif
    }
    #endif
    #if NUM_POINT_LIGHTS>0
    for(int i=0;i<NUM_POINT_LIGHTS;i++){vec3 l=pointLights[i].position+vViewPosition;float d=length(l);vec3 H=normalize(l/d+vd);sh+=pointLights[i].color*pow(max(dot(normal,H),0.),60.)/(d*d+2.)*.45;}
    #endif
    outgoingLight+=sh*gls*.8;}\n#include <opaque_fragment>`); }; if (loc) { m.defines = { ...(m.defines ?? {}), DENT: 1 }; const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('varying vec3 vWn;', 'varying vec3 vWn;varying vec3 vLn;varying vec3 vR;').replace('vW=(modelMatrix*q).xyz;', 'vR=(modelMatrix*q).xyz;vW=q.xyz;vLn=n;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vWn;', 'varying vec3 vWn;varying vec3 vLn;varying vec3 vR;').replace('vec3 a=abs(vWn)', 'vec3 a=abs(vLn)').replace('cameraPosition-vW', 'cameraPosition-vR').replace('vW-cameraPosition', 'vR-cameraPosition'); }; } m.customProgramCacheKey = () => 'real' + (loc ? 1 : 0); m.userData.mk = 'real'; return m; }
/* for what drives about: dirt and snow stay where they are on it */
export const moving = m => m.userData.loc ??= realMat(m.map, 1);
/* one bag for each sheet */
export class Bag { constructor() { this.L = {}; }
  add(n, x, y, z, ry = 0, o = {}) { const r = REAL[n]; if (!r) return console.error('no model ' + n); O.position.set(x, y, z); O.rotation.set(o.rx ?? 0, ry, o.rz ?? 0, 'YXZ'); O.scale.setScalar(o.s ?? 1); if (o.sy) O.scale.y *= o.sy; if (o.sx) O.scale.x *= o.sx; O.updateMatrix(); (this.L[r.sheet] ??= []).push({ n, x, z, r, m: O.matrix.clone(), c: o.c, all: o.all, on: o.on ? 1 : 0, sn: o.sn ?? 1 }); return this; }
  done() { const out = []; for (const s in this.L) { const L = this.L[s]; let n = 0, ni = 0; for (const q of L) { n += q.r.n; ni += q.r.i.length; } const p = new Float32Array(n * 3), nn = new Int8Array(n * 4), u = new Uint16Array(n * 2), c = new Uint8Array(n * 4), k = new Uint8Array(n * 4), ix = new Uint32Array(ni); let o = 0, j = 0;
      for (const q of L) { const { r, m, c: tint, all, on, sn } = q; q.v0 = o; q.v1 = o + r.n; M.copy(m); Q.getNormalMatrix(m); const S = r.s / 32767; C.set(tint ?? '#ffffff'); const R = Math.min(255, C.r * 255), G = Math.min(255, C.g * 255), B = Math.min(255, C.b * 255); for (let i = 0; i < r.n; i++) { const v = o + i; V.set(r.p[i * 3] * S, r.p[i * 3 + 1] * S, r.p[i * 3 + 2] * S).applyMatrix4(M); p[v * 3] = V.x; p[v * 3 + 1] = V.y; p[v * 3 + 2] = V.z; V.set(r.q[i * 3], r.q[i * 3 + 1], r.q[i * 3 + 2]).applyMatrix3(Q).normalize(); nn[v * 4] = V.x * 127; nn[v * 4 + 1] = V.y * 127; nn[v * 4 + 2] = V.z * 127; u[v * 2] = r.u[i * 2]; u[v * 2 + 1] = r.u[i * 2 + 1]; const t = tint && (all || r.c[i] === 1); c[v * 4] = t ? R : 255; c[v * 4 + 1] = t ? G : 255; c[v * 4 + 2] = t ? B : 255; c[v * 4 + 3] = 255; k[v * 4] = r.c[i]; k[v * 4 + 1] = r.a[i]; k[v * 4 + 2] = on; k[v * 4 + 3] = sn * 128; } for (let i = 0; i < r.i.length; i++) ix[j++] = o + r.i[i]; o += r.n; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 4, true)); g.setAttribute('uv', new T.BufferAttribute(u, 2, true)); g.setAttribute('color', new T.BufferAttribute(c, 4, true)); g.setAttribute('k', new T.BufferAttribute(k, 4)); g.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(ix) : ix, 1)); for (const q of L) { q.g = g; q.m = q.r = null; } out.push([g, mat[s]]); } return out; } }
export const single = (n, o) => new Bag().add(n, 0, 0, 0, 0, o).done()[0];
