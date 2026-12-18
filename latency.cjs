// Measure event handlers and first draw on the actual game canvas.
// The browser's refresh interval and compositor add to these times.
const fs=require('node:fs')
;(async()=>{
 const b=await require('./browser.cjs')()
 const html=fs.readFileSync(process.argv[2]||'index.html','utf8')
 for(const [width,height,deviceScaleFactor] of [[1280,720,1],[390,844,2]]){
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor,hasTouch:true})
  p.on('pageerror',err=>console.error(err))
  p.on('console',m=>{if(['error','log'].includes(m.type()))console.log(m.text())})
  await p.route('http://game.test/**',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://game.test/')
  await p.waitForSelector('.card')
  await p.waitForTimeout(1700)
  await p.evaluate(async()=>{
    const el=document.querySelector('#scene'),gl=el.getContext('webgl2')
    const tick=()=>new Promise(r=>requestAnimationFrame(r))
    const drain=()=>gl&&gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    const w=el.clientWidth,h=el.clientHeight
    const px=parseFloat(getComputedStyle(document.getElementById('shadow')).fontSize)
    const base=h-parseFloat(getComputedStyle(document.getElementById('shadow')).bottom)
    el.setPointerCapture=()=>{}
    const fire=(event,x,y)=>el.dispatchEvent(new PointerEvent('pointer'+event,{clientX:x,clientY:y,isPrimary:true,pointerId:10,button:0}))
    const stats={}
    async function tap(name,x,y){
      await tick()
      const start=performance.now()
      fire('down',x,y)
      const down=performance.now()
      fire('up',x,y)
      drain()
      const end=performance.now()
      ;(stats[name]??=[]).push(end-start)
      ;(stats[name+' hit']??=[]).push(down-start)
      if(name==='flower'&&document.querySelector('#edit').hidden)throw Error('missed flower')
      if(name==='vase'&&!document.querySelector('[data-key="flute"]'))throw Error('missed vase')
    }
    for(let i=0;i<7;i++){
      await tap('flower',w*.5-px*1.28,base-px*3.93)
      await tap('vase',w*.5,base-px*1.16)
      document.querySelector('nav button').click()
    }
    for(const k in stats)stats[k]=+stats[k].sort((a,b)=>a-b)[3].toFixed(2)
    console.log(JSON.stringify({w,...stats}))
  })
  await p.close()
 }
 await b.close()
})().catch(err=>{console.error(err);process.exit(1)})
