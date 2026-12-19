const fs=require('node:fs')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await require('./browser.cjs')()
 const html=fs.readFileSync('index.html','utf8')
 for(const mode of ['desktop','phone','webgl']){
   const mobile=mode==='phone'
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1180,height:760},hasTouch:true,deviceScaleFactor:mobile?2:1,isMobile:mobile})
   const errors=[]
   p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   if(mode==='webgl')await p.addInitScript(()=>Object.defineProperty(window,'WebAssembly',{value:undefined}))
   await p.route('http://game.test/**',r=>r.fulfill({contentType:'text/html',body:html}))
   await p.goto('http://game.test/')
   await p.waitForSelector('.card')
   const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bloomroom-studio-v1')))
   const original=await state()
   const snap=async label=>{if(process.env.SNAPS)await p.screenshot({path:'../'+mode+label+'.jpg',quality:90,scale:'css'})}
   const at=()=>p.evaluate(()=>{
     const shadow=getComputedStyle(document.getElementById('shadow'))
     const px=parseFloat(shadow.fontSize)
     return {x:parseFloat(shadow.left)-px*1.28,y:document.getElementById('scene').clientHeight-parseFloat(shadow.bottom)-px*3.93,px}
   })
   const settle=()=>p.waitForFunction(()=>!document.querySelector('#scene').style.transform&&!document.querySelector('#scene').style.opacity)
   const start=await at()
   await snap('base')
   if(!mobile){
     await p.mouse.move(start.x,start.y)
     await p.mouse.wheel(0,-220)
     await p.waitForSelector('#fit:enabled')
     await settle()
     const zoomed=await at()
     assert.ok(zoomed.px>start.px*1.5&&Math.abs(zoomed.x-start.x)<2&&Math.abs(zoomed.y-start.y)<2)
     await p.keyboard.down('Shift')
     await p.mouse.down()
     await p.mouse.move(start.x+42,start.y+28)
     await p.mouse.up()
     await p.keyboard.up('Shift')
     const moved=await at()
     assert.ok(Math.abs(moved.x-zoomed.x-42)<2&&Math.abs(moved.y-zoomed.y-28)<2)
   }else{
     const cdp=await p.context().newCDPSession(p)
     const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({id,x,y}))})
     const {x,y}=start
     await touch('touchStart',[x,y])
     await touch('touchMove',[x-20,y])
     await touch('touchStart',[x-20,y],[x+80,y])
     await touch('touchMove',[x-45,y+25],[x+140,y+25])
     await touch('touchEnd')
     await settle()
     assert.ok((await at()).px>start.px*1.6)
   }
   const center=await at()
   const client=mobile&&await p.context().newCDPSession(p)
   async function slide(x,y,dx,dy){
     if(mobile){
       const finger=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:0}]})
       await finger('touchStart',x,y)
       await finger('touchMove',x+dx,y+dy)
       await finger('touchEnd')
     }else{
       await p.mouse.move(x,y)
       await p.mouse.down()
       await p.mouse.move(x+dx,y+dy)
       await p.mouse.up()
     }
   }
   await slide(20,88,24,20)
   assert.ok(Math.abs((await at()).x-center.x-24)<2,'background drag')
   await p.locator('#panView').click()
   const base=await at()
   for(const [dx,dy] of [[-25,0],[0,-30],[25,0],[0,30]]){
     const from=await at()
     await slide(from.x,from.y,dx,dy)
     const to=await at()
     assert.ok(Math.abs(to.x-from.x-dx)<2&&Math.abs(to.y-from.y-dy)<2,'hand drag')
   }
   await p.locator('#panView').click()
   for(const key of ['ArrowRight','ArrowDown','ArrowUp','ArrowLeft']){
     const last=await at()
     await p.keyboard.press(key)
     const next=await at()
     assert.ok(Math.hypot(next.x-last.x,next.y-last.y)>10,'pan '+key)
   }
   await settle()
   const returned=await at()
   assert.equal(returned.px,base.px)
   assert.ok(Math.hypot(returned.x-base.x,returned.y-base.y)<.01,"pan drifted after opposite arrow keys")
   if(mobile){
     const surface=await p.evaluate(()=>{
       const root=getComputedStyle(document.documentElement)
       const scene=document.querySelector('#scene').getBoundingClientRect()
       const shop=document.querySelector('#shop').getBoundingClientRect()
       return {fixed:getComputedStyle(document.body).position==='fixed',
         color:root.backgroundColor,full:scene.bottom>=innerHeight&&shop.bottom>=innerHeight}
     })
     assert.equal(surface.fixed,false)
     assert.equal(surface.color,'rgb(248, 222, 180)')
     assert.ok(surface.full)
   }
   await snap('zoom')
   assert.deepEqual(await state(),original)
   assert.equal(await p.locator('#undo').isDisabled(),true)
   const pos=await at()
   await p.touchscreen.tap(pos.x,pos.y)
   assert.equal(await p.locator('#name').textContent(),'Peony')
   await p.mouse.move(pos.x,pos.y)
   await p.mouse.down()
   await p.mouse.move(pos.x+.28*pos.px,pos.y-.08*pos.px)
   await snap('drag')
   await p.mouse.up()
   const after=await state()
   const change=after.stems.map((s,i)=>s.x-original.stems[i].x)
   assert.ok(change.some(x=>Math.abs(x-.28)<.025),'drag should follow zoomed world scale')
   await p.locator('#done').click()
   await p.locator('#undo').click()
   assert.deepEqual(await state(),original)
   await p.locator('#zoomIn').click()
   await settle()
   await snap('closer')
   async function photo(){
     await p.locator('#save').click()
     await p.waitForSelector('#download')
     const data=await p.locator('#inside img').getAttribute('src')
     await p.locator('#close').click()
     return data
   }
   const photoZoomed=mobile&&await photo()
   if(mobile)assert.ok((await at()).px>start.px)
   await p.locator('#fit').click()
   await settle()
   assert.deepEqual(await at(),start)
   if(mobile)assert.ok(photoZoomed===await photo(),'zoom affected photo framing')
   await p.keyboard.press('=')
   await settle()
   assert.ok((await at()).px>start.px)
   await p.keyboard.press('0')
   await settle()
   assert.deepEqual(await at(),start)
   // At maximum zoom the visible margins beside the floating tray must
   // contain the same uninterrupted scene as the space above it.
   if(mode==='desktop'){
     await p.setViewportSize({width:2048,height:1084})
     await p.waitForFunction(()=>document.querySelector('#scene').clientWidth===2048)
     await p.evaluate(()=>{
       for(let i=0;i<4;i++)document.querySelector('#scene').dispatchEvent(
         new WheelEvent('wheel',{clientX:1024,clientY:240,deltaY:-240}))
     })
     await settle()
     assert.equal(await p.locator('#fit').textContent(),'350%')
     const covered=await p.evaluate(()=>{
       const el=document.querySelector('#scene'),tray=document.querySelector('#picker').getBoundingClientRect()
       if(el.getBoundingClientRect().bottom<innerHeight)return false
       const sample=document.createElement('canvas')
       sample.width=innerWidth;sample.height=innerHeight
       const ctx=sample.getContext('2d')
       ctx.drawImage(el,0,0,innerWidth,innerHeight)
       return ctx.getImageData(0,tray.top+5,tray.left,45).data.some((v,i)=>i%4===3&&v>200)
     })
     assert.ok(covered,'scene cut off beside the inventory')
   }
   if(mobile){
     // Pan to the extreme where unconfined artwork used to make Safari
     // shrink the entire interface to 1/3.5 of the screen width.
     await p.evaluate(()=>{
       for(let i=0;i<5;i++)document.querySelector('#zoomIn').click()
       for(let i=0;i<20;i++)document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))
     })
     const checkWidth=async()=>{
       const metrics=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,
         document.querySelector('#scene').clientWidth,visualViewport.scale])
       assert.deepEqual(metrics,[390,390,390,1])
     }
     await checkWidth()
     await settle()
     await checkWidth()
     assert.equal(await p.locator('#fit').textContent(),'350%')
     await p.locator('#fit').click()
     await settle()
     await p.locator('#clear').click()
     await p.locator('#confirm').click()
     await p.locator('[data-key="zantedeschia"]').click()
     assert.equal((await state()).stems[0].type,'zantedeschia')
     assert.equal(await p.locator('#name').textContent(),'Zantedeschia')
     await settle()
     const tray=p.locator('#picker'),fold=p.locator('#fold')
     await p.addStyleTag({content:'html{--above:60px;--below:100px}'})
     await p.evaluate(()=>window.scrollTo(0,100))
     await p.waitForFunction(()=>window.scrollY===0)
     const open=await tray.boundingBox(),before=await at()
     assert.ok(844-open.y-open.height<=8 && open.height<=136)
     await fold.tap()
     await settle()
     assert.equal(await fold.getAttribute('aria-expanded'),'false')
     assert.ok((await tray.boundingBox()).height<=44)
     assert.ok((await at()).px>before.px)
     await p.locator('#zoomIn').tap()
     const level=await p.locator('#fit').textContent()
     await p.locator('nav button').nth(1).tap()
     await settle()
     assert.equal(await fold.getAttribute('aria-expanded'),'true')
     assert.equal(await p.locator('#fit').textContent(),level)
     assert.equal((await state()).stems[0].type,'zantedeschia')
   }
   assert.deepEqual(errors,[])
   console.log(mode,'passed zoom, pan, picking, dragging, undo and reset')
   await p.close()
 }
 await b.close()
})().catch(err=>{console.error(err);process.exit(1)})
