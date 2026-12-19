import {cameraControls} from './zoom'
import {ChevronDown,Hand,ZoomIn,ZoomOut,createElement,Flower2,Leaf,Sparkles,Amphora,Undo2,Redo2,Trash2,VolumeX,Volume2,Camera,ChevronLeft,ChevronRight,Rotate3d,Plus,Minus,X,Check,CircleHelp,Dices,RotateCw,Download,BringToFront,SendToBack} from 'lucide'
import {createView} from './view'
import {initial,standard} from './presets'
import {flowers,greens,decor,pots,bows} from './garden'
import thumbs from './icons.json'
const $=id=>document.getElementById(id)
const icon=node=>createElement(node,{'aria-hidden':'true'})
for(let [id,node] of Object.entries({fold:ChevronDown,panView:Hand,zoomIn:ZoomIn,zoomOut:ZoomOut,help:CircleHelp,sound:VolumeX,save:Camera,undo:Undo2,redo:Redo2,clear:Trash2,mix:Dices,prev:ChevronLeft,next:ChevronRight,close:X,smaller:Minus,larger:Plus,twist:RotateCw,forward:BringToFront,backward:SendToBack,remove:Trash2,done:Check})){
 $(id).prepend(icon(node));$(id).setAttribute('aria-label',$(id).title)
}
const scene=$('scene'),list=$('list'),modal=$('modal'),hint=$('hint')
hint.append(icon(Rotate3d),'Drag to rotate')
const names={...Object.fromEntries(Object.entries(flowers).map(([k,v])=>[k,v[0]])),...greens,...pots,...decor}
const categories=[['Flowers',Flower2,flowers],['Greenery',Leaf,greens],['Decor',Sparkles,decor],['Vases',Amphora,pots]]
const pastel=['#fce5e4','#fbefd7','#fce5d8','#fff0bf','#fbe1df','#eee5fa','#ffe1ec','#fff0da','#f1e5fb','#fde0d5','#fbefcf','#ffdacc','#e2effd','#e3efdb']
let selected=null,nextSeed=100,state=initial(),history=[],future=[]
const key='bloomroom-studio-v1'
try{let stored=JSON.parse(localStorage.getItem(key));if(stored?.stems&&stored.pot in pots)state=stored}catch{}
nextSeed=Math.max(nextSeed,...state.stems.map(p=>p.seed+1))
const persist=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
let view
try{view=createView(scene)}catch(err){show('<h2>3D is unavailable</h2><p>Open Bloomroom in a browser with WebGL 2 and hardware acceleration enabled.</p>');throw err}
let sound=false,audio,bgm,seq=0
function note(freq,vol=.029,len=2.7){
 if(!sound||document.hidden)return
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+len)
}
function music(){
 let i=seq++%32
 if(!(i%8)) {let bass=[130.81,110,87.31,98][i/8];note(bass,.037,6);note(bass*1.5,.019,5)}
 let melody=[392,0,523,659,0,587,523,0,330,440,523,0,659,0,0,392,349,0,440,523,0,392,330,0,294,392,0,494,0,587,523,0][i]
 if(melody)note(melody)
}
$('sound').onclick=()=>{
 if(!audio)audio=new AudioContext()
 sound=!sound
 if(sound){audio.resume();music();bgm=setInterval(music,775)}else{audio.suspend();clearInterval(bgm)}
 $('sound').replaceChildren(icon(sound?Volume2:VolumeX))
 $('sound').setAttribute('aria-label',$('sound').title=sound?'Mute music':'Turn on music')
}
const zoom=cameraControls(scene,view,()=>!drag&&!modal.open,()=>{
 // If a second finger arrives during a drag, restore the pre-gesture pose.
 if(!drag)return
 const previous=drag
 drag=null
 if(scheduled){cancelAnimationFrame(scheduled);scheduled=0}
 if(previous.moving){
   state=previous.before;selected=previous.last
   update()
 }
})
let W,H,extent
const portrait=matchMedia('(max-width:680px) and (orientation:portrait)')
const dimensions=()=>view.dimensions(portrait.matches)
function foldTray(folded){
 if(document.documentElement.classList.contains('folded')===folded)return
 document.documentElement.classList.toggle('folded',folded)
 $('fold').setAttribute('aria-expanded',String(!folded))
 $('fold').setAttribute('aria-label',$('fold').title=folded?'Expand tray':'Collapse tray')
 resize(true)
}
$('fold').onclick=()=>foldTray(!document.documentElement.classList.contains('folded'))
portrait.onchange=()=>foldTray(false)
function resize(evt){
 W=scene.clientWidth;H=$('stage').clientHeight
 let basePad=portrait.matches?55:H<380?26:W<680?69:74
 let topPad=portrait.matches?document.querySelector('header').getBoundingClientRect().bottom+6:W<680?65:Math.min(41,H*.042)
 let [width,height]=dimensions(); extent=[width,height]
 let px=Math.min((H-basePad-topPad)/height,W/(width*2))
 const bottom=(basePad+Math.max(0,H-basePad-topPad-height*px)*.45)/H
 zoom.frame(W,H,px,bottom,width,scene.clientHeight)
 if(evt) view.render();arrows()
}
function flash(message){
 let el=$('toast');el.hidden=false;el.textContent=message
 clearTimeout(flash.timeout);flash.timeout=setTimeout(()=>el.hidden=true,1900)
}
function arrows(){
 let end=list.scrollWidth-list.clientWidth
 $('prev').disabled=list.scrollLeft<=1
 $('next').disabled=list.scrollLeft>=end-2
 $('prev').style.visibility=$('next').style.visibility=end<=2?'hidden':'visible'
}
list.onscroll=arrows
for(let [id,sign] of [['next',1],['prev',-1]])$(id).onclick=()=>list.scrollBy({left:sign*list.clientWidth*.89,behavior:'smooth'})
function highlights(){
 for(let card of list.children){
  let k=card.dataset.key,on=state.pot===k||state.bow===k
  card.classList.toggle('on',on)
  if(k in pots||bows.includes(k))card.setAttribute('aria-pressed',String(on))
  if(card.lastChild.dataset.active!==String(on)){
   card.lastChild.dataset.active=String(on);card.lastChild.replaceChildren(icon(on?Check:Plus))
  }
 }
}
const cardSets=[]
function tab(i){
 foldTray(false)
 Array.from(document.querySelector('nav').children).forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
 if(!cardSets[i])cardSets[i]=Object.keys(categories[i][2]).map((k,j)=>{
  const el=document.createElement('button')
  el.dataset.key=k;el.className='card';el.setAttribute('aria-label',(i===3?'Choose ':i===2&&bows.includes(k)?'Toggle ':'Add ')+names[k])
  el.style.setProperty('--tint',i===1?['#deeee0','#eaf0d7','#f0efcf'][j%3]:pastel[j])
  const img=new Image();img.src=thumbs[k];img.alt='';img.draggable=false
  const badge=document.createElement('span');badge.className='badge'
  el.append(img,names[k],badge)
  el.onclick=()=>add(k)
  return el
 })
 if(list.firstChild!==cardSets[i][0])list.replaceChildren(...cardSets[i])
 highlights();requestAnimationFrame(()=>{list.scrollLeft=0;arrows()})
}
categories.forEach(([name,sym],i)=>{
 const btn=document.createElement('button');btn.append(icon(sym),name);btn.onclick=()=>tab(i);document.querySelector('nav').append(btn)
})
const current=()=>state.stems.find(s=>s.seed===selected)
let lastValid
function paint(fit){
 if(!view.sync(state,selected,fit))return false
 lastValid=structuredClone(state)
 return true
}
function selectionUI(){
 if(!current()&&selected!=='bow')selected=null
 $('edit').hidden=selected===null;hint.hidden=selected!==null
 $('name').textContent=names[current()?.type||state.bow]||''
 for(let id of ['larger','smaller','twist','forward','backward'])$(id).hidden=selected==='bow'
 $('larger').disabled=current()?.scale>=1.55
 $('smaller').disabled=current()?.scale<=.55
}
function select(id){
 zoom.settle();zoom.invalidate()
 selected=id;view.select(id);selectionUI()
}
function update(){
 zoom.invalidate()
 selectionUI()
 $('undo').disabled=!history.length;$('redo').disabled=!future.length
 $('clear').disabled=!state.stems.length&&!state.bow
 highlights()
 if(!paint(()=>{
   const [w,h]=dimensions()
   if(!extent||Math.abs(extent[0]-w)>.06||Math.abs(extent[1]-h)>.06)resize()
 })){
   if(!lastValid){
     // Preserve an old save even if it predates spacing constraints.
     try{localStorage.setItem(key+'-original',JSON.stringify(state))}catch{}
     const saved=state.stems
     state.stems=[]
     paint()
     for(const stem of saved){
       state.stems.push(stem)
       if(!paint())state.stems.pop()
     }
     flash('Some stems needed more space. Original saved separately.')
   }else{
     state=structuredClone(lastValid)
     if(history.length&&JSON.stringify(history.at(-1))===JSON.stringify(state))history.pop()
     flash('Too close · Try another spot')
   }
   update()
   return
 }
 persist()
}
function checkpoint(s=state){
 history.push(structuredClone(s));if(history.length>60)history.shift();future=[]
}
function undo(from,to){
 if(!from.length)return
 to.push(state);state=from.pop();selected=null;update();note(392)
}
$('undo').onclick=()=>undo(history,future)
$('redo').onclick=()=>undo(future,history)
function toLocal(x,z,a=state.angle){return [x*Math.cos(a)-z*Math.sin(a),z*Math.cos(a)+x*Math.sin(a)]}
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
function add(type){
 if(type===state.pot)return
 if(drag)return
 if(state.stems.length>=60&&!(type in pots)&&!bows.includes(type))return flash('Vase full · Remove a stem to make room')
 checkpoint();selected=null
 if(type in pots)state.pot=type
 else if(bows.includes(type))state.bow=state.bow===type?null:type
 else{
  // Choose a visible gap near the front, then allow direct repositioning.
  let score=-Infinity,spot
  const tall=type in greens||type==='lavender'
  const positions=state.stems.map(p=>{let [x,z]=toLocal(p.x,p.z,-state.angle);return [x,p.y-z*.21,z]})
  for(let i=0;i<80;i++){
   let x=i?(Math.random()-.5)*(tall?5.4:4.7):0
   let y=i?3.43+Math.random()*(2.45-.17*Math.abs(x)):4.9
   if(tall)y+=.46
   const z=(state.stems.length?Math.min(1.86,.8+.11*state.stems.length):.32)-.26*Math.abs(x)-.27*(y-4.8)
   let nearest=positions.reduce((a,[px,py,pz])=>Math.min(a,Math.hypot(x-px,y-z*.21-py)+Math.max(0,z-pz)*.16),2)
   let rank=nearest-.145*Math.abs(x)-.14*Math.abs(y-4.9)+Math.random()*.1
   if(rank>score){score=rank;spot=[x,y,z]}
  }
  let [sx,y,sz]=spot,[x,z]=toLocal(sx,sz)
  selected=nextSeed++
  state.stems.push({type,x,y,z,seed:selected,scale:1,turn:-state.angle-Math.atan2(x,z)+sx*.21})
 }
 update();note([523.25,587.33,659,784,880][nextSeed%5],.04,1.65)
}
function edit(f){
 if(!current()&&selected!=='bow')return
 checkpoint();f(current());update();note(523)
}
for(let [id,delta] of [['forward',.44],['backward',-.44]]){
 $(id).onclick=()=>edit(p=>{
  const [x,z]=toLocal(p.x,p.z,-state.angle)
  p.lean??=Math.min(.96,.43+.196*Math.hypot(p.x,p.z))
  let a=Math.atan2(p.x,p.z),depth=clamp(z+delta,-2.62,2.62)
  ;[p.x,p.z]=toLocal(x,depth)
  p.turn+=a-Math.atan2(p.x,p.z)
  flash(depth===z?'As far as it goes':delta>0?'Moved closer':'Moved deeper')
 })
}
$('remove').onclick=()=>edit(p=>{if(p)state.stems.splice(state.stems.indexOf(p),1);else state.bow=null;selected=null})
$('twist').onclick=()=>edit(p=>p.turn+=Math.PI/6)
$('smaller').onclick=()=>edit(p=>p.scale=clamp(p.scale-.15,.55,1.55))
$('larger').onclick=()=>edit(p=>p.scale=clamp(p.scale+.15,.55,1.55))
$('done').onclick=()=>select(null)
$('mix').onclick=()=>{
 checkpoint()
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 let palette=pick([
  ['sunflower','gerbera','daisy','ranunculus','wheat','cream','clay'],
  ['rose','lily','daisy','poppy','berries','wine','porcelain'],
  ['aster','tulip','lily','cosmos','blue','sage','lilac'],
  ['peony','rose','aster','daisy','breath','pink','celadon'],
  ['lily','ranunculus','cosmos','aster','lavender','cream','sky']
 ])
 state=initial();state.pot=palette[6];state.bow=palette[5]
 for(let p of state.stems){
  let idx=['peony','tulip','daisy','cosmos','lavender'].indexOf(p.type)
  if(idx!==-1)p.type=palette[idx]
  if(p.type in greens)p.type=pick(['eucalyptus','ruscus','olive','fern'])
  p.y+=(Math.random()-.5)*.24;p.scale*=.92+Math.random()*.14
 }
 selected=null;update();note(659);setTimeout(()=>note(784),150)
}
let drag=null,scheduled=0
function drawLater(){
 if(!scheduled)scheduled=requestAnimationFrame(()=>{
   scheduled=0
   if(drag)view.motion(state,selected,drag.before)
 })
}
scene.onpointerdown=e=>{
 if(zoom.down(e))return
 if(drag||e.button!==0||!e.isPrimary)return
 let id=view.hit(e.clientX,e.clientY)
 scene.setPointerCapture(e.pointerId)
 drag={id,last:selected,pid:e.pointerId,x:e.clientX,y:e.clientY,before:null,moving:false}
}
scene.onpointermove=e=>{
 if(zoom.move(e))return
 if(!drag||drag.pid!==e.pointerId)return
 if(typeof drag.id==='number'&&!state.stems.some(s=>s.seed===drag.id)){drag=null;return}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.moving&&Math.hypot(dx,dy)<(e.pointerType==='touch'?9:5))return
 if(!drag.moving&&drag.id==null&&zoom.backgroundPan(drag,e)){
   drag=null
   return
 }
 const stem=typeof drag.id==='number'
 if(!drag.moving){
  drag.before=structuredClone(state)
  selected=stem?drag.id:null;drag.moving=true
  $('edit').hidden=true;hint.hidden=true
 }
 if(!stem)state.angle=drag.before.angle+dx*.009
 else{
  let p=current(),o=drag.before.stems.find(s=>s.seed===p.seed)
  p.lean??=Math.min(.96,.43+.196*Math.hypot(o.x,o.z))
  let [x,z]=toLocal(o.x,o.z,-state.angle)
  ;[p.x,p.z]=toLocal(clamp(x+dx/view.px,-2.83,2.83),z)
  p.turn=o.turn+Math.atan2(o.x,o.z)-Math.atan2(p.x,p.z)
  p.y=clamp(o.y-dy/view.px,2.94,6.42)
 }
 drawLater()
}
scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{
 if(zoom.up(e))return
 if(!drag||e.pointerId!==drag.pid)return
 if(!drag.moving){
   const id=drag.id
   drag=null
   if(e.type!=='pointerup')return
   select(id==='bow'||typeof id==='number'?id:null)
   if(id==='vase')tab(3)
   return
 }
 if(scheduled){cancelAnimationFrame(scheduled);scheduled=0}
 if(typeof drag.id==='number')checkpoint(drag.before)
 drag=null;update()
}
function show(html){$('inside').innerHTML=html;modal.showModal()}
$('close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
$('clear').onclick=()=>{
 show('<h2>Start fresh?</h2><p>Remove all stems and the bow. Your vase stays, and you can undo this.</p><div class="row"><button id="cancel">Keep bouquet</button><button id="confirm" class="primary">Clear</button></div>')
 $('cancel').onclick=()=>modal.close()
 $('confirm').onclick=()=>{modal.close();checkpoint();state.stems=[];state.bow=null;state.angle=0;selected=null;update()}
}
$('help').onclick=()=>{
 show(`<h2>How to play</h2><div class="guide"><p><b>Pick a stem.</b> Tap any flower or greenery to add it. Swipe the tray for more choices.</p><p><b>Arrange it.</b> Drag a bloom to move it. Tap one to resize, turn or remove it. The overlapping squares move it deeper or closer. Drag the vase to rotate the bouquet.</p><p><b>Look closer.</b> Pinch, scroll or use the magnifiers to zoom. Drag empty space or use the arrow keys to pan while zoomed in. Turn on the hand to pan over flowers, then turn it off to arrange them again. Two fingers or Shift + drag also work. Tap the percentage or press 0 to see the full bouquet. Photos always include the whole arrangement.</p><p><b>Make it yours.</b> Try a vase or bow. Tap the same bow again to untie it. The dice makes a surprise arrangement. Use the bin to start fresh.</p><p>Your bouquet is saved in this browser when local storage is available. Use the camera to keep a photo.</p></div><a download="Bloomroom.html" href="index.html">Download offline game</a> · <a download href="Bloomroom-source.zip">Source</a>`)
 if(location.protocol==='file:')$('inside').querySelector('.guide').nextElementSibling?.parentElement.replaceChildren($('inside').firstElementChild,$('inside').querySelector('.guide'))
}
$('save').onclick=()=>{
 select(null)
 const photo=document.createElement('canvas'),ctx=photo.getContext('2d')
 photo.width=1400;photo.height=1600
 const [width,height]=view.dimensions(),photoUnits=Math.max(8.9,(width*2+.18)*8/7,height/.823),f=photo.height/photoUnits,dy=photo.height*.88
 const bg=new Image()
 bg.onload=()=>{
   let w=photo.height*1.6
   ctx.drawImage(bg,(1400-w)/2,0,w,1600)
   ctx.save();ctx.translate(700,dy);ctx.scale(1,.24)
   for(let [x,r,c] of [[.78,4,'#81482080'],[0,1.24,'#64270ace']]){
    let g=ctx.createRadialGradient(x*f,0,0,x*f,0,r*f);g.addColorStop(0,c);g.addColorStop(1,'#763c1b00')
    ctx.fillStyle=g;ctx.fillRect(-6*f,-6*f,12*f,12*f)
   }
   ctx.restore()
   view.frame(1400,1600,photoUnits,.12);view.render()
   ctx.drawImage(scene,0,0,1400,1600);resize(true)
   const data=photo.toDataURL('image/jpeg',.955)
   show('<h2>Your bouquet</h2><img alt="Finished arrangement"><button class="primary" id="download">Save photo</button>')
   $('inside').querySelector('img').src=data
   $('download').prepend(icon(Download))
   $('download').onclick=()=>{let a=document.createElement('a');a.download='Bloomroom.jpg';a.href=data;a.click()}
 }
 bg.src=getComputedStyle($('shop')).backgroundImage.slice(5,-2)
}
document.addEventListener('keydown',e=>{
 if(modal.open||drag)return
 if(zoom.arrow(e.key)){e.preventDefault();return}
 if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&['+','=','-','0'].includes(e.key)){
   e.preventDefault();zoom.step(e.key==='0'?0:e.key==='-'?1/1.3:1.3)
   return
 }
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
 if(e.key==='Escape')$('done').click()
 if(e.key==='Delete'||e.key==='Backspace')$('remove').click()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){state.angle+=e.key==='ArrowLeft'?-.13:.13;update()}
})
// Stagger the motes across the window so they never cluster together.
for(let i=0;i<10;i++){
 const el=document.createElement('i')
 el.style.left=(3+(i*3%10)*9.4+Math.random()*3)+'%'
 el.style.top=(10+Math.random()*53)+'%'
 el.style.animationDelay=(-Math.random()*16)+'s'
 el.style.animationDuration=(14+Math.random()*6)+'s'
 $('dust').append(el)
}
tab(0);resize();update()
if(window.requestIdleCallback)requestIdleCallback(()=>view.prepare(state.stems),{timeout:1000})
else setTimeout(()=>view.prepare(state.stems),180)
window.addEventListener('resize',resize)
// Safari can scroll into the scenery below the tray when focusing a card.
// Keep the game anchored without interfering with the horizontal card list.
window.addEventListener('scroll',()=>{
 if(window.scrollY && (window.visualViewport?.scale??1)===1)window.scrollTo(0,0)
},{passive:true})
