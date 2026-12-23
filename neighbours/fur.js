// Prototype: a neighbour with shell fur, drawn inside the game's own forward pass.
import { SRC } from '../src/shaders.js';
const FRAME = SRC.MAIN_VS.split('layout(location=0)')[0];
const VS = FRAME + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec3 aB;
uniform vec4 uAt; uniform float uTurn, uShells, uFur, uLean;
out vec3 vP,vN,vO,vC,vB; out float vH,vL; flat out float vS;
vec3 turn(vec3 p){ float c=cos(uTurn),s=sin(uTurn); return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); }
void main(){ float h=uFur>.5?float(gl_InstanceID)/(uShells-1.):0.; vec3 p=aP; vO=p; vH=h; vL=aC.a; vC=aC.rgb; vB=aB; vS=float(gl_InstanceID);
  if(uFur>.5) p+=(aN*h+aB*h*h*.45+vec3(sin(uTime*1.6+p.y*4.),0.,cos(uTime*1.2+p.x*5.))*.05*h*h)*aC.a; else p+=aN*.002;
  vN=turn(aN); p.x+=uLean*p.y*p.y; vP=turn(p)*uAt.w+uAt.xyz; gl_Position=uVP*vec4(vP,1.); }`;
const SHADE = VS.replace('gl_Position=uVP', 'gl_Position=uLVP');
const LIGHT = SRC.MAIN_FS.slice(SRC.MAIN_FS.indexOf('uniform sampler2DShadow uShadow;'), SRC.MAIN_FS.indexOf('in vec3 vP,vN,vO;'));
const FS = (d) => FRAME.replace('precision highp sampler2DShadow;\n', 'precision highp sampler2DShadow;\n' + d) + LIGHT + `
in vec3 vP,vN,vO,vC,vB; in float vH,vL; flat in float vS; uniform float uFur,uCell; out vec4 o;
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float strand(vec3 q,float h,out float id){ vec3 c=floor(q); float best=0.; id=.5; for(int i=0;i<8;i++){ vec3 g=c+vec3(i&1,(i>>1)&1,(i>>2)&1)-step(fract(q),vec3(.5)); vec3 r=h3(g+17.); float len=.55+.45*r.x, k=1.-h/len; if(k<=0.) continue; float d=length(q-g-.5-(r-.5)*.7)/(.34+.46*k); float a=smoothstep(1.,.55,d); if(a>best){best=a;id=r.y;} } return best; }
void main(){ vec3 V=normalize(uEye-vP),N=normalize(vN),al=vC; float a=1.,id=.5,ao=1.,shine=0.,em=0.;
  if(uFur>.5){ if(vL<.003&&vS>.5) discard; if(vS>.5){ a=strand(vO*uCell,vH,id); if(a<.15) discard; } ao=mix(.90,1.05,vH); al=pow(al,vec3(.75))*vec3(1.05,1.02,.97); al*=(.965+.07*id)*mix(vec3(.96,.90,.86),vec3(1.),clamp(vH*1.6+step(vL,.003),0.,1.)); }
  else { shine=vB.x; em=vB.y; if(shine<.5) al=pow(al,vec3(.85))*vec3(1.09,1.07,1.03); }
  float NV=clamp(dot(N,V),0.,1.), nl=dot(N,uSun), sky=N.y*.5+.5, shade=1.-shadow(vP+N*.05,1.7,.004,0.);
  float dif=.80+.151*sky+.17*nl+.045*abs(nl), sp=pow(clamp(dot(N,normalize(V+uSun)),0.,1.),shine>.5?54.:13.);
  vec3 c=al*(vec3(.99,.949,.968)*dif+vec3(.04,.035,.01)*sky)*ao; c+=vec3(1.,.91,.73)*(.02+shine*.34)*sp;
  c+=vec3(.055,.045,.03)*uFur; c+=pow(1.-NV,2.4)*vec3(.24,.18,.12)*(.5+sky)*(uFur>.5?vH:.5); c*=mix(vec3(1.),vec3(.90,.83,.82),shade); c-=max(c-.93,0.)*.44; c*=uLight; c=mix(c,vec3(1.08),em);
  vec3 ld=uLampP.xyz-vP; c+=al*uLampC*(clamp(dot(N,normalize(ld))*.7+.4,0.,1.))/(.9+dot(ld,ld));
  o=vec4(pow(clamp(c,0.,1.4),vec3(2.2)),a); }`;
const un = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export async function load(R, who = 'long') {
  const gl = R.gl, dark = R.program(SHADE, SRC.SHADOW_FS), pr = R.program(VS, FS(`#define SHN ${R.opts.shn}\n`)), J = await (await fetch(new URL(who + '.json', import.meta.url))).json(), Q = await (await fetch(new URL(who + '-parts.json', import.meta.url))).json();
  const up = j => { const i = new Uint32Array(un(j.i)), vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, un(j.v), gl.STATIC_DRAW); let o = 0; [3, 3, 4, 3].forEach((n, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 52, o); o += n * 4; }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: i.length }; };
  const body = up(J), parts = up(Q);
  return { draw(U, at, turn, shells, cell = 62) { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); const V = { ...U, uAt: at, uTurn: turn, uShells: shells, uCell: cell, uFur: 0, uLean: 0 };
    R.use(pr, V); gl.bindVertexArray(parts.vao); gl.drawElements(gl.TRIANGLES, parts.n, gl.UNSIGNED_INT, 0);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); R.use(pr, { ...V, uFur: 1 }); gl.bindVertexArray(body.vao); gl.drawElementsInstanced(gl.TRIANGLES, body.n, gl.UNSIGNED_INT, 0, shells); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(null); },
    // call inside the game's shadow pass
    shadow(U, at, turn) { R.use(dark, { ...U, uAt: at, uTurn: turn, uFur: 0, uLean: 0, uShells: 2 }); for (const m of [body, parts]) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); } } };
}
