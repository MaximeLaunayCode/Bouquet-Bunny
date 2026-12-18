const fs=require('node:fs')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await require('./browser.cjs')()
 const html=fs.readFileSync('index.html','utf8')
 for(const mode of ['auto','webgl']){
  const p=await b.newPage({viewport:{width:960,height:680},hasTouch:true})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(mode=>{
    if(mode==='webgl')Object.defineProperty(window,'WebAssembly',{value:undefined})
    window.solves=0
    window.Worker=class extends Worker{
      constructor(...args){
        super(...args)
        this.addEventListener('message',e=>{if(e.data)window.solves++})
      }
    }
  },mode)
  await p.route('http://game.test/**',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://game.test/')
  await p.waitForSelector('.card')
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bloomroom-studio-v1')))
  const initial=await state()
  const at=await p.evaluate(()=>{
    const shadow=getComputedStyle(document.getElementById('shadow'))
    const w=innerWidth,h=document.getElementById('scene').clientHeight
    const px=parseFloat(shadow.fontSize)
    return {x:w/2-px*1.28,y:h-parseFloat(shadow.bottom)-px*3.93,px}
  })
  // Read rendered pixels, including WebGL, before and during a gesture.
  // Compare only pixels covered by both models to ignore silhouette changes.
  const snapshot=name=>p.evaluate(name=>{
    const scene=document.getElementById('scene')
    const canvas=document.createElement('canvas')
    canvas.width=scene.clientWidth;canvas.height=scene.clientHeight
    const ctx=canvas.getContext('2d')
    ctx.drawImage(scene,0,0,canvas.width,canvas.height)
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data
    if(name==='idle'){window.idle=data;return}
    let sum=0,diff=0,count=0,changed=0
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]<250||idle[i+3]<250)continue
      const d=data[i+1]-idle[i+1]
      sum+=d;diff+=Math.abs(d);count++
      if(Math.abs(d)>4)changed++
    }
    return {delta:sum/count,error:diff/count,changed,count}
  },name)
  await snapshot('idle')
  await p.mouse.click(at.x,at.y)
  const flower=await snapshot('pick')
  assert.ok(flower.changed>100&&flower.error<3,'highlight should affect only the flower')
  const vase={x:480,y:at.y+at.px*(3.93-1.16)}
  await p.touchscreen.tap(vase.x,vase.y)
  await p.waitForSelector('[data-key="flute"]')
  const restored=await snapshot('vase')
  assert.ok(restored.count>20000&&restored.error<.3,'vase tap should restore all shading')
  await p.mouse.move(vase.x,vase.y)
  await p.mouse.down()
  await p.mouse.move(vase.x+16,vase.y)
  await p.mouse.move(vase.x,vase.y)
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const moving=await snapshot('move')
  console.log(mode,{flower,restored,moving})
  assert.ok(moving.count>20000&&Math.abs(moving.delta)<6,'lighting changed during rotation')
  await p.mouse.up()
  await p.mouse.move(at.x,at.y)
  await p.mouse.down()
  await p.mouse.move(at.x+at.px*2.6,at.y-15)
  await p.waitForFunction(()=>window.solves>0,null,{timeout:15000})
  await p.mouse.up()
  assert.notDeepEqual((await state()).stems,initial.stems)
  await p.locator('#undo').click()
  assert.deepEqual((await state()).stems,initial.stems)
  await p.locator('#save').tap()
  await p.waitForSelector('#download')
  assert.equal(await p.locator('#inside img').evaluate(el=>el.naturalWidth),1400)
  assert.deepEqual(errors,[])
  console.log(mode,'passed long drag, background solve, undo and photo export')
  await p.close()
 }
 await b.close()
})().catch(err=>{console.error(err);process.exit(1)})
