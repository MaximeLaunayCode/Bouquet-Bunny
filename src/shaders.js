// All GLSL lives here. Forward pass, soft shadow map, half-res AO, bloom, composite.
// Shading is Bloomroom's: bright, soft and slightly mauve in the shade. It works in display values and stores linear ones.
import { RELIEF } from './garden.js';
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
`;

const FRAME = `
uniform mat4 uVP, uLVP, uInvVP;
uniform vec3 uEye, uSun, uSunC, uSky, uGround, uWall, uOut1, uOut2, uRoom, uWood, uLight;
uniform vec4 uLampP; uniform vec3 uLampC;
uniform vec4 uPlace; // where a whole bouquet stands: position, scale
uniform float uTime, uYaw, uRimY, uRimR, uBaseR, uNight, uRain, uSat;
`;

const NOISE = `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float hash3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+1.),f.x),f.y),f.z); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
float sq(float x){ return x*x; }
`;

// A photographer's room: big window on the left, soft bounce on the right.
const LIGHT = `
float sbox(vec2 q, vec2 h, float r){ vec2 d=smoothstep(-h-r,-h+r,q)*(1.-smoothstep(h-r,h+r,q)); return d.x*d.y; }
vec3 env(vec3 d, float r){
  vec3 c=mix(uGround,uSky,smoothstep(-.55-r*.5,.6+r*.5,d.y));
  c=mix(c,uWall*.8,.35*(1.-abs(d.y)));
  vec3 w=normalize(vec3(-.74,.38,.55)), x=normalize(cross(vec3(0,1,0),w)), y=cross(w,x);
  float k=dot(d,w);
  if(k>.02){ vec2 q=vec2(dot(d,x),dot(d,y))/k; float b=sbox(q,vec2(.42,.55),.03+r*.75)*smoothstep(.02,.3,k);
    float bars=smoothstep(.0,.03+r*.3,abs(q.x))*smoothstep(0.,.03+r*.3,abs(q.y+.08)); b*=mix(1.,bars,1.-smoothstep(.1,.5,r)); c+=uSunC*b*mix(1.5,.75,r); }
  vec3 w2=normalize(vec3(.92,.12,.2)); float k2=dot(d,w2);
  if(k2>.02){ vec2 q=vec2(d.z,d.y)/k2; c+=mix(uSky,uSunC,.3)*sbox(q-vec2(.2,.1),vec2(.12,.7),.04+r*.7)*.55*smoothstep(.02,.3,k2); }
  vec3 w3=normalize(vec3(-.25,.30,-1.)); float k3=dot(d,w3); // the garden window behind the bouquet
  if(k3>.02){ vec2 q=vec2(d.x+.25*k3,d.y-.30*k3)/k3; c+=mix(uOut1,uOut2,.25)*sbox(q,vec2(.75,.6),.08+r*.8)*.75*smoothstep(.02,.35,k3); }
  return c;
}
uniform sampler2DShadow uShadow;
// Regular grid of bilinear comparisons, spaced so their footprints overlap: soft without grain.
// jit adds a little dither for very wide penumbras only.
float shadow(vec3 p, float gap, float bias, float jit){
  vec4 q=uLVP*vec4(p,1.); vec3 s=q.xyz*.5+.5; if(any(greaterThan(abs(q.xy),vec2(.98)))||s.z>1.) return 1.;
  float px=gap/float(textureSize(uShadow,0).x), n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec2 o=vec2(n,fract(n*7.31+.5)-.5)*jit;
  float t=0.; const float H=float(SHN-1)*.5; for(int i=0;i<SHN;i++) for(int j=0;j<SHN;j++) t+=texture(uShadow,vec3(s.xy+(vec2(i,j)-H+o)*px,s.z-bias)); return t/float(SHN*SHN);
}
`;

const BEND = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec2 aU; layout(location=4) in uvec4 aM;
layout(location=5) in vec4 i0; layout(location=6) in vec4 i1; layout(location=7) in vec4 i2; layout(location=8) in vec4 i3;
layout(location=9) in vec4 i4; layout(location=10) in vec4 i5; layout(location=11) in vec4 i6; layout(location=12) in vec4 i7;
// i0 root,twist  i1 c1,scale  i2 c2,seed  i3 tip,glow  i4 bend axis,length  i5-7 palette + (nod, wing, where the stem leaves the vase)
// Solid blooms as spheres: xyz centre, w radius / xyz facing, w owner's seed.
uniform vec4 uBloom[32], uBloomF[32]; uniform float uBlooms;
// Move a point out of every bloom but its own. The pull towards the back of the bloom makes leaves tuck underneath.
vec3 dodge(vec3 p, float own, float pad){
  int n=int(uBlooms+.5); for(int i=0;i<n;i++){ vec4 b=uBloom[i], f=uBloomF[i]; float r=b.w+pad; vec3 d=p-b.xyz; float l2=dot(d,d);
    if(l2<r*r&&abs(f.w-own)>1e-4){ d-=f.xyz*(r-sqrt(l2)); p=b.xyz+d*(r/max(length(d),1e-3)); } }
  return p; }
// The vase's outer radius every twelfth of a unit, and the bow: size, height, reach, tied or not.
uniform float uWallR[32]; uniform vec4 uBow;
// How far the bow stands out, by angle from the front and by height: see relief() in library.js.
uniform vec4 uRelief[48];
float knob(int a, int y){ int i=y*12+a; return uRelief[i>>2][i&3]; }
float relief(vec3 p){
  float a=abs(atan(p.x,p.z))/${RELIEF.turn.toFixed(3)}*11., y=((p.y-uBow.y)/uBow.x+${RELIEF.low.toFixed(3)})/${(RELIEF.low + RELIEF.high).toFixed(3)}*15.; if(a>=11.||y<=0.||y>=15.) return 0.;
  int i=int(a), j=int(y); vec2 f=vec2(a,y)-vec2(i,j); return mix(mix(knob(i,j),knob(i+1,j),f.x),mix(knob(i,j+1),knob(i+1,j+1),f.x),f.y); }
float skirt(vec3 p){ // what the vase and the bow reach to, at this height and side
  if(uBow.w>.5) p.y=min(p.y,uBow.y+.2*uBow.x); // up to the top of the loops they count as wide as at their widest
  int i=int(clamp(p.y*12.,0.,30.)); float w=p.y<uRimY?max(uWallR[i],uWallR[i+1]):0.;
  if(uBow.w>.5){ w=max(w,relief(p)); if(abs(p.y-uBow.y)<.2*uBow.x) w=max(w,uBow.z-.19*uBow.x+.09); } return w; }
// Lay leaves and stems over the outside of the vase and over the bow, not through them: first out over the rim and the loops,
// then down. Neighbouring points stay neighbours all the way, so a leaf cannot end up on both sides of a loop.
vec3 drape(vec3 p){
  if(uWallR[1]<=0.) return p; float r=length(p.xz), top=uBow.w>.5?max(uRimY,uBow.y+.52*uBow.x):uRimY, h=top-p.y; if(h<=0.||r>uBow.z+1.1) return p;
  float w=skirt(p), m=smoothstep(w+.12,w,r); if(m<=0.) return p;
  float B=top-uRimY, A=B+.28, H=A+.6; vec3 q=p; if(h<H) q.y=mix(p.y,top-max(h-A,0.)*H/(H-A),m); w=skirt(q);
  if(r<w+.06) q.xz*=mix(1.,(w+.06*r/(w+.06))/max(r,1e-3),clamp((h-B)/(A-.06-B),0.,1.)); // layers keep their order, so the two sides of a fold do not flicker
  return q; }
// Nothing in a wrapped bouquet goes through the paper: petals and leaves lie against its inside, and hang over its edge. The shape is that of inPaper() in attic.js.
uniform float uWrap;
vec3 within(vec3 p){
  float a=atan(p.x,p.z), f=max(0.,cos(a)), g=.13*cos(a*5.+.6)+.05*sin(a*3.)-.22*f*f, x=max(p.y,0.)/2.55, v=x<.5?x:min(1.,2.*x/(1.-g+sqrt(max(0.,(1.-g)*(1.-g)+8.*g*x))));
  float w=(mix(.42,.34,min(1.,v/.3))+1.10*pow(max(0.,(v-.3)/.7),.95))*(1.+.045*sin(a*14.)*v)-.04+1.2*max(0.,p.y-(1.+g)*2.55), r=length(p.xz);
  if(r>w) p.xz*=w/r; return p; }
void bend(out vec3 P, out vec3 N){
  float sc=i1.w, seed=i2.w; vec3 p=aP*sc, n=aN;
  float pat=float(aM.x);
  if(pat==8.){ float s=sign(aP.x), a=i6.w*s; float c=cos(a),d=sin(a); p.xy=mat2(c,d,-d,c)*p.xy; n.xy=mat2(c,d,-d,c)*n.xy; }
  float ct=cos(i0.w), st=sin(i0.w); p.xz=mat2(ct,st,-st,ct)*p.xz; n.xz=mat2(ct,st,-st,ct)*n.xz;
  float nod=i5.w*smoothstep(-.12*sc,.1*sc,p.y); if(nod!=0.){ float c=cos(nod),d=sin(nod); p.yz=mat2(c,d,-d,c)*p.yz; n.yz=mat2(c,d,-d,c)*n.yz; }
  // living flutter: tiny, and larger away from the axis
  float fl=length(p.xz); p+=vec3(sin(uTime*1.7+seed+p.y*4.),0.,cos(uTime*1.3+seed*2.+p.y*5.))*.006*smoothstep(.1,.7,fl)*sc*(i4.w>1.05?1.:0.);
  bool airy=i7.w>1.5; float tm=airy?i7.w-2.:i7.w; // sprays and greens carry +2
  float t=1.+min(p.y,0.)/i4.w, cut=t; t=max(t,0.);
  float s=1.-t; vec3 a=i0.xyz,b=i1.xyz,c=i2.xyz,d=i3.xyz;
  vec3 q=a*s*s*s+3.*b*s*s*t+3.*c*s*t*t+d*t*t*t;
  if(tm>0.&&uBlooms>.5) q=mix(q,dodge(q,seed,.02),smoothstep(tm+.02,tm+.22,t));
  if(tm>0.) q=mix(q,drape(q),smoothstep(tm,tm+.14,t));
  vec3 T=normalize((b-a)*s*s+2.*(c-b)*s*t+(d-c)*t*t+vec3(0,1e-5,0));
  vec3 X=normalize(i4.xyz-T*dot(T,i4.xyz)), Z=cross(X,T);
  float k=cut<0.?0.:1.;
  if(tm>0.){ // florists strip leaves below the water line, and the glass holds the stems in
    float r=length(q.xz); if(t<tm){ float m=mix(uBaseR,uRimR,clamp(q.y/uRimY,0.,1.))*.84; if(r>m) q.xz*=m/r; }
    if(pat!=3.&&pat!=20.) k*=mix(max(smoothstep(uRimY-.08,uRimY+.38,q.y),smoothstep(uRimR*.9,uRimR*1.35,r)),1.,smoothstep(.8,.93,t)); }
  P=q+(X*p.x+Z*p.z)*k+T*max(p.y,0.); if(tm>0.&&uBlooms>.5&&(airy||(aP.y<0.&&(pat==2.||pat==6.||pat==19.)))) P=mix(P,dodge(P,seed,.015),smoothstep(tm+.02,tm+.2,t)); N=normalize(X*n.x+T*n.y+Z*n.z);
  if(tm>0.&&aP.y<0.) P=mix(P,drape(P),smoothstep(tm,tm+.04,t));
  if(uWrap>.5&&tm>0.) P=within(P);
  float cy=cos(uYaw),sy=sin(uYaw); P.xz=mat2(cy,-sy,sy,cy)*P.xz; N.xz=mat2(cy,-sy,sy,cy)*N.xz; P=P*uPlace.w+uPlace.xyz;
}
`;

const MAIN_VS = HEAD + FRAME + BEND + `
out vec3 vP,vN,vO; out vec2 vU; out vec4 vC; flat out vec4 vM; flat out vec2 vI; flat out vec3 vA,vB;
void main(){ vec3 P,N; bend(P,N); vP=P; vN=N; vO=aP; vU=aU;
  vec3 c=aC.rgb; vec3 w=c/max(c.r+c.g+c.b,.001); const vec3 G=vec3(1./2.2);
  vC=vec4(aM.w==1u? pow(i5.rgb,G)*w.x+pow(i6.rgb,G)*w.y+pow(i7.rgb,G)*w.z : c, aC.a);
  vA=i5.rgb; vB=i6.rgb; vM=vec4(float(aM.x),float(aM.y)/255.,float(aM.z)/255.,float(aM.w)); vI=vec2(i3.w,i2.w);
  gl_Position=uVP*vec4(P,1.); }`;

const SHADOW_VS = HEAD + FRAME + BEND + `void main(){ vec3 P,N; bend(P,N); gl_Position=uLVP*vec4(P,1.); }`;
const SHADOW_FS = HEAD + `void main(){}`;

const MAIN_FS = HEAD + FRAME + NOISE + LIGHT + `
in vec3 vP,vN,vO; in vec2 vU; in vec4 vC; flat in vec4 vM; flat in vec2 vI; flat in vec3 vA,vB; out vec4 o;
vec3 bump(vec3 N, float h){ vec3 dx=dFdx(vP),dy=dFdy(vP); float hx=dFdx(h),hy=dFdy(h); vec3 r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1);
  vec3 r=abs(det)*N-sign(det)*(hx*r1+hy*r2); float l=dot(r,r); return l>1e-20?r*inversesqrt(l):N; }
float ggx(float nh,float a){ a*=a; float d=nh*nh*(a*a-1.)+1.; return a*a/(3.1416*d*d+1e-5); }
uniform sampler2D uSetTex; uniform float uDapple;
float flower(vec2 p,float n,float r){ float a=atan(p.y,p.x),l=length(p); return smoothstep(.02,-.02,l-r*(.62+.38*cos(a*n))); }
// Colours arrive clamped: under MSAA they can overshoot at triangle edges, and pow() of a negative is a black speck.
void main(){
  int pat=int(vM.x+.5); float tr=vM.y, ro=vM.z, ao=clamp(vC.a,0.,1.), h=0., sheen=0., coat=0.; vec3 al=clamp(vC.rgb,0.,1.), em=vec3(0);
  if(pat==27){ al=texture(uSetTex,vU).rgb; }
  if(pat<18) al=pow(al,vec3(2.2)); // the pattern library below mixes in linear light
  vec3 V=normalize(uEye-vP), N=normalize(vN+vec3(0.,1e-6,0.)); if(dot(N,V)<0.) N=-N;
  vec2 vuv=clamp(vU,0.,1.); float s=vuv.x*2.-1., v=vuv.y, px=length(fwidth(vU));
  if(pat==1||pat==5){
    float fan=s*(1.+.25*vn(vec2(v*5.,vI.y))), f=26.; float ln=vn(vec2(fan*f+vn(vec2(s*6.,v*7.))*1.6,v*2.5+vI.y)); float fade=1.-smoothstep(.012,.045,px);
    float vein=smoothstep(.55,.95,ln)*fade; h=ln*.0024*(1.-smoothstep(.005,.018,px)); float mott=vn(vO.xz*9.+vO.y*7.);
    al*=1.-.16*vein; al*=.92+.16*mott; al=mix(al,al*al*1.1,.18*vein);
    sheen=.35;
    if(pat==5){ vec2 g=vec2(s*7.,v*17.); vec2 c=floor(g); float r=hash(c+3.); vec2 e=fract(g)-.5-(vec2(hash(c),hash(c+9.))-.5)*.5; float d=smoothstep(.26,.12,length(e))*step(.35,r)*smoothstep(.72,.45,v+abs(s)*.25)*smoothstep(.08,.2,v);
      al=mix(al,vec3(.28,.012,.05),d*.85); h+=d*.008; float mid=exp(-sq(s*7.)); al=mix(al,vA*.9,mid*.6*(1.-v)); }
  } else if(pat==2){
    float a=abs(s), l=v*9.-a*2.6; float lat=abs(fract(l)-.5)*2., fl=1.-smoothstep(.035,.11,fwidth(l)); float side=smoothstep(.72,1.,lat)*(1.-smoothstep(.7,1.,a)); float mid=exp(-sq(a*18.));
    float fade=1.-smoothstep(.02,.07,px); float cells=vn(vec2(s*30.,v*60.));
    h=(-(side*.0035+mid*.008)+cells*.0007)*fade*fl; al=mix(al,al*1.5+vec3(.03,.035,.01),clamp(mid*.75+side*.35,0.,1.)*mix(.4,1.,fade)); al*=.86+.28*vn(vO.xy*6.+vI.y); al*=mix(1.,.9+.2*cells,fade);
    coat=.3;
  } else if(pat==3){ float l=vn(vec2(vU.x*22.,v*8.)); al*=.82+.34*l; h=l*.003; al=mix(al,al*vec3(1.25,.8,.7),.35*vn(vec2(v*14.,vI.y))); }
  else if(pat==4){ float n=vn3(vO*70.); h=n*.0045; al*=.72+.5*n; sheen=.8; }
  else if(pat==6){ float l=sin(vU.x*64.); float fade=1.-smoothstep(.006,.02,px); h=l*.0012*fade; al*=1.+.07*l*fade; al*=.9+.2*vn(vO.xy*5.+vI.y); float mid=exp(-sq(s*14.)); al*=1.-.12*mid; }
  else if(pat==7){ em=al*(3.2+1.2*sin(uTime*2.+vI.y*9.+vO.y*13.)); }
  else if(pat==8){ al*=.95+.10*vn3(vO*70.); sheen=.4; } // a butterfly's felt wings, which flap in bend()
  else if(pat==9){ float n=fbm(vec2(vU.x*9.,vO.y*7.)), n2=vn(vec2(vU.x*4.,vO.y*36.)); al*=.55+.8*n; al=mix(al,al*1.5,.3*smoothstep(.6,.8,n2)); h=n*.02+n2*.004; }
  else if(pat==10){ float n=fbm(vO.xy*9.+vO.z*8.); al*=.95+.1*n; h=n*.004+vn(vO.xy*90.+vO.z*70.)*.0006; }
  else if(pat==11){ float n=fbm(vec2(vU.x*9.,v*5.)); al*=mix(vec3(.72),vec3(1.12),n); al=mix(al,al*al*.9,smoothstep(.12,.0,v)*.6);
    vec2 g=vec2(vU.x*34.,v*22.)+vec2(vn(vO.xy*8.),vn(vO.yz*8.))*1.4, c=floor(g); float d1=9.,d2=9.; for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ vec2 q=c+vec2(i,j); float d=length(g-q-vec2(hash(q),hash(q+7.))); if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d; }
    al*=1.-.22*smoothstep(.05,.0,d2-d1)*(1.-smoothstep(.004,.015,px)); coat=1.; }
  else if(pat==12){ vec3 q=vO*26.; vec3 c=floor(q); float r=hash3(c); float d=length(fract(q)-.5-(vec3(hash3(c+1.),hash3(c+2.),hash3(c+3.))-.5)*.5); al=mix(al,vec3(.10,.06,.04),smoothstep(.34*r,.2*r,d)*step(.45,r)*.85); float n=vn(vec2(vU.x*4.,v*60.)); h=n*.0014; al*=.93+.12*n; al=mix(al,vec3(.36,.24,.16),smoothstep(.13,.11,v+.012*vn(vU*vec2(30.,1.)))); coat=.35; }
  else if(pat==13){ float n=fbm(vO.xz*7.+vO.y*9.), n2=vn3(vO*60.); al*=.75+.45*n; al=mix(al,vec3(.72,.6,.5),.28*smoothstep(.52,.75,n)); h=n2*.004+vn(vec2(1.,vO.y*40.))*.003; }
  else if(pat==14){ // hand painted blue-and-white
    float vv=v, n=0.; vec2 g=vec2(vU.x*8.,vv*7.2); float row=floor(g.y); g.x+=mod(row,2.)*.5; vec2 c=floor(g), p=fract(g)-.5; float on=step(1.5,row)*step(row,5.5);
    float wob=vn(vU*vec2(60.,60.))*.03; float a0=hash(vec2(mod(c.x,8.),c.y))*6.28; mat2 R=mat2(cos(a0),-sin(a0),sin(a0),cos(a0)); vec2 pr=R*p;
    float f=flower(pr+wob,5.,.30), f2=flower(pr+wob,5.,.17), ct=smoothstep(.055,.04,length(pr)); n=max(n,on*(f*.55+f2*.4)); n=mix(n,0.,ct*on);
    vec2 pl=fract(g+vec2(.5,0.))-.5; float lf=smoothstep(.02,-.01,length(vec2(pl.x*2.6-sin(pl.y*7.)*.25,pl.y))-.34*(1.-abs(pl.y)*1.1)); n=max(n,on*lf*.8*(1.-f)*smoothstep(.0,.02,abs(pl.x-sin(pl.y*7.)*.1)));
    float bd=max(smoothstep(.006,.002,abs(vv-.20)),smoothstep(.006,.002,abs(vv-.845))); bd=max(bd,smoothstep(.012,.006,abs(vv-.225)));
    float sc=smoothstep(.02,0.,abs(length(vec2(fract(vU.x*28.)-.5,(vv-.15)*14.))-.42))*step(vv,.2)*step(.09,vv); float tz=smoothstep(.03,.0,abs(vv-.90-.018*sin(vU.x*175.9))-.008); n=max(max(n,bd),max(sc*.8,tz*.8*step(vv,.97)));
    n*=.75+.4*vn(vU*vec2(90.,60.)); al=mix(vec3(.86,.88,.88),mix(vec3(.05,.13,.48),vec3(.012,.03,.22),n),clamp(n,0.,1.)); coat=1.; }
  else if(pat==15){ float l=sin(vU.x*3.1416); al*=.8+.35*l; float w=vn(vec2(vU.x*160.,v*30.)); h=w*.0006; sheen=.9; }
  else if(pat>=18){
    if(pat==21&&vU.x>.42){ float a=atan(vO.x,vO.z), y=vO.y/.8, w=fwidth(y)+.004; // blue brushwork: a wave, two bands and rows of dots
      float b=smoothstep(w,-w,abs(y-1.26-.136*cos(8.*a))-.056); b=max(b,smoothstep(w,-w,abs(y-.33)-.048)); b=max(b,smoothstep(w,-w,abs(y-1.68)-.044)); float d=cos(16.*a)*cos(y*14.); b=max(b,smoothstep(.48-w*8.,.48+w*8.,d)*step(y,1.01)*step(.56,y)); al=mix(al,vec3(.22,.408,.655),b*(.86+.14*vn(vec2(a*9.,y*9.)))); }
    if(pat==22){ vec3 q=tr<.25?vO.xyz:tr<.75?vO.yxz:vO.zxy; float e=vU.y*37., a=q.y+q.z, fd=1.-smoothstep(.006,.03,length(fwidth(vO.xy))); // planks: q.x runs along the grain
      float g=vn(vec2(q.x*1.1+e,a*13.+e)), r=sin(a*26.+vn(vec2(q.x*.9+e,a*2.6))*11.); al*=.885+.15*g+.035*r+.08*(vn(vec2(q.x*3.+e,a*60.))-.5)*fd; al=mix(al,al*vec3(1.05,.95,.82),vn(vec2(q.x*.6+e,a*2.))*.5); }
    else if(pat==23){ al*=.93+.10*fbm(vO.xy*1.1+vO.z)+.035*vn(vO.xy*11.+vO.z*9.); }
    else if(pat==24||pat==25){ vec2 g=abs(vN.y)>.5?vO.xz:abs(vN.z)>.5?vO.xy:vO.zy; float d,r; 
      if(pat==25){ g*=vec2(1.55,3.1); float row=floor(g.y); g.x+=mod(row,2.)*.5; vec2 c=floor(g), f=abs(fract(g)-.5); r=hash(c); d=min((.5-f.x)*2.,.5-f.y)*1.2+.03*(vn(g*7.)-.5); }
      else { g*=1.25; vec2 c=floor(g); float d1=9.,d2=9.; r=0.; for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ vec2 q=c+vec2(i,j); float l=length(g-q-.15-.7*vec2(hash(q),hash(q+7.))); if(l<d1){ d2=d1; d1=l; r=hash(q+3.); } else if(l<d2) d2=l; } d=(d2-d1)*.7; }
      al*=mix(vec3(.90,.86,.84),vec3(1.07,1.05,1.),r)*(.95+.1*fbm(g*3.)); al*=mix(vec3(.74,.70,.68),vec3(1.),smoothstep(.015,.085,d)); al*=1.+.05*smoothstep(.2,.09,d)*smoothstep(.05,.09,d); }
    else if(pat==26){ vec2 g=vO.xy*46.+vO.z*20.; float fd=1.-smoothstep(.2,.8,length(fwidth(g))); al*=1.-.13*fd*(1.-sin(g.x)*sin(g.y))*.5; al*=.93+.13*fbm(vO.xy*3.); }
    if(pat!=27) al*=clamp(vU.x,0.,1.)*1.5; }
  if(pat==2||pat==3||pat==6) al=mix(al,vec3(dot(al,vec3(.3,.6,.1))),.2);
  if(h!=0.) N=bump(N,h);
  float shine=pat>=18?ro:coat>.5?.7:ro<.3?.8:pat==15?.39:coat*.3; if(pat<18) al=pow(max(al,0.),vec3(1./2.2));
  float NV=clamp(dot(N,V),0.,1.), nl=dot(N,uSun), sky=N.y*.5+.5, shade=1.-shadow(vP+N*.03,1.7,.0022,0.);
  float dif=.769+.151*sky+.21*nl+.045*abs(nl), sp=pow(clamp(dot(N,normalize(V+uSun)),0.,1.),shine>.5?54.:13.);
  vec3 c=al*(vec3(.99,.949,.968)*dif+vec3(.04,.035,.01)*sky); c+=vec3(1.,.91,.73)*(.055+shine*.34)*sp;
  c+=pow(1.-NV,3.)*vec3(.19,.132,.102)*(.6+sky); c*=mix(vec3(1.),mix(vec3(.79,.705,.766),vec3(.87,.785,.755),uDapple),shade); c+=vec3(.074,.042,.032)*(1.-sky);
  if(uDapple>.01){ vec2 q=vP.xz-uSun.xz/uSun.y*vP.y+vP.xy*.12; float d=vn(q*.9+uTime*.02)*.62+vn(q*2.6-uTime*.03)*.38; d=smoothstep(.47,.60,d)*(1.-shade)*(.35+.65*clamp(nl*1.6,0.,1.)); c*=mix(vec3(1.),mix(vec3(.93,.895,.90),vec3(1.15,1.09,.95),d),uDapple); } // sun through leaves
  c*=mix(vec3(.74,.62,.68),vec3(1.),mix(ao,1.,.25)); c-=max(c-.9,0.)*.44; c*=uLight;
  if(pat==27&&tr>.5) c=mix(c,al*vec3(1.08,1.03,.96),.62-.42*uNight); // wallpaper stays bright inside a room, and leaves the evening to the lamps
  else if(pat==27&&tr>.2) c=mix(al,al*uRoom,.9)*1.04; // the garden seen through a window
  vec3 ld=uLampP.xyz-vP; float l2=dot(ld,ld); c+=al*uLampC*(clamp(dot(N,normalize(ld))*.7+.4,0.,1.))/(.9+l2)*mix(ao,1.,.3);
  c+=vI.x*(vec3(.09,.072,.054)+vec3(.30,.24,.18)*pow(1.-NV,2.6));
  c=pow(clamp(c,0.,1.4),vec3(2.2))+em; if(!(c.r>=0.&&c.g>=0.&&c.b>=0.)) c=al*al*.6;
  o=vec4(min(c,vec3(24.)),1.);
}`;

// Glass: refraction from the resolved scene copy, absorption, crisp window reflections.
const GLASS_FS = HEAD + FRAME + NOISE + LIGHT + `
in vec3 vP,vN,vO; in vec2 vU; in vec4 vC; flat in vec4 vM; flat in vec2 vI; flat in vec3 vA,vB; out vec4 o;
uniform sampler2D uScene; uniform vec2 uRes; uniform float uSide; 
void main(){
  vec3 V=normalize(uEye-vP), N=normalize(vN); float f=dot(N,V); if(f*uSide<0.) discard; if(f<0.) N=-N; float NV=abs(f);
  int pat=int(vM.x+.5); vec2 uv=gl_FragCoord.xy/uRes; vec3 tint=clamp(vC.rgb,.001,1.);
  float edge=pow(1.-NV,2.2); vec4 vn4=uVP*vec4(N,0.); vec2 off=-vn4.xy*(.010+.05*edge)*(pat==1?.35:1.); 
  float sd=0.; if(pat==2){ sd=smoothstep(.90,.99,vn(vU*vec2(120.,90.))); }
  vec3 bg=textureLod(uScene,clamp(uv+off,.002,.998),pat==3?3.2:edge*.7).rgb;
  vec3 R=reflect(-V,N); float F=.04+.96*pow(1.-NV,5.);
  if(pat==1){ // water: surface disc
    vec3 c=bg*vec3(.93,.98,.97); c+=env(R,.03)*(.05+.7*F); o=vec4(c,1.); return; }
  float th=.35+1.7*edge; vec3 c=bg*pow(tint,vec3(th)); c*=mix(1.,.82,smoothstep(.55,1.,edge));
  if(pat==3) c=mix(c,env(N,1.)*tint*.9,.35);
  vec3 H=normalize(uSun+V); c+=env(R,.03)*F*1.25+env(R,.06)*.035+uSunC*pow(clamp(dot(N,H),0.,1.),420.)*5.*step(0.,uSide);
  c+=tint*env(-N,.8)*.05; c+=sd*.2;
  o=vec4(c,1.);
}`;

const QUAD_VS = HEAD + `out vec2 uv,uvq; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=uvq=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

// Bloomroom's painted garden room. The wall stands upright at the back edge of the table and the wood lies flat,
// so real shadows fall on it and the room keeps its depth when the camera tilts. Drawn after everything that stands in the room, as WALL,
// TABLE or, for a built SET, only the garden far behind it. None of them computes its depth, so whatever stands in front saves the work behind it.
const ROOM_FS = HEAD + FRAME + NOISE + LIGHT + `
out vec4 o; uniform vec2 uRes; uniform float uDisc; uniform vec4 uSet; uniform vec3 uSpan; uniform sampler2D uPlate, uSetTex; // uSpan: world width, wall height and centre of the painting
#define uv (gl_FragCoord.xy/uRes)
const float SEAM=.6050, FRONT=.945, ZT=-5.2, ZF=7.6;
vec3 sated(vec3 c){ return mix(vec3(dot(c,vec3(.3,.59,.11))),c,uSat); }
vec3 paint(vec2 q){ q.x=1.-abs(1.-mod(q.x,2.)); return sated(texture(uPlate,q).rgb); } // mirrored past its sides
vec3 night(vec3 pw){ vec3 g=vec3(0); for(int i=0;i<14;i++){ float k=float(i); vec2 e=vec2(-5.6+k*.86,2.9+sin(k*1.3)*.62-.012*sq(k-7.)); float r=.13+.08*hash(vec2(k,3.)), d=length(pw.xy-e); g+=smoothstep(r+.04,r-.04,d)*(.6+.4*smoothstep(0.,r,d))*mix(vec3(1.,.58,.26),vec3(1.,.80,.48),hash(vec2(k,1.)))*(.55+.2*sin(uTime*.7+k*2.)); } return g; }
vec3 weather(vec3 c, vec3 pw){ c*=uRoom; if(uNight>.01) c+=night(pw)*uNight*.55; if(uRain>.01){ float r=vn(vec2(pw.x*7.,pw.y*1.1+uTime*.7))*vn(vec2(pw.x*13.+3.,pw.y*.8+uTime*1.2)); c*=1.+uRain*(r-.25)*.35; } return c; }
void main(){
  vec4 a=uInvVP*vec4(uv*2.-1.,-1.,1.), b=uInvVP*vec4(uv*2.-1.,1.,1.); vec3 ro=a.xyz/a.w, rd=normalize(b.xyz/b.w-ro), c;
#ifdef SET // uSet: centre x, bottom y, width
  vec3 g=ro+rd*(-9.-ro.z)/rd.z; vec2 k=vec2((g.x-uSet.x)/uSet.z+.5,1.-(g.y-uSet.y)/(uSet.z*.594)); k.x=1.-abs(1.-mod(k.x,2.)); k.y=clamp(abs(k.y),.005,.995); c=weather(sated(textureLod(uSetTex,k*vec2(1.,.4639),0.).rgb),g);
#endif
#ifdef WALL
  vec3 p=ro+rd*(ZT-ro.z)/rd.z; float wy=max(p.y,0.)/uSpan.y; c=weather(paint(vec2((p.x-uSpan.z)/uSpan.x+.5,SEAM-.002-(SEAM-.004)*(1.-abs(1.-mod(wy,2.))))),p);
#endif
#ifdef TABLE
  vec3 p=ro+rd*ro.y/max(-rd.y,1e-5); float tz=(p.z-ZT)/(ZF-ZT); tz=1.-abs(1.-mod(tz,2.)); c=paint(vec2((p.x-uSpan.z)/uSpan.x+.5,mix(SEAM+.002,FRONT,tz)));
  float r=length(p.xz), sh=1.-mix(shadow(p+vec3(0,.01,0),2.4,.001,.5),shadow(p+vec3(0,.01,0),7.,.001,1.),.5);
  c*=mix(vec3(1.),vec3(.72,.55,.45),sh*.72*(1.-.35*uRain)); // cast shadow, then the soft pool under the vase
  float d=max(r-uDisc,0.); c*=1.-vec3(.30,.42,.50)*exp(-d*4.2)*.9; c*=1.-vec3(.07,.11,.14)*exp(-d*1.1);
  float g=vn(vec2(p.x*3.+vn(p.xz*2.)*2.,p.z*46.)); c*=.985+.03*g; c*=uWood;
  vec3 ld=uLampP.xyz-p; float l2=dot(ld,ld); c+=c*uLampC*1.4*(.25+clamp(normalize(ld).y,0.,1.))/(.7+l2);
#endif
  o=vec4(pow(clamp(c,0.,1.3),vec3(2.2)),1.);
}`;

const MOTE_VS = HEAD + FRAME + `out float vA; uniform float uPx; uniform vec4 uSet;
float h(float n){ return fract(sin(n*91.7)*43758.5); }
void main(){ float i=float(gl_VertexID); vec3 p=vec3(h(i)*9.-4.5,h(i+.3)*6.,h(i+.7)*6.-2.5); p.x+=sin(uTime*.11+i)*.7; if(uSet.w>.5) p.x=uEye.x+mod(p.x-uEye.x+4.5,9.)-4.5; p.y=mod(p.y+uTime*.045*(.5+h(i+.1)),6.); p.z+=cos(uTime*.09+i*1.7)*.6;
  gl_Position=uVP*vec4(p,1.); float d=gl_Position.w; float bl=abs(d-9.); gl_PointSize=uPx*(.012+.010*bl)*h(i+.5)*2.; vA=(.10+.3*h(i+.9))/(1.+bl*1.2)*(.6+.4*sin(uTime*.6+i*3.))*smoothstep(0.,.6,p.y)*smoothstep(6.,5.,p.y); }`;
const MOTE_FS = HEAD + FRAME + `in float vA; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; o=vec4(vec3(1.,.95,.78)*vA*smoothstep(1.,.3,d),0.); }`;

// Slanting sunbeams, laid over the finished scene.
const BEAM_FS = HEAD + FRAME + NOISE + `in vec2 uv; out vec4 o; uniform vec2 uRes; uniform float uBeam;
void main(){ vec2 q=(uv-vec2(.02,1.1))*vec2(uRes.x/uRes.y,1.); float a=atan(q.x,-q.y), l=length(q); float b=smoothstep(.35,.75,vn(vec2(a*9.+uTime*.02,1.))*.6+vn(vec2(a*23.-uTime*.03,4.))*.4)*smoothstep(1.5,.15,l)*smoothstep(-.1,.35,a)*smoothstep(1.5,.9,a);
  o=vec4(vec3(1.,.86,.55)*b*uBeam,0.); }`;

const AO_FS = HEAD + `in vec2 uvq; out vec4 o; uniform sampler2D uDepth; uniform mat4 uP,uIP; uniform vec2 uPix;
vec3 pos(vec2 q){ q=(floor(q/uPix+.001)+.5)*uPix; q=clamp(q,uPix*.5,1.-uPix*.5); float d=textureLod(uDepth,q,0.).r; vec4 p=uIP*vec4(vec3(q,d)*2.-1.,1.); return p.xyz/p.w; }
void main(){ vec2 uv=(floor(uvq/uPix+.001)+.5)*uPix; vec3 p=pos(uv); if(p.z<-38.){ o=vec4(1); return; }
  vec3 r=pos(uv+vec2(uPix.x,0)),l=pos(uv-vec2(uPix.x,0)),t=pos(uv+vec2(0,uPix.y)),b=pos(uv-vec2(0,uPix.y));
  vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b; vec3 n=normalize(cross(dx,dy));
  float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=0.; const float R=.42; vec2 pr=vec2(uP[0][0],uP[1][1])*.5*R/-p.z;
  for(int i=0;i<10;i++){ float k=(float(i)+.6)/10.; float g=a+k*6.2832*2.4; vec3 q=pos(uv+vec2(cos(g),sin(g))*pr*k)-p; float d=dot(q,q); s+=max(0.,dot(q,n)-.018)/(d+.012)*max(0.,1.-d/(R*R)); }
  o=vec4(clamp(1.-s*.052*3.2*R,0.,1.),0,0,1); }`;
const BLUR_FS = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir;
void main(){ vec4 c=texture(uT,uv)*.227; c+=(texture(uT,uv+uDir*1.385)+texture(uT,uv-uDir*1.385))*.316; c+=(texture(uT,uv+uDir*3.231)+texture(uT,uv-uDir*3.231))*.0703; o=c; }`;
const DOWN_FS = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir; uniform float uThr;
void main(){ vec3 c=vec3(0); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=min(textureLod(uT,uv+d*uDir,0.).rgb,vec3(6.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(uThr,uThr+1.2,l),1.); }`;
// A camera's lens, for photos: what is nearer or farther than the focus melts away. uLens: distance in focus, strength, widest blur in pixels, how many looks around.
const LENS_FS = HEAD + NOISE + `in vec2 uv; out vec4 o; uniform sampler2D uT,uAO,uDepth; uniform mat4 uIP; uniform vec2 uPix; uniform vec4 uLens;
float far(vec2 q){ vec4 p=uIP*vec4(vec3(q,textureLod(uDepth,q,0.).r)*2.-1.,1.); return -p.z/p.w; }
float blur(float z){ return min(abs(1./uLens.x-1./z)*uLens.y,1.)*uLens.z; }
vec3 at(vec2 q){ return min(textureLod(uT,q,0.).rgb,vec3(4.))*pow(vec3(textureLod(uAO,q,0.).r),vec3(.55,.75,.72)); }
void main(){ float z=far(uv), b=blur(z), n=1., a=6.2832*hash(gl_FragCoord.xy); vec3 c=at(uv); float N=uLens.w; // a spiral whose steps all cover the same area, begun elsewhere in every pixel
  for(float i=.7; i<N; i++){ float r=uLens.z*sqrt(i/N), g=a+i*2.39996; vec2 q=uv+vec2(cos(g),sin(g))*uPix*r; float zq=far(q), bq=blur(zq); if(zq>z) bq=min(bq,b*2.); c+=mix(c/n,at(q),smoothstep(r-.5,r+.5,bq)); n+=1.; }
  o=vec4(c/n,1.); }`;
const POST_FS = HEAD + NOISE + `in vec2 uv; out vec4 o; uniform sampler2D uT,uAO,uB1,uB2; uniform vec3 uTint; uniform float uHasAO,uGrain,uAlpha; uniform vec2 uRes;
void main(){ vec4 s=texture(uT,uv); vec3 c=s.rgb; if(uHasAO>.5){ float a=texture(uAO,uv).r; c*=pow(vec3(a),vec3(.55,.75,.72)); }
  c+=texture(uB1,uv).rgb*.10; c=mix(c,texture(uB2,uv).rgb,uAlpha>.5?0.:.07);
  if(uAlpha<.5){ vec2 q=(uv-.5)*vec2(min(uRes.x/uRes.y,1.4),1.); c*=mix(vec3(1),uTint,smoothstep(.25,.95,length(q))); }
  vec3 k=max(c-.86,0.); c=min(c,.86)+.14*(1.-exp(-k/.14)); c=pow(max(c,0.),vec3(1./2.2)); // only the brightest whites are rolled off
  c+=(hash(gl_FragCoord.xy)-.5)*uGrain; o=vec4(c,1.); if(uAlpha>.5){ float a=1.-smoothstep(.0,.004,texture(uAO,uv).r-.995); o=vec4(c*a,a); } }`;

const FAR_VS = HEAD + `void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,.99998,1.); }`;
const TABLE_VS = HEAD + FRAME + `void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=uVP*vec4(p.x*70.-35.,0.,mix(-5.2,30.,p.y),1.); }`;

export const SRC = { FAR_VS, TABLE_VS, MAIN_VS, MAIN_FS, SHADOW_VS, SHADOW_FS, GLASS_FS, QUAD_VS, ROOM_FS, MOTE_VS, MOTE_FS, BEAM_FS, AO_FS, BLUR_FS, DOWN_FS, LENS_FS, POST_FS };
