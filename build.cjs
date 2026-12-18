const fs=require('fs')
const read=q=>fs.readFileSync(q,'utf8')
function data(file,type){return 'data:'+type+';base64,'+fs.readFileSync(file).toString('base64')}
const js=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,write:false,minify:true,legalComments:'inline'}).outputFiles[0].text
const css=read('style.css').replace('SHOP',data('shop.webp','image/webp')).replace('FONTDM',data('node_modules/@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff2','font/woff2')).replace('FONTF',data('node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff2','font/woff2'))
fs.writeFileSync('index.html',read('template.html').replace('/*STYLE*/',()=>css).replace('/*JS*/',()=>js))
const licenses=['three','lucide','@fontsource/dm-sans','@fontsource/fraunces'].map(name=>name+'\n'+read('node_modules/'+name+'/LICENSE')).join('\n\n')
fs.appendFileSync('index.html','\n<!--\n'+licenses.replaceAll('--','- -')+'\n-->\n')
