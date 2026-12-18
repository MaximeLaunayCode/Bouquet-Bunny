import {softwarePath,rasterizer} from './raster.js'
import {motionVertex,motionFragment,motionGeometry} from './motion.js'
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
 const wasm=!thumb&&softwarePath()
 const renderer=wasm?null:new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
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
 const cpu=wasm&&rasterizer(canvas,wasm,camera,lightcam)
 const fast=!!cpu||
    (navigator.hardwareConcurrency||6)<=4
 const shift=V(),anchor=V()
 const motionScene=new T.Scene()
 const simple=[0,.85,.39,0].map((shine,i)=>new T.ShaderMaterial({
   vertexShader:motionVertex,fragmentShader:motionFragment,side:T.DoubleSide,
   uniforms:{shine:{value:shine},focus:{value:i===3?1:0},light:{value:light},anchor:{value:anchor},shift:{value:shift}}
 }))
 const ray=new T.Raycaster()
 let W,H,px,angle=0,layoutKey
 function frame(w,h,units,bottom,center=0){
  W=w;H=h;px=h/units
  const factor=thumb?1:Math.min(2,window.devicePixelRatio||1,Math.sqrt(2350000/(w*h)))
  if(cpu)cpu.frame(w,h,Math.min(2,Math.sqrt(2350000/(w*h))))
  else{renderer.setPixelRatio(factor);renderer.setSize(w,h,false)}
  camera.top=units*(1-bottom);camera.bottom=-units*bottom
  camera.left=-w/px/2+center;camera.right=w/px/2+center
  camera.position.set(0,4.25,20)
  camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
  return px
 }
 function render(){
   shift.set(0,0,0)
   if(cpu){group.updateMatrixWorld(true);return cpu.render(group,false,anchor,shift)}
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
 function remove(m){
   if(m.proxy){motionScene.remove(m.proxy);m.proxy.geometry.dispose()}
   m.geometry.dispose();group.remove(m)
 }
 let worker=null,busy=false,pending=null,gesture=null,workerPose=null,workerChanged=false
 function prepare(stems){
   if(thumb||typeof DRAG_WORKER==='undefined')return
   let url
   try{
     url=URL.createObjectURL(new Blob([DRAG_WORKER],{type:'text/javascript'}))
     worker=new Worker(url)
     worker.onerror=()=>{worker?.terminate();worker=null;busy=false}
     worker.postMessage({stems,fast,warm:true})
   }catch{worker=null}
   finally{if(url)URL.revokeObjectURL(url)}
 }
 function requestPose(state,sel,origin){
   if(!worker||sel==null)return
   if(busy){pending={state,sel,origin};return}
   const stems=structuredClone(state.stems)
   busy=true
   worker.onmessage=({data})=>{
     busy=false
     if(gesture===origin&&data){
       const p=stems.find(s=>s.seed===sel)
       const target=state.stems.find(s=>s.seed===sel)
       if(target){
         // Discard a delayed result if it would take us farther from the cursor.
         const distance=o=>Math.hypot(o.x-target.x,o.y-target.y,o.z-target.z)
         if(distance(p)<=distance(workerPose)+.04){
           for(let i=0;i<stems.length;i++){
             const g=group.getObjectByName(stems[i].seed).proxy.geometry
             const {position,normal}=g.attributes
             position.array.set(data[i].subarray(0,position.array.length))
             normal.array.set(data[i].subarray(position.array.length))
             position.needsUpdate=normal.needsUpdate=true
           }
           workerPose=p;workerChanged=true
           if(!pending)motion(state,sel,origin,true)
         }
       }
     }
     if(pending){
       const next=pending;pending=null
       if(next.origin===gesture)requestPose(next.state,next.sel,next.origin)
     }
   }
   worker.postMessage({stems,fast})
 }
 function motion(state,sel,origin,resolved=false){
   shift.set(0,0,0)
   if(sel!=null){
     if(gesture!==origin){
       gesture=origin
       workerPose=origin.stems.find(s=>s.seed===sel)
     }
     const old=workerPose,p=state.stems.find(s=>s.seed===sel)
     if(!old||!p)return
     anchor.set(old.x,old.y,old.z)
     shift.set(p.x-old.x,p.y-old.y,p.z-old.z)
     // Bound the elastic prediction while the exact contact solver catches up.
     if(!resolved&&worker&&shift.length()*px>.5)requestPose(state,sel,origin)
     if(!worker&&shift.length()>.45){
       if(sync(state,sel)){workerPose={...p};gesture=origin}
       return
     }
     shift.clampLength(0,Math.min(.46,Math.max(.15,(old.y-2.6)*.31)))
   }
   for(const m of group.children){
     if(!m.proxy){
       m.proxy=new T.Mesh(motionGeometry(m.geometry,fast),simple[0])
       m.proxy.userData.bounds=m.geometry.boundingBox
       m.proxy.frustumCulled=false
       motionScene.add(m.proxy)
     }
     m.proxy.material=simple[m.name===sel?3:m.name==='vase'?1:m.name==='bow'?2:0]
   }
   motionScene.rotation.y=state.angle
   if(cpu)cpu.render(motionScene,true,anchor,shift)
   else renderer.render(motionScene,camera)
 }
 function sync(state,sel,fit){
   gesture=null;pending=null
   if(workerChanged){
     for(const m of group.children)if(typeof m.name==='number'&&m.proxy){
       motionScene.remove(m.proxy);m.proxy.geometry.dispose();m.proxy=null
     }
     workerChanged=false
   }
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
     for(const m of group.children)if(typeof m.name==='number'&&m.proxy){
       motionScene.remove(m.proxy);m.proxy.geometry.dispose();m.proxy=null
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
 return {sync,prepare,motion,frame,dimensions,hit,render,thumbImage,group,get px(){return px}}
}
