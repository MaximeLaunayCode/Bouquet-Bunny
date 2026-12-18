const fs=require('fs')
const read=q=>fs.readFileSync(q,'utf8')
function data(file,type){return 'data:'+type+';base64,'+fs.readFileSync(file).toString('base64')}
const {execFileSync}=require('node:child_process')
const binary=execFileSync(process.execPath,['node_modules/assemblyscript/bin/asc.js','raster.ts','--runtime','stub','--optimize','--noAssert','--outFile'])
const worker=require('esbuild').buildSync({entryPoints:['worker.js'],bundle:true,write:false,minify:true}).outputFiles[0].text
const js=require('esbuild').buildSync({entryPoints:['main.js'],define:{DRAG_WORKER:JSON.stringify(worker),RASTER_WASM:JSON.stringify(binary.toString("base64"))},bundle:true,write:false,minify:true,legalComments:'inline'}).outputFiles[0].text
const css=read('style.css').replace('SHOP',data('shop.webp','image/webp')).replace('FONTDM',data('node_modules/@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff2','font/woff2')).replace('FONTF',data('node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff2','font/woff2'))
fs.writeFileSync('index.html',read('template.html').replace('/*STYLE*/',()=>css).replace('/*JS*/',()=>js))
const licenses=['three','lucide','@fontsource/dm-sans','@fontsource/fraunces'].map(name=>name+'\n'+read('node_modules/'+name+'/LICENSE')).join('\n\n')
fs.appendFileSync('index.html','\n<!--\n'+licenses.replaceAll('--','- -')+'\n-->\n')
