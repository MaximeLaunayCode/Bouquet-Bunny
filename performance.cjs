// Measure continuous pointer moves through the actual game. Wait for the GPU at
// each boundary so queued WebGL work can't be mistaken for completed frames.
const fs=require('node:fs')
;(async()=>{
 const b=await require('./browser.cjs')()
 const html=fs.readFileSync(process.argv[2]||'index.html','utf8')
 for(const [width,height,deviceScaleFactor] of [[1280,720,1],[390,844,2]]){
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor})
  p.on('pageerror',err=>console.error(err))
  p.on('console',m=>{if(['error','log'].includes(m.type()))console.log(m.text())})
  await p.route('http://game.test/**',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://game.test/')
  await p.waitForSelector('.card')
  await p.evaluate(async(count)=>{
    const el=document.querySelector('#scene'),gl=el.getContext('webgl2')
    const tick=()=>new Promise(r=>requestAnimationFrame(r))
    const drain=()=>gl&&gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    const w=el.clientWidth,h=el.clientHeight
    const px=parseFloat(getComputedStyle(document.getElementById('shadow')).fontSize)
    const base=h-parseFloat(getComputedStyle(document.getElementById('shadow')).bottom)
    el.setPointerCapture=()=>{}
    let draws=0
    const draw=gl?.drawElements.bind(gl)
    if(!gl){
      const ctx=el.getContext('2d'),put=ctx.putImageData.bind(ctx)
      ctx.putImageData=(...args)=>{draws++;return put(...args)}
    }else gl.drawElements=(...args)=>{draws++;return draw(...args)}
    const fire=(event,x,y)=>el.dispatchEvent(new PointerEvent('pointer'+event,{clientX:x,clientY:y,isPrimary:true,pointerId:10,button:0}))
    const dbg=gl?.getExtension('WEBGL_debug_renderer_info')
    drain()
    console.log(JSON.stringify({w,h,px,base,renderer:gl?dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):"WebAssembly"}))
    async function run(name,x,y,dist){
      const xy=i=>[x+dist*Math.sin(i*Math.PI*2/count),y+(name==='drag'?px*.22*(1-Math.cos(i*Math.PI*2/count)):0)]
      fire('down',x,y)
      for(let i=1;i<=4;i++){fire('move',...xy(i));await tick()}
      drain();draws=0
      const t=performance.now()
      for(let i=1;i<=count;i++){fire('move',...xy(i));await tick()}
      drain()
      const elapsed=performance.now()-t
      const t2=performance.now();fire('up',x,y);drain()
      console.log(JSON.stringify({name,count,draws,fps:+(count*1000/elapsed).toFixed(2),ms:+(elapsed/count).toFixed(2),releaseMs:Math.round(performance.now()-t2),selected:document.querySelector('#edit').hidden?'':document.querySelector('#name').textContent}))
    }
    await run('rotate',w*.15,base-px*1.6,Math.min(w*.13,155))
    await run('drag',w*.5-px*1.28,base-px*3.93,px*.52)
  },Number(process.argv[3]||16))
  await p.close()
 }
 await b.close()
})().catch(err=>{console.error(err);process.exit(1)})
