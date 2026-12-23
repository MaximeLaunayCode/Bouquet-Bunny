const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:430,height:760}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
await p.goto('http://localhost:8000/');await p.waitForFunction(()=>window.game,null,{timeout:60000});
const out=await p.evaluate(async()=>{const g=window.game,{R}=g,gl=R.gl;g.hold(true);const {LOOKS}=await import('/src/looks.js'),{load}=await import('/neighbours/fur.js');const N=await load(R),r=[];
const shot=(W,H,eye,at,fov,span,list,shells,cell)=>{const cv=R.canvas;cv.width=W;cv.height=H;R.size(W,H);R.camera(eye,at,fov,W/H);let U,done=0;const use=R.use.bind(R);R.use=(q,v)=>{if(q===R.pr.main)U=v;if(q===R.pr.room&&!done){done=1;R.use=use;for(const l of list)N.draw(U,l[0],l[1],shells,cell);use(q,v);gl.bindVertexArray(R.empty);return;}use(q,v);};
R.render({batches:[],look:LOOKS.morning,time:1,yaw:0,rimY:-9,rimR:1,baseR:1,room:true,disc:.42,span,motes:30,lampP:[0,0,0,1],lampC:[0,0,0],focus:[0,.8,0],shadowR:4});R.use=use;return cv.toDataURL('image/jpeg',.93);};
r.push(shot(880,1100,[0,1.35,6.4],[0,.80,0],.34,[7,5,0],[[[0,0,0,1],-.23]],24,112));r.push(shot(430,430,[0,2.6,15],[0,1.6,0],.30,[9,7,0],[[[-.9,0,0,1.12],.5],[[1,0,0,1.12],-.4]],12,64));return r;});
out.forEach((o,i)=>fs.writeFileSync(__dirname+'/preview-'+i+'.jpg',Buffer.from(o.split(',')[1],'base64')));await b.close();})();
