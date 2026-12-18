// The camera transform maps a point in the fitted view to point * z + (x,y).
// The tray and editing controls stay fixed. Only the camera changes.
export function cameraControls(scene,view,canStart,interrupt){
 const $=id=>document.getElementById(id)
 const full=()=>({z:1,x:0,y:0})
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
 let W,H,renderHeight,px,base,width,pose=full(),drawn=full(),timer=0
 const fingers=new Map()
 let pinch=null,pan=null
 const hand=$('panView')
 function setHand(on){
   hand.setAttribute('aria-pressed',String(on))
   scene.classList.toggle('panning',on)
 }
 hand.onclick=()=>setHand(!scene.classList.contains('panning'))
 const preview=$('overview')
 const transform=({x,y,z})=>'translate('+x+'px,'+y+'px) scale('+z+')'
 function bound(z,x,y){
   const span=W*(z-1)/2
   // Leave part of the arrangement visible even on ultrawide windows.
   const range=Math.min(span,width*px*z*.83)
   return {z,x:clamp(x,-span-range,-span+range),y:clamp(y,H*(1-z),0)}
 }
 function decorate(){
   const {x,y,z}=pose
   $('shop').style.transform=z===1?'':transform(pose)
   const shadow=$('shadow').style
   shadow.fontSize=(px*z)+'px'
   shadow.left=(W/2*z+x)+'px'
   shadow.bottom=(renderHeight-base*z-y)+'px'
   $('zoomIn').disabled=z>=3.5
   $('zoomOut').disabled=z<=1
   $('fit').disabled=z===1
   const hint=$('hint')
   const zoomed=z>1
   hand.hidden=!zoomed
   if(!zoomed)setHand(false)
   if(hint.classList.contains('zoomed')!==zoomed){
     hint.classList.toggle('zoomed',zoomed)
     hint.lastChild.textContent=zoomed?'Drag to pan':'Drag to rotate'
   }
   $('fit').textContent=Math.round(z*100)+'%'
 }
 function apply(){
   clearTimeout(timer);timer=0
   drawn=pose
   scene.style.transform=''
   scene.style.opacity=''
   preview.hidden=true
   const {x,y,z}=pose
   view.frame(W,renderHeight,renderHeight/(px*z),1-(base*z+y)/renderHeight,(W/2-W/2*z-x)/(px*z))
   decorate()
 }
 function invalidate(){
   if(timer)apply()
   if(preview.width)preview.width=0
 }
 // Fit and pan within the space above the tray, but project all the way
 // to the bottom of the display in both the preview and settled frames.
 function frame(w,h,scale,bottom,halfWidth,screenHeight){
   renderHeight=screenHeight
   if(preview.width)preview.width=0
   if(W&&H)pose={z:pose.z,x:pose.x*w/W,y:pose.y*h/H}
   W=w;H=h;px=scale;base=H*(1-bottom);width=halfWidth
   pose=bound(pose.z,pose.x,pose.y)
   apply()
 }
 function settle(){
   if(!timer)return
   apply()
   view.render()
 }
 function change(next){
   if(next.z===pose.z&&next.x===pose.x&&next.y===pose.y)return
   // Display the fitted frame while the gesture is in progress. This avoids
   // switching to a simpler model or clipping newly revealed edges on zoom-out.
   if(!timer&&(drawn.z===1||!preview.width)){
     if(drawn.z!==1){
       view.frame(W,renderHeight,renderHeight/px,1-base/renderHeight)
       view.render()
     }
     preview.width=scene.width;preview.height=scene.height
     preview.getContext('2d').drawImage(scene,0,0)
   }
   pose=next
   if(drawn.z!==1&&preview.width){
     preview.hidden=false
     preview.style.transform=transform(pose)
     scene.style.opacity='0'
   }else{
     const z=pose.z/drawn.z
     scene.style.transform=transform({z,x:pose.x-drawn.x*z,y:pose.y-drawn.y*z})
   }
   decorate()
   clearTimeout(timer)
   timer=setTimeout(settle,135)
 }
 function around(start,factor,fromX,fromY,toX=fromX,toY=fromY){
   const z=start.z*factor<1.002?1:Math.min(start.z*factor,3.5),k=z/start.z
   change(bound(z,toX-(fromX-start.x)*k,toY-(fromY-start.y)*k))
 }
 function step(factor){
   if(!canStart()||pinch||pan)return
   around(pose,factor,W/2,H*.43)
 }
 $('zoomIn').onclick=()=>step(1.3)
 $('zoomOut').onclick=()=>step(1/1.3)
 $('fit').onclick=()=>step(0)
 scene.addEventListener('wheel',e=>{
   e.preventDefault()
   if(!canStart()||pinch||pan)return
   const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?H:1)
   around(pose,Math.exp(-clamp(dy*(e.ctrlKey?.009:.0022),-.55,.55)),e.clientX,e.clientY)
 },{passive:false})
 const location=e=>({x:e.clientX,y:e.clientY})
 function pair(){
   const [a,b]=fingers.values()
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function arrow(key){
   const delta={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[key]
   if(!delta||pose.z===1||pinch||pan)return false
   const distance=Math.min(W,H)*.1
   change(bound(pose.z,pose.x+delta[0]*distance,pose.y+delta[1]*distance))
   return true
 }
 function backgroundPan(start,e){
   if(pose.z===1)return false
   pan={id:e.pointerId,x:start.x,y:start.y,start:pose}
   return move(e)
 }
 function down(e){
   if(e.pointerType==='touch'){
     fingers.set(e.pointerId,location(e))
     scene.setPointerCapture(e.pointerId)
     if(fingers.size===2){
       pan=null
       interrupt()
       pinch={...pair(),start:pose}
     }
     if(pinch)return true
   }
   const direct=e.button===0&&(e.shiftKey||scene.classList.contains('panning'))
   if((e.button===1||direct)&&pose.z>1&&canStart()&&!pan&&!pinch){
     e.preventDefault()
     scene.setPointerCapture(e.pointerId)
     pan={id:e.pointerId,...location(e),start:pose}
     return true
   }
   settle()
   return false
 }
 function move(e){
   if(fingers.has(e.pointerId))fingers.set(e.pointerId,location(e))
   if(pinch){
     if(fingers.size>=2){
       const end=pair()
       around(pinch.start,end.d/pinch.d,pinch.x,pinch.y,end.x,end.y)
     }
     return true
   }
   if(pan&&e.pointerId===pan.id){
     around(pan.start,1,pan.x,pan.y,e.clientX,e.clientY)
     return true
   }
   return false
 }
 function up(e){
   fingers.delete(e.pointerId)
   if(pinch){
     if(fingers.size>=2)pinch={...pair(),start:pose}
     else if(!fingers.size){pinch=null;settle()}
     return true
   }
   if(pan&&pan.id===e.pointerId){pan=null;settle();return true}
   return false
 }
 return {frame,step,arrow,backgroundPan,settle,down,move,up,invalidate}
}
