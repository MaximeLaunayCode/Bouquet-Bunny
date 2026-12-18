(async()=>{
 const b=await require('./browser.cjs')(),p=await b.newPage()
 p.on('pageerror',console.log);p.on('console',m=>console.log(m.text()))
 await p.addScriptTag({content:require('esbuild').buildSync({entryPoints:['icons.js'],bundle:true,write:false}).outputFiles[0].text})
 const data=await p.evaluate(()=>makeIcons())
 require('fs').writeFileSync('icons.json',JSON.stringify(data))
 await b.close()
})()
