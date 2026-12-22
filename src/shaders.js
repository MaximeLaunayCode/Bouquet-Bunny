// All GLSL lives here. HDR forward pass, soft shadow map, half-res AO, bloom, filmic composite.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
`;

const FRAME = `
uniform mat4 uVP, uLVP, uInvVP;
uniform vec3 uEye, uSun, uSunC, uSky, uGround, uWall, uWall2, uFrame, uOut1, uOut2, uOut3;
uniform vec4 uLampP; uniform vec3 uLampC;
uniform float uTime, uYaw, uRimY, uRimR, uBaseR, uFoot, uNight, uRain;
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
// Sun through moving leaves: soft bright patches.
float dapple2(vec2 q){ float t=uTime*.07; q+=vec2(vn(q*1.7+t),vn(q*1.7+5.-t))*.55; float n=vn(q*1.5+vec2(t,-t*.6))*.62+vn(q*3.4-t)*.38; return smoothstep(.44,.66,n); }
float dapple(vec3 p){ return dapple2((p.xz-uSun.xz/uSun.y*p.y)*vec2(.95,1.05)); }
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
  vec3 T=normalize((b-a)*s*s+2.*(c-b)*s*t+(d-c)*t*t+vec3(0,1e-5,0));
  vec3 X=normalize(i4.xyz-T*dot(T,i4.xyz)), Z=cross(X,T);
  float k=cut<0.?0.:1.;
  if(tm>0.){ // florists strip leaves below the water line, and the glass holds the stems in
    float r=length(q.xz); if(t<tm){ float m=mix(uBaseR,uRimR,clamp(q.y/uRimY,0.,1.))*.84; if(r>m) q.xz*=m/r; }
    if(pat!=3.) k*=mix(max(smoothstep(uRimY-.08,uRimY+.38,q.y),smoothstep(uRimR*.9,uRimR*1.35,r)),1.,smoothstep(.8,.93,t)); }
  P=q+(X*p.x+Z*p.z)*k+T*max(p.y,0.); if(tm>0.&&uBlooms>.5&&(airy||(aP.y<0.&&(pat==2.||pat==6.)))) P=mix(P,dodge(P,seed,.015),smoothstep(tm+.02,tm+.2,t)); N=normalize(X*n.x+T*n.y+Z*n.z);
  float cy=cos(uYaw),sy=sin(uYaw); P.xz=mat2(cy,-sy,sy,cy)*P.xz; N.xz=mat2(cy,-sy,sy,cy)*N.xz;
}
`;

const MAIN_VS = HEAD + FRAME + BEND + `
out vec3 vP,vN,vO; out vec2 vU; out vec4 vC; flat out vec4 vM; flat out vec2 vI; flat out vec3 vA,vB;
void main(){ vec3 P,N; bend(P,N); vP=P; vN=N; vO=aP; vU=aU;
  vec3 c=aC.rgb; vec3 w=c/max(c.r+c.g+c.b,.001);
  vC=vec4(aM.w==1u? i5.rgb*w.x+i6.rgb*w.y+i7.rgb*w.z : pow(c,vec3(2.2)), aC.a);
  vA=i5.rgb; vB=i6.rgb; vM=vec4(float(aM.x),float(aM.y)/255.,float(aM.z)/255.,float(aM.w)); vI=vec2(i3.w,i2.w);
  gl_Position=uVP*vec4(P,1.); }`;

const SHADOW_VS = HEAD + FRAME + BEND + `void main(){ vec3 P,N; bend(P,N); gl_Position=uLVP*vec4(P,1.); }`;
const SHADOW_FS = HEAD + `void main(){}`;

const MAIN_FS = HEAD + FRAME + NOISE + LIGHT + `
in vec3 vP,vN,vO; in vec2 vU; in vec4 vC; flat in vec4 vM; flat in vec2 vI; flat in vec3 vA,vB; out vec4 o;
vec3 bump(vec3 N, float h){ vec3 dx=dFdx(vP),dy=dFdy(vP); float hx=dFdx(h),hy=dFdy(h); vec3 r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1);
  vec3 r=abs(det)*N-sign(det)*(hx*r1+hy*r2); float l=dot(r,r); return l>1e-20?r*inversesqrt(l):N; }
float ggx(float nh,float a){ a*=a; float d=nh*nh*(a*a-1.)+1.; return a*a/(3.1416*d*d+1e-5); }
float flower(vec2 p,float n,float r){ float a=atan(p.y,p.x),l=length(p); return smoothstep(.02,-.02,l-r*(.62+.38*cos(a*n))); }
// Colours arrive clamped: under MSAA they can overshoot at triangle edges, and pow() of a negative is a black speck.
void main(){
  int pat=int(vM.x+.5); float tr=vM.y, ro=vM.z, ao=clamp(vC.a,0.,1.), h=0., sheen=0., coat=0.; vec3 al=clamp(vC.rgb,0.,1.), em=vec3(0);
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
  else if(pat==8){ // butterfly wing: scales, veins, dark margin with pale dots
    float r=length(vec2(s,v-.05)); float edge=smoothstep(.70,.86,max(abs(s)*.95,v)); float ve=smoothstep(.07,.02,abs(fract(atan(s,v+.12)*3.2+.5)-.5)); 
    vec3 dk=vec3(.012,.009,.014); al=mix(vB,vA,smoothstep(.15,.85,v)); al=mix(al,dk,max(edge,ve*.85)); vec2 g=vec2(s*5.,v*6.); float dt=smoothstep(.2,.1,length(fract(g)-.5))*smoothstep(.8,.9,max(abs(s),v)); al=mix(al,vec3(.9),dt); al*=.85+.3*hash(floor(vU*220.)); sheen=.5; }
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
  else if(pat==16){ float n=fbm(vO.xz*1.6+3.), m=abs(fbm(vO.xz*2.3+n*2.4)-.47); float vein=smoothstep(.05,.0,m)*.6+smoothstep(.16,.0,m)*.25; al=mix(vec3(.63,.59,.52),vec3(.40,.35,.32),vein*.7); al*=.94+.1*n; float fr=max(length(vO.xz)-uFoot,0.); float ct=1.-.6*exp(-fr*7.); ao*=ct; al*=mix(1.,ct,.5); coat=.8; }
  else if(pat==17){ vec2 q=vO.xz; float g=fbm(vec2(q.x*1.3+fbm(q*1.1)*1.2,q.y*13.)), r=sin(g*24.); al*=.72+.5*g; al*=1.-.12*r*r; h=g*.006; }
  if(pat==2||pat==3||pat==6) al=mix(al,vec3(dot(al,vec3(.3,.6,.1))),.2);
  if(h!=0.) N=bump(N,h);
  float NV=clamp(dot(N,V),.001,1.), nl=dot(N,uSun);
  float sh=shadow(vP+N*.045,1.9,.0022,0.);
  float dp=(1.-uRain)*(1.-uNight*.6); sh*=mix(1.,mix(tr>.01?.80:.60,1.18,dapple(vP)),dp);
  vec3 L=uSun,H=normalize(L+V);
  float wrap=tr>.01?.28:.06; float dif=clamp((nl+wrap)/(1.+wrap),0.,1.); dif*=dif*(.4)+.6;
  al=max(al,0.); vec3 aoC=pow(vec3(ao),max(vec3(.6),1.35-al*.6)); // light bouncing between petals keeps their colour
  if(vM.w>.5) al*=.86;
  vec3 c=al*uSunC*1.5*dif*sh*mix(.35,1.,ao);
  if(tr>.01){ float back=clamp(-nl*.75+.35,0.,1.); float sh2=mix(sh,shadow(vP+L*.12,3.6,.0015,.6),.6); vec3 tc=pow(al,vec3(1.25))*1.25; c+=tc*uSunC*.95*back*sh2*tr*mix(.45,1.,ao); c+=tc*env(-N,1.)*tr*.35*aoC; }
  c+=al*env(N,1.)*aoC*.80;
  float F=.04+.96*pow(1.-NV,5.)*(1.-ro*.75); float a=max(ro,.06);
  vec3 sp=vec3(ggx(clamp(dot(N,H),0.,1.),a)*(.04+.4*pow(1.-clamp(dot(V,H),0.,1.),5.))*clamp(nl,0.,1.)*sh)*uSunC*1.5;
  sp+=env(reflect(-V,N),ro)*F*mix(ao,1.,.2)*(1.-ro*.55)*(pat==2?.45:1.);
  if(coat>0.){ vec3 Nc=normalize(mix(normalize(vN)*(dot(vN,V)<0.?-1.:1.),N,.25)); float Fc=(.04+.96*pow(1.-clamp(dot(Nc,V),0.,1.),5.))*coat; vec3 r=env(reflect(-V,Nc),pat==2?.4:.05); c*=1.-Fc*.7; sp+=r*Fc*ao*(pat==2?.7:1.3)+vec3(ggx(clamp(dot(Nc,H),0.,1.),pat==2?.35:.11))*.05*coat*sh*uSunC*clamp(nl,0.,1.); }
  c+=sp; c+=sheen*pow(1.-NV,3.)*mix(al,vec3(1),.25)*env(N,1.)*ao*.55;
  vec3 ld=uLampP.xyz-vP; float l2=dot(ld,ld); c+=al*uLampC*(clamp(dot(N,normalize(ld))*.7+.3+tr*.3,0.,1.))/(.35+l2)*mix(ao,1.,.3);
  c+=em; c+=vI.x*(vec3(1.,.93,.82)*pow(1.-NV,2.6)*.32+al*.22);
  if(!(c.r>=0.&&c.g>=0.&&c.b>=0.)) c=al*.4;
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

// Table and wall, drawn as one analytic full-screen pass with out-of-focus depth.
const ROOM_FS = HEAD + FRAME + NOISE + LIGHT + `
in vec2 uv; out vec4 o; uniform float uDisc; uniform vec3 uTable;
float leaf(vec2 p,float a,float s){ float c=cos(a),n=sin(a); p=mat2(c,-n,n,c)*p/s; p.y=abs(p.y); return smoothstep(.25,-.25,p.y-.34*(1.-p.x*p.x))*step(abs(p.x),1.1); }
// window light with drifting leaf shadows, used on the table in the evening
float gobo(vec2 p,float b){ p.x+=p.y*.32; float g=0.; vec2 q=p; 
  g=sbox(vec2(abs(q.x)-.78,abs(q.y)-.95),vec2(.68,.84),b);
  float w=uTime*.22, l=0.; for(int i=0;i<9;i++){ float k=float(i); vec2 c=vec2(-1.7+k*.27+sin(w+k)*.05,1.55-k*.13+cos(w*1.3+k*1.7)*.05-mod(k,3.)*.42); l=max(l,leaf(p-c,-.7+sin(w*.8+k*2.1)*.16+mod(k,2.)*1.1,.46)); }
  return g*(1.-.72*l); }
// The garden outside, far out of focus: haze, sunlit foliage, a few flower-coloured patches, near leaves.
vec3 garden(vec2 p){
  float t=uTime*.05; vec2 w=vec2(vn(p*.5+t),vn(p*.5+9.-t))*1.2; float big=vn(p*.42+w), mid=vn(p*1.05+w*1.4+4.), sm=vn(p*2.1+w+11.);
  vec3 c=mix(uOut2,uOut1,smoothstep(.28,.98,big*.62+mid*.34+p.y*.040)); c=mix(c,uOut2*1.25,.55*smoothstep(.35,.9,mid)*smoothstep(.1,.8,sm)); c=mix(c,uOut2*vec3(.62,.78,.7),.40*smoothstep(.45,.9,vn(p*.9+w+31.))); c+=uOut1*.35*smoothstep(.4,.95,sm)*mid;
  c=mix(c,uOut3,.6*smoothstep(.56,.78,vn(p*vec2(1.5,.8)+21.))*smoothstep(4.2,1.2,p.y));
  for(int i=0;i<12;i++){ float k=float(i), h=hash(vec2(k,4.)); vec2 q=vec2(2.7-k*.36+h*.5-step(8.,k)*3.6,7.1-mod(k*1.7,3.4)-h*.6); q+=vec2(sin(uTime*.5+k),cos(uTime*.42+k*2.))*.05; float l=leaf(p-q,-1.1+h*1.5+sin(uTime*.6+k*1.3)*.08,.50+.2*h); c=mix(c,mix(uOut2*1.25,uOut1,.08+.42*h),l*.75); }
  if(uNight>.01){ vec3 bc=vec3(0); for(int i=0;i<16;i++){ float k=float(i); vec2 q=vec2(-7.+k*.9,4.8+sin(k*1.3)*.75-.012*sq(k-8.)); float r=.24+.1*hash(vec2(k,3.)), d=length(p-q); bc+=smoothstep(r+.05,r-.05,d)*(.6+.4*smoothstep(0.,r,d))*mix(vec3(1.,.38,.08),vec3(1.,.62,.22),hash(vec2(k,1.)))*(.55+.25*sin(uTime*.7+k*2.)); } c+=bc*uNight*.5; }
  if(uRain>.01){ float r=vn(vec2(p.x*5.,p.y*.9+uTime*.5))*vn(vec2(p.x*9.+3.,p.y*.7+uTime*.9)); c*=1.+uRain*(r-.25)*.7; }
  return c; }
// A painted window with its sill, softly blurred, in a plaster wall.
vec3 wall(vec2 p){
  const float X1=2.75, X0=-8.4, Y0=.95, CW=2.3, CH=2.55; vec3 c=mix(uWall2,uWall,smoothstep(-1.,6.,p.y))*(.97+.05*fbm(p*2.));
  c*=1.-.16*smoothstep(1.2,.0,abs(p.x-X1-.35)); c+=uSunC*uWall*.16*smoothstep(.3,.8,vn(p*.7+uTime*.03))*(1.-uRain)*(1.-uNight*.8);
  float outer=sbox(p-vec2((X0+X1)*.5,Y0+6.),vec2((X1-X0)*.5+.42,6.45),.05), pane=sbox(p-vec2((X0+X1)*.5,Y0+6.),vec2((X1-X0)*.5,6.),.07);
  float dx=mod(p.x-X1+CW*.5,CW)-CW*.5, dy=mod(p.y-Y0-CH*.86+CH*.5,CH)-CH*.5; float bx=1.-smoothstep(.10,.21,abs(dx)), by=1.-smoothstep(.10,.21,abs(dy)); float bar=max(bx,by);
  vec3 fr=uFrame*(.90+.05*vn(p*3.)); vec3 f=fr*(.86+.20*smoothstep(-.4,.4,p.x-X1)+.12*dapple2(p*.9+3.)*(1.-uRain));
  f=mix(f,fr*.70,smoothstep(.16,.0,abs(p.x-X1-.14))*.5); vec3 m=fr*(.88+.30*smoothstep(.13,-.13,mix(dx,-dy,smoothstep(-.4,.4,by-bx))));
  vec3 g=garden(p); g*=1.-.18*smoothstep(.34,.12,min(abs(dx),abs(dy)));
  vec3 inn=mix(g,m,bar); inn+=uOut1*.10; // light spilling round the bars
  c=mix(c,f,outer); c=mix(c,inn,pane);
  for(int i=0;i<14;i++){ float k=float(i), h=hash(vec2(k,8.)), s=mod(k,2.)*2.-1.; // a trailing plant down the edge of the frame
    vec2 q=vec2(X1+.62+.10*sin(k*.9)+s*.17+sin(uTime*.45+k*.35)*.035,8.1-k*.27); c=mix(c,mix(uOut2*.8,uOut1*.85,.12+.45*h),leaf(p-q,-1.57+s*(.55+.3*h)+sin(uTime*.5+k)*.06,.36+.12*h)*.8); }
  float sill=sbox(p-vec2((X0+X1)*.5,Y0-.33),vec2((X1-X0)*.5+.75,.30),.05); vec3 sc=fr*mix(.72,1.12,smoothstep(Y0-.36,Y0-.12,p.y)); sc+=uSunC*uFrame*.28*dapple2(p*vec2(.7,1.6)+7.)*smoothstep(Y0-.3,Y0-.1,p.y)*(1.-uRain); c=mix(c,sc,sill);
  c*=1.-.25*smoothstep(Y0-.62,Y0-.75,p.y)*smoothstep(Y0-1.5,Y0-.7,p.y);
  c+=uOut1*uSunC*.07*smoothstep(7.,0.,length((p-vec2(-1.5,5.5))*vec2(.7,1.)))*(1.-uNight*.7);
  return c; }
void main(){
  vec4 a=uInvVP*vec4(uv*2.-1.,-1.,1.), b=uInvVP*vec4(uv*2.-1.,1.,1.); vec3 ro=a.xyz/a.w, rd=normalize(b.xyz/b.w-ro);
  const float ZW=-7.5, ZT=-5.2; float tw=(ZW-ro.z)/rd.z; vec3 pw=ro+rd*tw;   float tt=rd.y<0.?-ro.y/rd.y:1e5; vec3 p=ro+rd*tt; float on=rd.y<0.?smoothstep(ZT-.16,ZT+.16,p.z):0.; vec3 c=on<1.?wall(pw.xy):vec3(0); float dep=.99999;
  if(on>0.){
    float far=smoothstep(1.5,-5.,p.z); float pl=p.z*.42+40.; float id=floor(pl), f=fract(pl); vec2 q=vec2(p.x*.55+hash(vec2(id,2.))*20.,p.z*3.4+id*7.);
    float g=fbm(vec2(q.x+fbm(q*vec2(.6,.5))*1.5,q.y*2.2)); float ring=sin(g*21.+q.x*.6); vec3 t=uTable*(.66+.62*g)*(1.-.10*ring*ring*(1.-far))*(.9+.2*hash(vec2(id,5.)));
    t*=1.-.38*smoothstep(.02,.004,min(f,1.-f))*(1.-far);
    float r=length(p.xz), sh=mix(shadow(p+vec3(0,.01,0),2.4,.001,.5),shadow(p+vec3(0,.01,0),6.,.001,1.),.5); 
    float ao=1.-.62*exp(-max(r-uDisc,0.)*3.2); ao*=1.-.25*exp(-max(r-uDisc,0.)*.9);
    float gb=mix(dapple(p),gobo(vec2((p.x+1.2)*.36,(p.z+.4)*.40),.07),uNight*.6); float key=mix(.55,1.16,gb*(1.-uRain)+uRain*.3);
    vec3 lit=t*uSunC*1.7*uSun.y*sh*key+t*env(vec3(0,1,0),1.)*ao*.9;
    vec3 R=reflect(rd,vec3(0,1,0)); float F=.03+.6*pow(1.-clamp(-rd.y,0.,1.),5.); lit+=env(R,.45)*F*ao*(.6+.6*g);
    vec3 ld=uLampP.xyz-p; float l2=dot(ld,ld); lit+=t*uLampC*clamp(normalize(ld).y,0.,1.)/(.35+l2);
    c=mix(c*.96,lit,on); vec4 cp=uVP*vec4(p,1.); if(on>.5) dep=cp.z/cp.w*.5+.5; }
  o=vec4(c,1.); gl_FragDepth=dep;
}`;

const MOTE_VS = HEAD + FRAME + `out float vA; uniform float uPx;
float h(float n){ return fract(sin(n*91.7)*43758.5); }
void main(){ float i=float(gl_VertexID); vec3 p=vec3(h(i)*9.-4.5,h(i+.3)*6.,h(i+.7)*6.-2.5); p.x+=sin(uTime*.11+i)*.7; p.y=mod(p.y+uTime*.045*(.5+h(i+.1)),6.); p.z+=cos(uTime*.09+i*1.7)*.6;
  gl_Position=uVP*vec4(p,1.); float d=gl_Position.w; float bl=abs(d-9.); gl_PointSize=uPx*(.012+.010*bl)*h(i+.5)*2.; vA=(.10+.3*h(i+.9))/(1.+bl*1.2)*(.6+.4*sin(uTime*.6+i*3.))*smoothstep(0.,.6,p.y)*smoothstep(6.,5.,p.y); }`;
const MOTE_FS = HEAD + FRAME + `in float vA; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; o=vec4(uSunC*vA*smoothstep(1.,.3,d),0.); }`;

const AO_FS = HEAD + `in vec2 uvq; out vec4 o; uniform sampler2D uDepth; uniform mat4 uP,uIP; uniform vec2 uPix;
vec3 pos(vec2 q){ q=(floor(q/uPix+.001)+.5)*uPix; q=clamp(q,uPix*.5,1.-uPix*.5); float d=textureLod(uDepth,q,0.).r; vec4 p=uIP*vec4(vec3(q,d)*2.-1.,1.); return p.xyz/p.w; }
void main(){ vec2 uv=(floor(uvq/uPix+.001)+.5)*uPix; vec3 p=pos(uv); if(p.z<-30.){ o=vec4(1); return; }
  vec3 r=pos(uv+vec2(uPix.x,0)),l=pos(uv-vec2(uPix.x,0)),t=pos(uv+vec2(0,uPix.y)),b=pos(uv-vec2(0,uPix.y));
  vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b; vec3 n=normalize(cross(dx,dy));
  float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=0.; const float R=.42; vec2 pr=vec2(uP[0][0],uP[1][1])*.5*R/-p.z;
  for(int i=0;i<10;i++){ float k=(float(i)+.6)/10.; float g=a+k*6.2832*2.4; vec3 q=pos(uv+vec2(cos(g),sin(g))*pr*k)-p; float d=dot(q,q); s+=max(0.,dot(q,n)-.018)/(d+.012)*max(0.,1.-d/(R*R)); }
  o=vec4(clamp(1.-s*.052*3.2*R,0.,1.),0,0,1); }`;
const BLUR_FS = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir;
void main(){ vec4 c=texture(uT,uv)*.227; c+=(texture(uT,uv+uDir*1.385)+texture(uT,uv-uDir*1.385))*.316; c+=(texture(uT,uv+uDir*3.231)+texture(uT,uv-uDir*3.231))*.0703; o=c; }`;
const DOWN_FS = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir; uniform float uThr;
void main(){ vec3 c=vec3(0); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=min(textureLod(uT,uv+d*uDir,0.).rgb,vec3(6.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(uThr,uThr+1.2,l),1.); }`;
const POST_FS = HEAD + NOISE + `in vec2 uv; out vec4 o; uniform sampler2D uT,uAO,uB1,uB2; uniform vec3 uTint; uniform float uHasAO,uGrain,uExp,uAlpha; uniform vec2 uRes;
vec3 neutral(vec3 c){ const float S=.8-.04,D=.15; float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<S) return c; const float d=1.-S; float n=1.-d*d/(p+d-S); c*=n/p; float g=1.-1./(D*(p-n)+1.); return mix(c,vec3(n),g); }
void main(){ vec4 s=texture(uT,uv); vec3 c=s.rgb; if(uHasAO>.5){ float a=texture(uAO,uv).r; vec3 al=clamp(c,0.,1.); c*=pow(vec3(a),1.25-.6*al); }
  c+=texture(uB1,uv).rgb*.10+texture(uB2,uv).rgb*.13; c*=uExp;
  if(uAlpha<.5){ vec2 q=(uv-.5)*vec2(min(uRes.x/uRes.y,1.4),1.); c*=mix(vec3(1),uTint,smoothstep(.25,.95,length(q))); }
  c=neutral(c); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.28); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.06);
  c+=(hash(gl_FragCoord.xy)-.5)*uGrain; o=vec4(c,1.); if(uAlpha>.5){ float a=1.-smoothstep(.0,.004,texture(uAO,uv).r-.995); o=vec4(c*a,a); } }`;

export const SRC = { MAIN_VS, MAIN_FS, SHADOW_VS, SHADOW_FS, GLASS_FS, QUAD_VS, ROOM_FS, MOTE_VS, MOTE_FS, AO_FS, BLUR_FS, DOWN_FS, POST_FS };
