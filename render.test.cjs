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
