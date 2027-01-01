// Light and matter: one patch over three's standard material, shared by all that is seen.
import * as T from 'three';
export const U = { uDay: { value: null }, uNgt: { value: null }, uSm: { value: null }, uN: { value: 0 }, uNo: { value: null }, uA: { value: null }, uB: { value: null }, uT: { value: 0 }, uRef: { value: null }, uRefOn: { value: 1 }, uRes: { value: new T.Vector2(1, 1) }, uTrail: { value: null },
  uLamp: { value: Array.from({ length: 7 }, () => new T.Vector4(0, -99, 0, 0)) }, uFl: { value: new T.Vector4(0, -99, 0, 0) }, uTo: { value: new T.Vector4(0, -99, 0, 0) }, uTd: { value: new T.Vector3(0, 0, 1) }, uPo: { value: [new T.Vector4(0, -99, 0, 0), new T.Vector4(0, -99, 0, 0)] }, uSun: { value: new T.Vector3(0, 1, 0) }, uSunK: { value: 1 }, uEye: { value: new T.Vector3() }, uSky: { value: null }, uFogD: { value: new T.Color() }, uFogS: { value: new T.Color() }, uSnow: { value: 1 }, uTop: { value: 0 }, uLk: { value: 0 }, uHp: { value: [0, 1, 2].map(() => new T.Vector4(0, -99, 0, 0)) }, uHd: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 1, .7)) }, uInD: { value: null }, uInN: { value: null }, uTsh: { value: 0 }, uRm: { value: [0, 1, 2].map(() => new T.Vector4(1e4, 1e4, 0, 1)) }, uFm: { value: [0, 1, 2].map(() => new T.Vector4()) }, uFk: { value: 1 }, uCut: { value: new T.Vector4(0, 0, 99, 99) }, uCutP: { value: new T.Vector4(-99, 0, 0, 99) }, uPl: { value: new T.Vector3() }, uOut: { value: 1 }, uBm: { value: null }, uBv: { value: new T.Matrix4() }, uBk: { value: new T.Vector4(0, 0, 0, 1) } };
const HEAD = `
uniform sampler2D uDay,uNgt,uSm,uNo,uRef,uTrail;uniform float uN,uT,uTop,uLk,uRefOn,uSunK,uSnow;uniform vec2 uRes;uniform vec4 uLamp[7],uFl,uTo,uPo[2],uHp[3],uHd[3];uniform sampler2D uInD,uInN;uniform vec4 uRm[3],uFm[3];uniform float uFk,uTsh;float tSh=1.;uniform vec3 uTd;varying vec3 vLp;
#ifdef INDOOR
float gIn=1.;
#else
float gIn=0.;
#endif
#ifdef BAKED
varying vec3 vLd,vLg;
#endif
uniform vec3 uSun,uEye,uFogD,uFogS;
uniform float uOut;uniform highp sampler2D uBm;uniform mat4 uBv;uniform vec4 uBk;
#ifdef CUT
uniform vec4 uCut,uCutP;uniform vec3 uPl;
#endif
uniform highp sampler2DArray uA,uB;varying vec3 vWp;varying vec3 vWn;
#ifdef STAT
varying vec2 vLm;varying vec3 vCo;varying vec4 vKi;varying vec2 vU;
#endif
vec3 gLm;float gSun=1.,gWet=0.,gSnow=0.,gOcc=1.;
vec4 no(vec2 p){return texture2D(uNo,p);}
// the baked light. day: rgb = sky and bounce, a = where the sun falls. night: lamps, windows, headlights
vec3 lmAt(vec2 uv,out float sun){vec4 d=texture2D(uDay,uv);vec3 n=texture2D(uNgt,uv).rgb;sun=texture2D(uSm,uv).r;vec3 q=n*n*n*NGTK;float l=dot(q,vec3(.3,.55,.15));q=mix(q,vec3(l),.55)*mix(vec3(.38,.58,1.25),vec3(1.30,.74,.34),smoothstep(.03,.55,l));return mix(d.rgb*d.rgb*DAYK,q*mix(.55,.44,smoothstep(.1,1.,l))/(1.+.75*max(0.,l-.15)),uN);}
// what stands before the nearest car's lights throws its shadow down the road
float bmSh(vec3 p,vec3 n){if(uBk.x<.5)return 1.;vec4 c=uBv*vec4(p+n*.03,1.);if(c.w<.2)return 1.;vec3 q=c.xyz/c.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float s=0.,w=c.w;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,i%2==0?-1.:1.);float z=texture2D(uBm,q.xy+o*(.0011+.0035/w)).r*2.-1.;float l=2.*uBk.y*uBk.z/(uBk.z+uBk.y-z*(uBk.z-uBk.y));s+=step(w-.05-.012*w,l);}return s*.2;}
vec2 gUv(vec3 p){return vec2(clamp((p.z+64.)/128.,.001,.999),clamp((p.x+12.)/24.,.004,.996)*.375);}
// inside the shops: their own light
vec3 inAt(vec2 uv){vec3 d=texture2D(uInD,uv).rgb,n=texture2D(uInN,uv).rgb;return mix(d*d,n*n,uN);}
float fk(float z){return z>20.?mix(1.,uFk,uN):mix(z>-4.?1.9:.42,.022,uN);}
vec3 roomAt(vec3 p){vec3 l=vec3(0.);for(int i=0;i<3;i++){vec4 r=uRm[i];if(p.z<r.x-.4||p.z>r.y+.4)continue;float w=r.z-p.x;gIn=smoothstep(.05,.75,w);if(gIn<=0.)continue;vec2 q=vec2((r.y-p.z)/(r.y-r.x),(w-.395)/(r.w-.395));vec2 e=vec2(.6/(r.y-r.x),.6/r.w);
 for(int k=0;k<4;k++){vec2 o=vec2(k<2?-1.:1.,k==0||k==2?-1.:1.);l+=inAt(uFm[i].xy+uFm[i].zw*clamp(q+o*e,.02,.98))*.25;}}return l*fk(p.z);}
vec3 bump(vec3 N,vec3 T1,vec3 B1,vec2 xy,float k){return normalize(N+(T1*xy.x+B1*xy.y)*k);}
`;
const DEF = { DAYK: '3.2', NGTK: '14.' };
// what each kind of thing looks like up close. diffuse, rough, metal and the normal are set here
const BODY = {
  wall: `{float L=vKi.x;vec3 nn=normalize(vWn);vec4 a=texture(uA,vec3(vU,L)),b=texture(uB,vec3(vU,L));vec3 c=a.rgb;
    float big=no(vWp.xy*.043+vWp.z*.043).r,sm=no(vec2(vWp.x+vWp.z,vWp.y*.35)*.21).g;
    if(L<7.5){float grime=smoothstep(.35,1.,sm)*.28+smoothstep(1.6,.15,vWp.y)*.35*big;c*=1.-grime;c*=.86+.28*big;}
    diffuseColor.rgb=c*vCo;rough=clamp(b.b*mix(.55,1.15,vKi.y),.12,1.);if(L>7.5)rough=clamp(vKi.y*(.6+.6*b.b),.15,1.);
    vec3 T1=normalize(abs(nn.y)>.9?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),nn)),B1=normalize(cross(nn,T1));Nw=bump(nn,T1,B1,(b.xy*2.-1.),L>7.5?.35:1.1);
    // snow blown against the ledges and the rough of the wall
    float h=no(vWp.xz*.33+vWp.yy*.2).r*.6+no(vWp.xz*1.7+vWp.y).g*.4;gSnow=smoothstep(.55,.8,nn.y+(h-.5)*.5)+smoothstep(.72,.95,h+.25*Nw.y)*.35*smoothstep(1.3,.0,vWp.y)*float(L<7.5);gSnow=min(1.,gSnow*uSnow);}`,
  snow: `{vec3 nn=normalize(vWn);vec2 p=vWp.xz+vWp.yy*.3;vec4 b1=texture(uB,vec3(p/1.9,11.)),b2=texture(uB,vec3(p.yx/.53+.3,11.));vec3 a=texture(uA,vec3(p/1.9,11.)).rgb;float st=smoothstep(.38,.72,max(abs(nn.x),abs(nn.z)));if(st>.01){vec2 pv=abs(nn.x)>abs(nn.z)?vec2(vWp.z,vWp.y*1.15):vec2(vWp.x,vWp.y*1.15);b1=mix(b1,texture(uB,vec3(pv/1.9+.4,11.)),st);b2=mix(b2,texture(uB,vec3(pv/.53,11.)),st);a=mix(a,texture(uA,vec3(pv/1.9+.4,11.)).rgb,st);}float f=no(p*2.9).b;
    float dirt=0.;
    #ifdef GROUND
    float road=smoothstep(6.3,5.0,abs(vWp.x));dirt=road*(.25+.55*no(p*.9).g)*.55;
    vec2 tu=vec2((vWp.z+64.)/128.,(vWp.x+12.)/24.);float t0=texture2D(uTrail,tu).r,tx=texture2D(uTrail,tu+vec2(0.,1.5/768.)).r-texture2D(uTrail,tu-vec2(0.,1.5/768.)).r,tz=texture2D(uTrail,tu+vec2(1.5/4096.,0.)).r-texture2D(uTrail,tu-vec2(1.5/4096.,0.)).r;nn=normalize(nn+vec3(tx,0.,tz)*1.5);
    dirt+=t0*.16;float bl=texture2D(uTrail,tu).g;
    #else
    float bl=0.;
    #endif
    diffuseColor.rgb=mix(vec3(.80,.845,.90)*(.86+.20*a.g),vec3(.30,.30,.32),dirt);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.012,.012),bl*.9);rough=.78+.15*b1.b;Nw=bump(nn,normalize(cross(vec3(0.,0.,1.),nn)+1e-4),vec3(0.,0.,1.),(b1.xy*2.-1.)*.62+(b2.xy*2.-1.)*.30+(vec2(f,no(p*2.9+.37).b)-.5)*.10,1.);
    if(vKi.x>9.5&&vKi.x<10.5){diffuseColor.rgb=vec3(.42,.52,.62);rough=.08;Nw=nn;gWet=.6;}else gSnow=-1.;}`,
  road: `{vec2 p=vWp.xz;vec4 a=texture(uA,vec3(p/3.7,9.)),b=texture(uB,vec3(p/3.7,9.));vec4 a2=texture(uA,vec3(p.yx/5.3+.37,9.));float n1=no(p*.061).r,n2=no(p*.23+.3).g,n3=no(p*.97).g,n4=no(p*4.1).g;
    vec3 c=mix(a.rgb,a2.rgb,.35)*(.60+.38*n1);float r=clamp(b.b*.95,.35,1.);vec2 nx=(b.xy*2.-1.)*.9;
    // tar over old cracks, patches of newer road
    float pat=smoothstep(.62,.63,no(floor(p/vec2(3.1,5.7))*.137+.11).r)*step(abs(fract(p.x/3.1)-.5),.47)*step(abs(fract(p.y/5.7)-.5),.485);c=mix(c,c*.62,pat*.8);
    // the two yellow lines, worn
    float w=smoothstep(.30,.52,n3*.55+n4*.45+.10*n2),l=smoothstep(.012,.0,abs(abs(p.x)-.115)-.05)+0.;c=mix(c,vec3(.52,.34,.055)*(.75+.4*n4),l*w*.9);
    float e=smoothstep(.012,.0,abs(abs(p.x)-3.05)-.05)*step(24.,mod(p.y+500.,1e4)*0.+30.);c=mix(c,vec3(.50,.51,.53),e*w*.0);
    // melt water frozen in the low places
    float low=.30*n1+.70*no(p*vec2(.052,.031)+.71).r+.10*smoothstep(3.2,5.4,abs(p.x));gWet=smoothstep(.50,.66,low+.05*n3);float ice=smoothstep(.62,.72,low+.03*n3);
    c*=mix(1.,.52,gWet);r=mix(r,.34,gWet);r=mix(r,.05+.10*n4*n4,ice);nx=mix(nx,nx*.35,gWet);nx=mix(nx,(vec2(n3,no(p*.97+.4).g)-.5)*.045,ice);gWet=max(gWet*.55,ice);
    // light snow: blown into hollows, thicker by the kerb, never as wheel tracks
    float s=.42*no(p*vec2(.16,.10)+.2).r+.30*n2+.20*n3+.14*n4+.34*smoothstep(3.6,5.3,abs(p.x))-(1.-b.b)*.10;gSnow=smoothstep(.65,.80,s)*(1.-ice*.85)*uSnow;float du=smoothstep(.38,.70,s)*.20*(1.-ice);c=mix(c,vec3(.60,.65,.72),du);
    if(abs(p.y)>64.)gSnow=max(gSnow,smoothstep(64.,90.,abs(p.y)+8.*n2));
    {float bl=texture2D(uTrail,vec2((p.y+64.)/128.,(p.x+12.)/24.)).g;c=mix(c,vec3(.075,.006,.006),bl*.9);r=mix(r,.25,bl*.7);gSnow*=1.-bl*.8;}diffuseColor.rgb=c;rough=r;Nw=normalize(vec3(nx.x,1.,nx.y));}`,
  side: `{vec2 p=vWp.xz;vec4 a=texture(uA,vec3(p/2.9,10.)),b=texture(uB,vec3(p/2.9,10.));float n1=no(p*.09).r,n3=no(p*.8).g;diffuseColor.rgb=a.rgb*(.62+.3*n1);rough=clamp(b.b,.3,1.);gWet=smoothstep(.55,.75,n1);rough=mix(rough,.28,gWet*.8);diffuseColor.rgb*=1.-.35*gWet;gWet*=.4;Nw=normalize(vec3(b.x*2.-1.,1.2,b.y*2.-1.));gSnow=smoothstep(.55,.75,.5*no(p*.31).g+.5*n3+.25*smoothstep(6.6,5.6,abs(p.x)))*uSnow;}`,
  tree: `{if(uTop>.01&&length(vWp-uEye)<8.*uTop+no(gl_FragCoord.xy*.13).b*1.2)discard;vec3 nn=normalize(vWn);vec2 bu=vec2(vU.x*2.6,vU.y*.55);vec3 n1=no(bu).rgb,n2=no(bu*3.1+.3).rgb;float cr=smoothstep(.34,.60,n1.g*.6+n2.b*.4);diffuseColor.rgb=mix(vec3(.030,.026,.025),vec3(.17,.150,.140),cr)*(.75+.5*n2.r);rough=.95;Nw=normalize(nn+vec3(n1.g-.5,(n2.b-.5)*.4,n1.b-.5)*.9);gSnow=smoothstep(.35,.7,nn.y+.35*(no(vWp.xz*1.3+vWp.y).g-.5))*uSnow;}`,
  room: `{float L=floor(vKi.x+.5);vec3 nn=normalize(vWn),c=vCo;Nw=nn;vec2 p=vWp.xz;float g1=no(vWp.xz*.23+vWp.y*.31).r,g2=.55*no(vWp.xz*1.3+vWp.yy*1.1).g+.45*no(vWp.xz*4.7+vWp.yy*3.9+.3).g;
    if(L<.5){vec2 t=p/.305;vec2 id=floor(t),f=abs(fract(t)-.5);float ch=mod(id.x+id.y,2.),v=no(id*.137).r;c*=mix(vec3(.42,.40,.36),vec3(.115,.12,.125),ch)*(.8+.4*v);float seam=smoothstep(.485,.5,max(f.x,f.y));c*=1.-.5*seam;float dirt=smoothstep(.35,.8,g1*.6+g2*.5);c=mix(c,vec3(.10,.085,.07),dirt*.6);float wet=smoothstep(-13.2,-9.2,vWp.x+g2*2.-1.);rough=mix(.42+.4*dirt,.16,wet*.8);c*=1.-.35*wet;Nw=normalize(nn+vec3(g2-.5,0.,no(p*1.3+.3).b-.5)*.05);
      vec2 tu=vec2((vWp.z+64.)/128.,(vWp.x+12.)/24.);if(tu.y>0.){float bl=texture2D(uTrail,tu).g*smoothstep(0.,.02,tu.y);c=mix(c,vec3(.075,.006,.006),bl*.9);rough=mix(rough,.2,bl*.7);}gWet=0.;}
    else if(L<1.5){vec2 t=p/vec2(.61,1.22);vec2 f=abs(fract(t)-.5);float v=no(floor(t)*.173).r;c*=vec3(.62,.63,.60)*(.85+.2*v);c*=1.-.55*smoothstep(.482,.492,max(f.x,f.y*1.0));float st=smoothstep(.60,.85,g1+.25*g2)*step(.45,v);c=mix(c,c*vec3(.62,.50,.36),st);c*=.86+.2*no(p*7.).b;rough=.95;}
    else if(L<2.5){vec2 q=vec2(vWp.x+vWp.z,vWp.y);vec4 b=texture(uB,vec3(q/2.6,6.));float gr=smoothstep(.4,.95,no(q*vec2(.21,.12)).r+.25*g2);c*=.70+.65*texture(uA,vec3(q/2.6,6.)).r;gr=smoothstep(.45,.9,no(vec2(q.x*.35,q.y*.05)).r*.7+no(vec2(q.x*2.1,q.y*.12)).g*.4);c*=1.-.40*gr*smoothstep(.2,3.4,vWp.y);c*=1.-.3*smoothstep(.7,.1,vWp.y)*g2;float dd=smoothstep(1.215,1.205,vWp.y);c=mix(c,c*vec3(.42,.52,.50),dd);c*=1.-.55*smoothstep(.03,.0,abs(vWp.y-1.21));Nw=bump(nn,normalize(cross(vec3(0.,1.,0.),nn)),vec3(0.,1.,0.),b.xy*2.-1.,.35);rough=mix(.85,.55,dd);}
    else if(L<3.5){vec4 a=texture(uA,vec3(vU/1.1,7.)),b=texture(uB,vec3(vU/1.1,7.));c*=a.rgb*1.5;rough=clamp(b.b,.35,1.);vec3 T1=normalize(abs(nn.y)>.9?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),nn));Nw=bump(nn,T1,normalize(cross(nn,T1)),b.xy*2.-1.,.7);}
    else if(L<4.5){c*=.85+.25*g2;rough=vKi.y;}else if(L<5.5){c=vec3(.75);rough=.4;}
    else if(L<6.5){vec2 q=vec2(vWp.z,vWp.x)/1.35;vec4 a=texture(uA,vec3(q.yx,7.)),b=texture(uB,vec3(q.yx,7.));float dirt=smoothstep(.45,.85,g1*.6+g2*.5);c*=a.rgb*1.7;c=mix(c,c*vec3(.55,.52,.48),dirt*.7);rough=clamp(b.b*.75+.25*dirt,.3,1.);Nw=normalize(vec3((b.y*2.-1.)*.6,1.,(b.x*2.-1.)*.6));vec2 tu=vec2((vWp.z+64.)/128.,(vWp.x+12.)/24.);if(tu.y>0.){float bl=texture2D(uTrail,tu).g*smoothstep(0.,.02,tu.y);c=mix(c,vec3(.075,.006,.006),bl*.9);rough=mix(rough,.2,bl*.7);}}
    else if(L<7.5){float x=abs(nn.x)>.5?vWp.z:vWp.x,y=vWp.y;vec2 q=vec2(x,y);float st=smoothstep(.40,.44,abs(fract(x/.32)-.5));vec2 m=vec2(fract(x/.32)-.5,fract(y/.42+floor(x/.32)*.5)-.5);float fl=smoothstep(.17,.11,length(m*vec2(1.,1.25))+.05*sin(atan(m.y,m.x)*5.));vec3 pp=c;c=mix(c,c*vec3(.72,.66,.60),st*.8);c=mix(c,c*vec3(.62,.70,.60),fl*.55);
      float pe=smoothstep(.60,.64,no(q*vec2(.17,.13)+.2).r*.75+no(q*1.9).g*.28);vec3 ba=vec3(.46,.42,.36)*(.7+.5*texture(uA,vec3(q/2.1,6.)).r);c=mix(c,ba,pe);float ru=smoothstep(.45,.9,no(vec2(q.x*.35,q.y*.05)).r*.7+no(vec2(q.x*2.1,q.y*.12)).g*.4);c*=1.-.45*ru*smoothstep(.1,2.8,y);c*=.82+.3*g2;c*=1.-.35*smoothstep(.6,.1,y);vec4 b=texture(uB,vec3(q/2.6,6.));Nw=bump(nn,normalize(cross(vec3(0.,1.,0.),nn)),vec3(0.,1.,0.),b.xy*2.-1.,.25+.6*pe);rough=.9;}
    else{vec2 p2=vWp.xz;float st=smoothstep(.55,.85,g1+.3*g2),cr=smoothstep(.012,.0,abs(no(p2*.31).b-.5));c*=.8+.3*no(p2*1.7).g;c=mix(c,c*vec3(.62,.50,.36),st*.8);c*=1.-.4*cr;rough=.95;}
    diffuseColor.rgb=c;}`,
  glass: `{vec3 nn=normalize(vWn);if(vKi.x>=0.){vec4 t=gRoom=room(vU);diffuseColor.rgb=t.rgb*t.rgb*(vCo.g>.5?1.:.9);if(vCo.b>.5){diffuseColor.rgb=vec3(.5);}rough=vCo.g>.5?.6:.06;Nw=nn;
    if(vCo.g<.5&&vCo.b<.5){vec2 w=vec2(no(vWp.xy*.13+vWp.zz*.13).r,no(vWp.xy*.13+vWp.zz*.13+.5).r)-.5;Nw=normalize(nn+vec3(w.x*nn.z,w.y,w.x*nn.x)*.05);float fr=no(vWp.xy*.9+vWp.zy*.7).g,ed=texture2D(map,vU).b;gWet=1.;rough=.05+.22*smoothstep(.5,.9,fr);}}}`,
  prop: `{diffuseColor=vec4(texture2D(map,vMapUv).rgb*tint,1.);vec3 q=texture2D(normalMap,vMapUv).rgb;vec3 nn=normalize(vWn)*(gl_FrontFacing?1.:-1.);Nw=perturb(nn,q.xy*2.-1.);rough=clamp(q.b,.06,1.);
    #ifdef BAKED
    rough=max(rough,.48);
    #endif
    #ifdef MET
    met=texture2D(metalnessMap,vMapUv).r;
    #ifdef GUNM
    met*=.35;rough=clamp(rough+.12,.46,1.);
    #endif
    #endif
    float h=no(vWp.xz*.43+vWp.yy*.31).r*.5+no(vWp.xz*1.9+vWp.y*1.1).g*.5;gSnow=smoothstep(.52,.74,nn.y+(h-.5)*.62)*uSnow*snowK;float fr=smoothstep(.45,.95,h+.25*(1.-vWp.y*.5))*.30*snowK;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.67,.74),fr*.55);rough=mix(rough,.8,fr);}`,
  cglass: `{vec3 nn=normalize(vWn)*(gl_FrontFacing?1.:-1.);Nw=nn;float h=no(vWp.xz*.43+vWp.yy*.31).r*.5+no(vWp.xz*1.9+vWp.y*1.1).g*.5;gSnow=smoothstep(.60,.84,nn.y+(h-.5)*.7)*uSnow;float fr=smoothstep(.42,.85,h)*.5;diffuseColor=vec4(mix(vec3(.012,.015,.02),vec3(.6,.66,.74),fr*.5),1.);rough=mix(.05,.6,fr);diffuseColor.a=mix(.62,.86,fr);diffuseColor.a=mix(diffuseColor.a,1.,gSnow);gWet=0.;}`,
  char: `{diffuseColor=vec4(texture2D(map,vMapUv).rgb,1.);if(vMapUv.x<.5)diffuseColor.rgb*=tint;vec3 q=texture2D(normalMap,vMapUv).rgb;vec3 nn=normalize(vWn);Nw=perturb(nn,(q.xy*2.-1.)*1.15);rough=clamp(q.b*1.02,.25,1.);
    float h=no(vWp.xz*2.3+vWp.y*1.7).g;float s=smoothstep(.62,.95,nn.y*.8+(h-.5)*.7)*.38*snowK;if(vMapUv.x>.5&&vMapUv.y>.592&&(vMapUv.x<.587||vMapUv.x<.68&&vMapUv.y>.835)){s=0.;if(vMapUv.x<.587){rough=.75;diffuseColor.rgb*=.6;}}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.92),s);rough=mix(rough,.9,s);}`,
  hair: `{vec4 t=texture2D(map,vMapUv);if(t.a<.42)discard;diffuseColor=vec4(t.rgb,1.);rough=.55;Nw=normalize(vWn)*(gl_FrontFacing?1.:-1.);}`,
  fir: `{vec4 t=texture2D(map,vU);if(t.a<.36)discard;{float l=dot(t.rgb,vec3(.33));vec3 g=t.rgb*t.rgb*vCo*vec3(.62,.86,.90);float sn=smoothstep(.45,.75,no(vWp.xz*.9+vWp.y*.7).g+.25*vWn.y);diffuseColor.rgb=mix(g,vec3(.72,.78,.86)*(.6+l*.6),sn*.75*uSnow);}rough=.9;Nw=normalize(vWn);}`,
};
const PERT = `vec3 perturb(vec3 N,vec2 xy){vec3 q0=dFdx(vWp),q1=dFdy(vWp);vec2 s0=dFdx(vMapUv),s1=dFdy(vMapUv);vec3 p1=cross(q1,N),p0=cross(N,q0);vec3 t=p1*s0.x+p0*s1.x,b=p1*s0.y+p0*s1.y;float m=max(dot(t,t),dot(b,b));if(m<1e-20)return N;float k=inversesqrt(m);return normalize(N+(t*xy.x-b*xy.y)*k);}`;
const ROOM = `vec4 gRoom=vec4(0.);
float inb(vec2 u,vec4 r){vec2 a=step(r.xy,u)*step(u,r.zw);return a.x*a.y;}
vec4 room(vec2 u){vec4 t0=texture2D(map,u);if(u.y<.376||u.y>.624||vCo.g>.5||vCo.b>.5)return t0;
 vec3 n=normalize(vWn),d=normalize(vWp-uEye);float din=max(.03,-dot(d,n));vec3 e=d/din;vec3 o=vWp;float side=n.x>0.?1.:-1.,lit=vCo.r;vec3 col=vec3(0.);float dep=5.2,k=1.;
 // floor and ceiling come first when they are nearer than the back wall
 float tf=e.y<0.?(o.y-.17)/-e.y:99.,tc=e.y>0.?(3.15-o.y)/e.y:99.,tb=dep;float th=min(tb,min(tf,tc));vec3 h=o+e*th;
 if(th==tf){vec2 c=floor(vec2(h.z,h.x)*1.7);col=mix(vec3(.20,.19,.18),vec3(.09,.09,.095),mod(c.x+c.y,2.))*(.7+.6*no(h.xz*.4).g);}
 else if(th==tc){vec2 q=abs(fract(vec2(h.z/2.4,h.x/2.))-.5);col=vec3(.16,.165,.17)*(1.-.4*step(.485,max(q.x,q.y)));col+=step(q.x,.32)*step(q.y,.07)*vec3(1.,.93,.80)*step(.4,lit)*uN*2.6;}
 else{col=mix(vec3(.15,.12,.10),vec3(.10,.12,.115),step(.5,no(vec2(floor(h.z/7.),.3)).r))*(.7+.5*no(h.zy*.3).g);col*=1.-.5*step(abs(fract(h.z/6.)-.5),.10)*step(h.y,2.2);}
 // two rows of shelves, with gaps to see through
 for(int i=1;i>=0;i--){float pd=i==0?1.5:3.3;if(pd>th)continue;vec3 q=o+e*pd;float per=i==0?5.6:4.6,f=q.z/per+float(i)*.37+side*.21;float c=fract(f);if(q.y>.17&&q.y<2.05&&c<.66){float id=no(vec2(floor(f)*.137,float(i)*.31+side*.2)).r;vec2 v=vec2(mix(.31,.665,fract(c/.66*.62+id*3.)),mix(.405,.617,(q.y-.17)/1.88));vec3 g=textureLod(map,v,1.).rgb;float hole=step(max(g.r,max(g.g,g.b)),.20)*step(.12,no(vec2(q.z*.9,floor((q.y-.17)/.47)*.23)).g-.40);col=mix(g*g*1.7+.012,col,hole*.8);th=mix(pd,th,hole);if(c<.012||c>.648)col=vec3(.10,.10,.105);}}
 float w=max(0.,1.-th/(dep+3.));float sky=mix(.62,.05,uN);col*=mix(exp(-th*.42)*1.5+.16,1.35*(.55+.45*w),step(.4,lit)*uN);
 vec3 r=sqrt(max(col,0.));
 float m=inb(u,vec4(.2645,.5617,.305,.597))+inb(u,vec4(.676,.458,.730,.605))+inb(u,vec4(.764,.560,.818,.595));r=mix(r,t0.rgb,min(1.,m));
 // breath and frost low on the pane
 float fr=smoothstep(.55,.95,no(o.zy*vec2(.31,.55)).r*.7+no(o.zy*1.7).g*.35+.35*smoothstep(1.5,.6,o.y));r=mix(r,vec3(.52,.57,.64)*mix(1.,.5,uN),fr*.42*(1.-m));return vec4(r,1.);}`;
// seen from above, a house he is in is cut open: its upper floors, its roof and the wall towards the eye are left out
const CUTS = [`if(vWp.x<-8.93){float h=vWp.z>uCut.y-.3?uCut.w:uCut.z;if(vWp.z<uCut.x-.02)h=99.;if(vWp.x<uCutP.x&&vWp.z>uCutP.y&&vWp.z<uCutP.z)h=min(h,uCutP.w);if(vWp.y>h)discard;}`,
  `{vec3 e=uPl-uEye,q=vWp-uEye;float L=length(e);e/=L;float t=dot(q,e);if(vWp.y>1.05&&t<L-.5&&length(q-e*t)<.50+.25*texture2D(uNo,gl_FragCoord.xy*.13).b)discard;if(vWp.y>uCut.z)discard;}`];
export function matter(kind, o = {}) {
  const { defs = {}, tint, snowK = 1, glow, wheels, ...r } = o, stat = !['prop', 'char', 'hair', 'cglass'].includes(kind), m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, ...r }); m.defines = { ...m.defines, STANDARD: '', ...DEF, ...defs, ...(stat ? { STAT: 1 } : { MOVES: 1 }), ['K_' + kind.toUpperCase()]: 1 };
  const own = { tint: { value: new T.Color(tint ?? '#fff') }, snowK: { value: snowK }, uGlow: { value: 0 }, wh: { value: new T.Vector4(...(wheels ?? [0, 0, 0, 0])) }, wr: { value: new T.Vector3(0, 0, .6) }, ...(wheels ? { dh: { value: new T.Vector3(.88, .9, 0) }, dp: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0)) }, dv: { value: Array.from({ length: 6 }, () => new T.Vector3()) } } : {}) }; m.userData.own = own;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;varying vec3 vWn;varying vec3 vLp;${stat ? 'attribute vec2 lm;attribute vec3 co;attribute vec4 ki;varying vec2 vLm;varying vec3 vCo;varying vec4 vKi;varying vec2 vU;' : ''}${kind === 'prop' ? 'uniform float snowK;uniform sampler2D uNo;' : ''}${defs.BAKED ? 'attribute vec4 ld,lg;varying vec3 vLd,vLg;' : ''}`)
      .replace('void main() {', wheels ? `uniform vec4 wh;uniform vec3 wr,dh,dv[6],uEye;uniform vec4 dp[6];attribute float _door;varying float vIn;
      vec3 swing(vec3 v){float c=cos(dh.z),s=sin(dh.z);return vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c);}
      // where something struck, the skin is pressed in, and creased
      void bent(inout vec3 p,inout vec3 n){for(int i=0;i<6;i++){if(dp[i].w<=0.)continue;vec3 d=p-dp[i].xyz;d.y*=.72;float R=.34+dp[i].w*1.9,q=length(d)/R;if(q>=1.)continue;float k=1.-q*q;k*=k;vec3 h=(sin(p.yzx*19.+p.zxy*11.+1.)+.7*sin(p.zxy*33.-p.xyz*21.))*.3;p+=dv[i]*dp[i].w*k*(1.+h.x*.35)+h*dp[i].w*k*.22;n=normalize(n+h*k*min(1.,dp[i].w*7.)*.9-normalize(d+1e-4)*k*.25);}}
      // wheels are part of the body's mesh: what lies in their drums rolls, and in front it steers too
      bool drum(vec3 p,out float zc){zc=p.z>0.?wh.x:wh.y;return abs(p.x)>wr.z&&length(vec2(p.y-wh.z,p.z-zc))<wh.w;}
      vec3 rol(vec3 v,vec3 p,float zc,float w){float c=cos(wr.x),s=sin(wr.x);v=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);if(p.z>0.){float a=cos(wr.y),b=sin(wr.y);v=vec3(v.x*a+v.z*b,v.y,-v.x*b+v.z*a);}return v;}
      void main() {` : 'void main() {').replace('#include <beginnormal_vertex>', wheels ? '#include <beginnormal_vertex>\n{float zc;if(drum(position,zc))objectNormal=rol(objectNormal,position,zc,0.);else if(_door>.5)objectNormal=swing(objectNormal);}' : '#include <beginnormal_vertex>').replace('#include <begin_vertex>', wheels ? '#include <begin_vertex>\n{float zc;if(drum(position,zc)){vec3 c=vec3(sign(position.x)*(wr.z+.12),wh.z,zc);transformed=rol(position-c,position,zc,1.)+c;}else{bent(transformed,objectNormal);vIn=1.;if(_door>.5){vec3 h=vec3(dh.x,0.,dh.y);transformed=swing(transformed-h)+h;vIn=dot(mat3(modelMatrix)*swing(vec3(1.,.25,0.)),uEye-(modelMatrix*vec4(transformed,1.)).xyz);}}}' : '#include <begin_vertex>')
      .replace('#include <project_vertex>', `${stat ? 'vLm=lm;vCo=co*co;vKi=ki;vU=uv;' : ''}${defs.BAKED ? 'vLd=ld.rgb;vLg=lg.rgb;' : ''}
      vLp=position;vWn=mat3(modelMatrix)*objectNormal;vWn=normalize(vWn);
      #ifdef K_PROP
      {vec4 w0=modelMatrix*vec4(transformed,1.);float h=texture2D(uNo,w0.xz*.43+w0.yy*.31).r;float k=smoothstep(.55,.95,vWn.y)*smoothstep(.25,.6,h)*.045*snowK;transformed+=objectNormal*k/length(modelMatrix[0].xyz);}
      #endif
      #include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD + 'uniform vec3 tint;uniform float snowK,uGlow;' + (wheels ? 'varying float vIn;' : ''));
    if (!stat) f = f.replace('void main() {', PERT + '\nvoid main() {'); if (kind === 'glass') f = f.replace('void main() {', ROOM + '\nvoid main() {');
    f = f.replace('#include <map_fragment>', `
#ifdef CUT
${CUTS[kind === 'prop' ? 1 : 0]}
#endif
float rough=1.,met=0.;vec3 Nw=normalize(vWn);${BODY[kind]}${wheels ? 'if(vIn<0.){diffuseColor.rgb=vec3(.035,.036,.042);rough=.8;met=0.;gSnow=0.;}' : ''}
      if(gSnow>0.){vec2 p=vWp.xz+vWp.yy*.4;vec3 sb=texture(uB,vec3(p/1.3,11.)).rgb;vec3 sn=normalize(normalize(vWn)+vec3(sb.x-.5,0.,sb.y-.5)*1.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.845,.90),gSnow);rough=mix(rough,.85,gSnow);met*=1.-gSnow;Nw=normalize(mix(Nw,sn,gSnow));gWet*=1.-gSnow;}
      vec3 gp=vWp;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);')
      .replace('#include <lights_fragment_begin>', `
      #ifdef INDOOR
      gSun=0.;
      #ifdef BAKED
      gLm=mix(vLd*vLd,vLg*vLg,uN)*fk(vWp.z);
      #else
      gLm=inAt(vLm)*fk(vWp.z);gLm*=clamp(.8+.5*dot(Nw,normalize(vWn))-.3,.6,1.1);
      #endif
      #elif defined(STAT)
      if(vKi.z>.5){float s0;vec3 up=lmAt(gUv(vWp),s0);float open=smoothstep(2.,7.,vWp.y);vec3 far=mix(vec3(.50,.62,.95)*.86,vec3(.016,.024,.050),uN);gLm=mix(up,far,max(open,smoothstep(58.,64.,abs(vWp.z))))*(.62+.38*Nw.y);gSun=1.;}else{gLm=lmAt(vLm,gSun);
        #ifdef GROUND
        float ed=max(smoothstep(60.,64.,abs(vWp.z)),smoothstep(11.6,12.,abs(vWp.x)));vec3 far=mix(vec3(.50,.62,.95)*.86,vec3(.016,.024,.050),uN);gLm=mix(gLm,far,ed);gSun=mix(gSun,1.,ed);
        #endif
        // the bumps see more or less of the sky
        gLm*=mix(1.,clamp(.55+.45*dot(Nw,normalize(vWn))+.30*(Nw.y-vWn.y),.4,1.35),.9);}
      #else
      {float s0;vec3 up=lmAt(gUv(vWp),s0),side=lmAt(gUv(vWp+vec3(Nw.x,0.,Nw.z)*1.1),s0);float dn=.5-.5*Nw.y;gLm=mix(mix(up,side,.6)*(.55+.45*Nw.y),up*.62,dn*.8)*mix(1.75,.8,uN);gSun=1.;gLm*=mix(.45,1.,smoothstep(.0,.75,vWp.y-.05+.3*Nw.y));if(vWp.x<-8.9){vec3 il=roomAt(vWp);il*=(.62+.38*Nw.y)*.95;gLm=mix(gLm,il,gIn);gSun*=1.-gIn;}}
      #endif
      gOcc=clamp(dot(gLm,vec3(.33))/mix(.62,.02,uN),0.,1.);
      #include <lights_fragment_begin>
      {vec3 vN=normal,vP=-vViewPosition,vV=normalize(vViewPosition);
      #ifdef MOVES
      for(int i=0;i<7;i++){vec3 d=uLamp[i].xyz-vWp;float r2=dot(d,d);if(r2>240.)continue;vec3 l=d*inversesqrt(r2);float k=smoothstep(.25,.62,l.y)*uLamp[i].w*.55/(r2+.5);directLight.direction=normalize((viewMatrix*vec4(l,0.)).xyz);directLight.color=vec3(1.,.66,.34)*k*(1.-gIn);directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
      #endif
      // headlights, two to a car, and the red behind
      for(int i=0;i<3;i++){float on=abs(uHp[i].w)*(1.-gIn);if(on<=.01)continue;vec3 f=uHd[i].xyz,o=vWp-uHp[i].xyz;float al=dot(o,f);if(al>46.||al<-9.||dot(o,o)>2300.)continue;vec3 rt=vec3(f.z,0.,-f.x)*uHd[i].w;vec3 sum=vec3(0.);
        if(al>0.){vec3 dr=normalize(f+vec3(0.,-.075,0.));for(int s=0;s<2;s++){vec3 d=o-(s==0?rt:-rt);float r2=dot(d,d);vec3 l=d*inversesqrt(r2);float co=dot(l,dr);sum+=vec3(1.,.80,.50)*(smoothstep(.905,.955,co)*.8+smoothstep(.962,.992,co)*1.5)*max(0.,dot(Nw,-l)*.82+.18)*(1.+2.2*max(0.,Nw.y))*78./(r2+13.);}}
        else{vec3 d=o+f*uHp[i].w*0.;d=vWp-(uHp[i].xyz-f*4.9);float bk=dot(d,-f);if(bk>-.2&&uHp[i].w>0.){float r2=dot(d,d);sum+=vec3(1.,.03,.015)*max(0.,dot(Nw,-d*inversesqrt(r2+.01))*.7+.3)*.13*smoothstep(-.2,.6,bk)/(r2+.6)*smoothstep(60.,10.,r2);}}
        if(i==0&&al>0.)sum*=bmSh(vWp,Nw);sum*=2.2/(2.2+max(sum.r,sum.g));reflectedLight.directDiffuse+=sum*on*material.diffuseColor;}
      for(int i=0;i<2;i++){if(uPo[i].w<=0.)continue;vec3 d=uPo[i].xyz-vWp;float r2=dot(d,d);d*=inversesqrt(r2);reflectedLight.directDiffuse+=(i==0?vec3(1.,.03,.05):vec3(.05,.12,1.))*material.diffuseColor*max(0.,dot(Nw,d)*.8+.2)*uPo[i].w/(r2+4.)*(1.-gIn);}
      if(uTo.w>0.){vec3 d=uTo.xyz-vWp;float r2=dot(d,d);vec3 l=d*inversesqrt(r2);float co=dot(-l,uTd),k=smoothstep(.905,.972,co)*.75+smoothstep(.965,.995,co)*.9+smoothstep(.70,.95,co)*(.05+.03*gIn+.10*uTop);k*=mix(1.,tSh,uTsh);if(k>.001){directLight.direction=normalize((viewMatrix*vec4(l,0.)).xyz);directLight.color=vec3(1.,.95,.86)*uTo.w*k/(r2+5.)*smoothstep(1600.,200.,r2);RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
      // what the torch throws on a floor comes back off the walls
      if(gIn>.01&&uTo.w>0.){vec3 d=uTo.xyz+uTd*1.6-vWp;reflectedLight.indirectDiffuse+=gIn*uTo.w*vec3(1.,.93,.82)*material.diffuseColor*(.0055+.006*uTop)/(dot(d,d)+2.5);}
      if(uFl.w>0.){vec3 d=uFl.xyz-vWp;float r2=dot(d,d);directLight.direction=normalize((viewMatrix*vec4(d,0.)).xyz);directLight.color=vec3(1.,.70,.38)*uFl.w/(r2+.35);RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}`)
      .replace('#include <lights_fragment_maps>', `
      #if defined(RE_IndirectDiffuse)
      irradiance=gLm*PI*mix(1.,mix(.22,1.,shP),uLk*(1.-gIn));
      #endif
      #if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
      {float so=clamp(gOcc*1.15,0.,1.);radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*so;}
      #ifdef MIRROR
      if(uRefOn>.5){vec2 su=gl_FragCoord.xy/uRes;su.x=1.-su.x;vec3 vn2=(viewMatrix*vec4(Nw.x,0.,Nw.z,0.)).xyz;su+=vec2(-vn2.x,vn2.y+vn2.z*.4)*.20;float lod=clamp(material.roughness*8.5,0.,5.);vec3 rf=textureLod(uRef,su,lod).rgb;radiance=mix(radiance,rf,smoothstep(.02,.25,gWet));}
      #endif
      #endif`)
      .replace('#include <aomap_fragment>', `
      // snow: light goes in and comes out blue, and single grains flash
      if(gSnow>.5||gSnow<0.){vec3 V=normalize(uEye-vWp);float dist=length(uEye-vWp);vec3 g1=texture2D(uNo,vWp.xz*3.1+vWp.y).rgb,g2=texture2D(uNo,vWp.zx*5.3+.41).rgb;vec3 gn=normalize(vec3(g1.b-.5,.55,g2.b-.5));float s=pow(max(0.,dot(gn,normalize(V+uSun))),180.)*step(.8,g1.b*.5+g2.b*.5+.18);
        #if NUM_DIR_LIGHTS>0
        reflectedLight.directSpecular+=s*directionalLights[0].color*shK*10.*smoothstep(26.,4.,dist);
        #endif
      }`)
      .replace('#include <opaque_fragment>', `
      #ifdef K_GLASS
      {vec4 t=gRoom;if(vCo.b>.5)outgoingLight=mix(vec3(.05),vec3(1.,.74,.44)*26.,uN);else if(vCo.g>.5)outgoingLight+=t.rgb*t.rgb*mix(.05,.30,uN);else if(vCo.r>.2)outgoingLight+=t.rgb*t.rgb*mix(.35,2.6,uN)*vCo.r*(vCo.r>.9?1.:.5)*vec3(1.,.86,.66);}
      #endif
      #ifdef K_ROOM
      if(abs(vKi.x-5.)<.5){outgoingLight=mix(vec3(.28,.30,.31),vec3(1.,.86,.64)*(vCo.r>.5?7.5*uFk:.02),uN);}
      #endif
      #ifdef K_PROP
      outgoingLight+=glow(vLp)*uGlow;
      #endif
      #ifdef K_CHAR
      // dead eyes catch what light there is
      if(uGlow>0.){vec2 q=vMapUv-vec2(.632,.932);q.x*=2.;float d=length(q);if(d<.03)outgoingLight+=vec3(.80,.92,.78)*smoothstep(.022,.012,d)*uN*3.*uGlow;}
      #endif
      #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `{vec3 d=vWp-uEye;float L=length(d);d/=L;float h=exp(-max(0.,uEye.y)*.05)*(1.-exp(-L*max(.004,1.)*FOGK*(1.+.6*exp(-max(0.,vWp.y)*.35))));float sd=pow(max(0.,dot(d,uSun)),6.);gl_FragColor.rgb*=mix(uOut,1.,gIn);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFogD,uFogS,sd),clamp(h,0.,1.)*(1.-.92*gIn));if(any(isnan(gl_FragColor.rgb))||any(isinf(gl_FragColor.rgb)))gl_FragColor.rgb=uFogD;gl_FragColor.rgb=clamp(gl_FragColor.rgb,vec3(0.),vec3(80.));}`);
    if (kind === 'prop') f = f.replace('void main() {', `${o.glow ?? 'vec3 glow(vec3 p){return vec3(0.);}'}\nvoid main() {`);
    // the sun reaches as far as the shadow map; beyond it the baked shadow takes over
    f = f.replace('#include <lights_pars_begin>', 'float shK=1.,shP=1.;\n#include <lights_pars_begin>');
    f = f.replace('void main() {', '#ifndef FOGK\n#define FOGK .0025\n#endif\nvoid main() {');
    s.fragmentShader = f; };
  m.customProgramCacheKey = () => kind + JSON.stringify(m.defines) + (o.glow ?? '') + (wheels ? 'w' : ''); return m; }
// the sun's shadow: sharp where a thing stands, soft further off; past the edge of the map the baked mask is used
export function shadowChunk() {
  let c = T.ShaderChunk.lights_fragment_begin; const a = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
  if (!c.includes(a)) throw new Error('shadow chunk changed'); const i = c.indexOf(a), j = c.indexOf(';', i); let line = c.slice(i, j); const call = line.slice(line.indexOf('getShadow('), line.lastIndexOf(':')).trim();
  c = c.slice(0, i) + `{vec3 sc=vDirectionalShadowCoord[i].xyz/vDirectionalShadowCoord[i].w;vec2 q=abs(sc.xy-.5)*2.;float ed=smoothstep(.80,.97,max(q.x,q.y));float rs=ed<1.?${call}:1.;if(uTsh>.5){tSh=vDirectionalShadowCoord[i].w>0.?rs:1.;rs=gSun;}else if(uN<.5)rs*=smoothstep(0.,.10,gSun);shK=mix(rs,gSun,ed)*(1.-gIn);shP=mix(rs,1.,ed);directLight.color*=shK;}` + c.slice(j + 1); T.ShaderChunk.lights_fragment_begin = c; }
// a still mesh out of the packed street file
export function pack(buf, e) { const g = new T.BufferGeometry(), n = (e.uv - e.n) / 4, A = (k, C, s, nm = false) => new T.BufferAttribute(new C(buf, e[k], n * s), s, nm); g.setAttribute('position', A('p', Float32Array, 3)); g.setAttribute('normal', A('n', Int8Array, 4, true)); g.setAttribute('uv', A('uv', Float32Array, 2)); g.setAttribute('lm', A('lm', Uint16Array, 2, true)); g.setAttribute('co', A('c', Uint8Array, 4, true)); g.setAttribute('ki', new T.BufferAttribute(Float32Array.from(new Uint8Array(buf, e.k, n * 4), (v, i) => i % 4 === 0 ? v : v / 255), 4)); g.setIndex(new T.BufferAttribute(e.u32 ? new Uint32Array(buf, e.i, e.ni) : new Uint16Array(buf, e.i, e.ni), 1)); g.computeBoundingSphere(); return g; }

// the long street cut across into lengths, so that what is behind the eye costs nothing
export function cut(g, len = 16) { const I = g.index.array, P = g.attributes.position.array, B = new Map(); for (let i = 0; i < I.length; i += 3) { const x = P[I[i] * 3], z = P[I[i] * 3 + 2], k = Math.floor(z / len) * 2 + (x > 0 ? 1 : 0); let l = B.get(k); if (!l) B.set(k, l = []); l.push(I[i], I[i + 1], I[i + 2]); } return [...B.values()].map(l => { const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new T.BufferAttribute(I instanceof Uint32Array ? new Uint32Array(l) : new Uint16Array(l), 1)); const b = new T.Box3(), v = new T.Vector3(); for (const i of l) b.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new T.Sphere()); return q; }); }
