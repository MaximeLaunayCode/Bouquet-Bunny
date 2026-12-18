import {arrange,separated} from './spacing.js'
import * as T from 'three'
import {plant,vase,ribbon,bows,greens,pots,V,flowers} from './garden.js'
const vert=`
 attribute vec3 color;
 uniform mat4 lightVP;
 varying vec3 col, n, sh;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   col=color;
   n=mat3(modelMatrix)*normal;
   sh=(lightVP*p).xyz*.5+.5;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`
const frag=`
 uniform sampler2D depths;
 uniform vec3 light;
 uniform float shine,glow;
 varying vec3 col,n,sh;
 void main(){
  vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec3 eye=vec3(0.,.208,.978);
  float facing=max(0.,dot(normal,eye));
  float lit=dot(normal,light);
  float shade=0.;
  vec2 offset=vec2(0.,1.);
  for(int i=1;i<=16;i++){
   offset=mat2(-.73737,.67549,-.67549,-.73737)*offset;
   float t=float(i);
   float depth=texture2D(depths,sh.xy+offset*sqrt(t)*.00114).x;
   shade+=smoothstep(.00045,.0028,sh.z-depth)*.0625;
  }
  float sky=normal.y*.5+.5;
  float diff=.769+.151*sky+.21*lit+.045*abs(lit);
  float spec=pow(max(0.,dot(normal,normalize(eye+light))),shine>0.5?54.:13.);
  vec3 c=col*(vec3(.99,.949,.968)*diff+vec3(.04,.035,.01)*sky);
  c+=vec3(1.,.91,.73)*(.055+shine*.34)*spec;
  c+=pow(1.-facing,3.)*vec3(.19,.132,.102)*(.6+sky);
  c*=mix(vec3(1.),vec3(.79,.705,.766),shade);
  c+=vec3(.074,.042,.032)*(1.-sky);
  c=c-max(c-vec3(.9),vec3(0.))*.44;
  c+=glow*vec3(.09,.072,.054);
  gl_FragColor=vec4(c,1.);
 }`
export function createView(canvas,thumb=false){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 const scene=new T.Scene(),group=new T.Group()
 scene.add(group)
 const camera=new T.OrthographicCamera(-4,4,4,-4,.1,45),lightcam=new T.OrthographicCamera(-5,5,5,-5,.1,26)
 const light=V(-.72,.87,.53).normalize()
 lightcam.position.copy(light).multiplyScalar(13).add(V(0,3.8,0));lightcam.lookAt(0,3.8,0);lightcam.updateMatrixWorld()
 const size=thumb?768:window.innerWidth<650?1024:1536
 const shadow=new T.WebGLRenderTarget(size,size)
 shadow.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType)
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
 const vp=new T.Matrix4().multiplyMatrices(lightcam.projectionMatrix,lightcam.matrixWorldInverse)
 const materials=[0,.85,.39].map(shine=>new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,
 uniforms:{lightVP:{value:vp},depths:{value:shadow.depthTexture},light:{value:light},shine:{value:shine},glow:{value:0}}}))
 const active=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,uniforms:{...materials[0].uniforms,glow:{value:1}}})
 const ray=new T.Raycaster()
 let W,H,px,angle=0,layoutKey
 function frame(w,h,units,bottom,center=0){
  W=w;H=h;px=h/units
  const factor=thumb?1:Math.min(2,window.devicePixelRatio||1,Math.sqrt(2350000/(w*h)))
  renderer.setPixelRatio(factor);renderer.setSize(w,h,false)
  camera.top=units*(1-bottom);camera.bottom=-units*bottom
  camera.left=-w/px/2+center;camera.right=w/px/2+center
  camera.position.set(0,4.25,20)
  camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
  return px
 }
 function render(){
   scene.overrideMaterial=depth
   renderer.setRenderTarget(shadow);renderer.render(scene,lightcam)
   scene.overrideMaterial=null
   renderer.setRenderTarget(null);renderer.render(scene,camera)
 }
 function add(data,key){
   const geo=key==='vase'?vase(data):key==='bow'?ribbon(data.bow||data,data.pot):plant(data,thumb)
   const m=new T.Mesh(geo,materials[key==='vase'?1:key==='bow'?2:0]);m.name=key
   m.userData.original=m.material
   group.add(m)
   return m
 }
 function remove(m){m.geometry.dispose();group.remove(m)}
 function sync(state,sel,fit){
   let keep=new Set()
   const item=(obj,key)=>{
    let m=group.getObjectByName(key),s=JSON.stringify(obj)
    if(m&&m.userData.data!==s){remove(m);m=null}
    if(!m)m=add(obj,key)
    m.userData.data=s;keep.add(m)
    m.material=sel===key?active:m.userData.original
    return m.geometry
   }
   item(state.pot,'vase')
   if(state.bow)item({bow:state.bow,pot:state.pot},'bow')
   const plants=state.stems.map(p=>item(p,p.seed)),key=JSON.stringify(state.stems)
   if(key!==layoutKey){
     const heads=arrange(plants)
     if(!separated(plants,heads)){
       layoutKey=null
       return false
     }
     layoutKey=key
   }
   for(let m of [...group.children])if(!keep.has(m))remove(m)
   angle=state.angle;group.rotation.y=angle
   if(fit)fit()
   render()
   return true
 }
 function dimensions(){
   // Measure the resolved bouquet before framing either the game or its photo.
   let width=3.72,height=7.08
   const c=Math.cos(angle),s=Math.sin(angle)
   for(const m of group.children){
     if(typeof m.name!=='number')continue
     const {min,max}=m.geometry.boundingBox
     for(const x of [min.x,max.x])for(const z of [min.z,max.z]){
       width=Math.max(width,Math.abs(c*x+s*z)+.09)
       height=Math.max(height,.978*max.y-.208*(c*z-s*x)+.06)
     }
   }
   return [width,height]
 }
 function hit(x,y){
  ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),camera)
  return ray.intersectObjects(group.children,false)[0]?.object.name
 }
 function thumbImage(type){
   const isPot=type in pots,isBow=bows.includes(type),sprig=type in greens||['lavender','breath','blue','pearl'].includes(type)
   const m=isPot?add(type,'vase'):isBow?add(type,'bow'):add({type,seed:18,x:.26,y:4.7,z:.42},1)
   if(isPot)frame(216,164,2.95,.115)
   else if(isBow)frame(216,164,2.15,-.26)
   else {
    let s=flowers[type]?.[1]||.61,h=sprig?2.82:Math.max(1.66,s*2.88)
    if(type==='tulip')h=2.39
    let top=sprig?(['breath','pearl','blue','berries'].includes(type)?5.62:5.09):4.5+h*(type==='tulip'?.413:.395)
    frame(216,164,h,1-top/h,.27)
   }
   render()
   let uri=canvas.toDataURL('image/webp',.94)
   remove(m)
   return uri
 }
 return {sync,frame,dimensions,hit,render,thumbImage,group,get px(){return px}}
}
