import {Vector3, BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, Quaternion} from 'three'
const pi=Math.PI, tau=2*pi,{sin,cos,sqrt,pow,abs,max,min}=Math
export const V=(...a)=>new Vector3(...a)
const up=V(0,1,0), right=V(1,0,0), front=V(0,0,1)
const color=h=>typeof h==='string'?[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255):h
const tint=(c,k)=>color(c).map(i=>i*k)
const mix=(a,b,t)=>{let l=color(b);return color(a).map((v,i)=>v+(l[i]-v)*t)}
const vec=(a,r,y=0)=>V(sin(a)*r,y,cos(a)*r)
const take=(p,d,s)=>p.clone().addScaledVector(d,s)
const local=(p,dir,tw=0)=>{
 const q=new Quaternion().setFromUnitVectors(up,dir.clone().normalize()).multiply(new Quaternion().setFromAxisAngle(up,tw))
 return (x,y,z)=>V(x,y,z).applyQuaternion(q).add(p)
}
function builder(seed){
 let P=[],C=[],I=[],N=[],patches=[]
 const parts={heads:[],leaves:[],twigs:[],spine:[]}
 function head(base,draw,small=false){
   const start=P.length
   draw()
   parts.heads.push({start,end:P.length,base,small})
 }
 function twig(a,b,r,c,tip=r,sides=7){
   const start=P.length
   const rows=12,d=b.clone().sub(a),L=d.length(),f=local(a,d)
   grid(sides,rows,(u,v)=>{
     const rad=r+(tip-r)*v
     return [f(sin(tau*u)*rad,L*v,cos(tau*u)*rad),tint(c,.88+v*.12)]
   },true)
   parts.twigs.push({start,end:P.length,a,b,rows,r})
 }
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function grid(w,h,point,loop=false){
  const n=P.length/3,step=w+1
  patches.push([n,w,h,loop])
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const [p,c]=point(i/w,j/h);P.push(p.x,p.y,p.z);C.push(...color(c))
    let k=n+j*step+i
    if(i&&j)I.push(k-step-1,k-step,k,k-step-1,k,k-1)
    if(i===w&&loop)N.push([k-w,k])
  }
 }
 function ball(p,rx,ry,rz,c,dir=up,w=9,h=6,tw=0){
  const f=local(p,dir,tw)
  grid(w,h,(u,v)=>{let a=u*tau,b=(v-.5)*pi
    return [f(rx*cos(b)*sin(a),ry*sin(b),rz*cos(b)*cos(a)),tint(c,.73+.27*v)]},true)
 }
 function rod(a,b,r,c,tip=r,sides=7){
  const d=b.clone().sub(a),L=d.length(),f=local(a,d)
  grid(sides,1,(u,v)=>[f(sin(tau*u)*(v?tip:r),L*v,cos(tau*u)*(v?tip:r)),tint(c,.88+v*.12)],true)
 }
 function stalk(points,r,c,tip=r){
   parts.radius=r
   const path=new CatmullRomCurve3(points),n=points.length*6,frames=path.computeFrenetFrames(n,false)
   for(let j=0;j<=n;j++)parts.spine.push(path.getPointAt(j/n))
   grid(9,n,(u,v)=>{let k=Math.round(v*n),rad=r+(tip-r)*v
    return [path.getPointAt(v).addScaledVector(frames.normals[k],sin(u*tau)*rad).addScaledVector(frames.binormals[k],cos(u*tau)*rad),tint(c,.83+v*.17)]},true)
   return path
 }
 function finish(){
   let g=new BufferGeometry()
   g.userData.patches=patches
   g.setIndex(I)
   g.setAttribute('position',new Float32BufferAttribute(P,3))
   g.setAttribute('color',new Float32BufferAttribute(C,3))
   g.computeVertexNormals()
   const normals=g.attributes.normal
   for(let [a,b] of N){
    let d=V().fromBufferAttribute(normals,a).add(V().fromBufferAttribute(normals,b)).normalize()
    normals.setXYZ(a,d.x,d.y,d.z);normals.setXYZ(b,d.x,d.y,d.z)
   }
   if(parts.spine.length)g.userData.parts=parts
   g.computeBoundingSphere()
   return g
 }
 function leaf(p,dir,L,W,c,tw=0,bend=.28,round=.73,small=false){
  const start=P.length
  const f=local(p,dir,tw),phase=rand()*6
  const blade=(x,t)=>f(x*W*pow(max(0,sin(pi*t)),round)*(1-.18*t),t*L,L*(bend*t*t+.06*sin(pi*t)) + W*sin(pi*t)*(.32*abs(x)+.11*x*sin(t*6+phase)) )
  grid(8,small?6:13,(u,t)=>{
    let x=u*2-1,g=.76+.24*t+.09*sin(t*pi)+.075*x
    return [blade(x,t),tint(mix(c,'#d7e788',.17*t+(x===0?.12:0)),g)]
  })
  if(!small){
   let a=p
   for(let i=1;i<=5;i++){let b=blade(0,i*.17);rod(a,b,W*.031*(1-i*.14),mix(c,'#dde69c',.48),W*.029*(1-i*.16),4);a=b}
  }
  parts.leaves.push({start,end:P.length,base:p,length:L,axis:blade(0,1).sub(p).normalize()})
 }
 // Petals grow around the local y axis. Each layer has its own radius, curl and colour falloff.
 function flower(type,p,n,s,palette,angle=0){
  const f=local(p,n,angle), D=(a,r,h)=>f(sin(a)*r,h,cos(a)*r).sub(p).normalize()
  const [base,edge,heart]=palette
  function ray(a,l,w,tilt,drop,c1,c2,shape=0,steps=9,offset=0){
   const ph=rand()*6
   grid(steps<=5?4:8,steps,(u,t)=>{
    const x=u*2-1,sk=sin(pi*t),z=pow(max(0,sk),shape===2?.62:.39)
    let wide=w*z*(.55+t*.8),r=offset+l*(t-(shape===1?.06:.023)*x*x*t*t+.015*sin(x*9+ph)*t*t)
    let h=tilt*t+drop*t*t+wide*(.35*x*x+.17*x*sin(ph+t*3)+.052*cos(x*8))
    return [f(s*(r*sin(a)+wide*x*cos(a)),s*h,s*(r*cos(a)-wide*x*sin(a))),tint(mix(c1,c2,min(1,t*1.25)),.83+.18*t+.045*cos(x*8))]
   })
  }
  function disk(rad,height,c,ct,num){
   ball(f(0,s*height,0),s*rad,s*rad*.64,s*rad,c,n,16,8)
   for(let i=0;i<num;i++){
     let r=sqrt((i+.5)/num),a=i*2.4,h=sqrt(1-r*r),sz=s*rad*(.8+rand()*.45)/sqrt(num)
     ball(f(s*rad*r*sin(a),s*(height+rad*h*.63),s*rad*r*cos(a)),sz,sz*1.35,sz,mix(c,ct,rand()),D(a,r,h),5,3)
   }
  }
  if(type==='zantedeschia'){
    // A single spiral spathe opens at the front and rolls back into a
    // pointed tip. The outer lip overlaps the inner lip at the throat.
    grid(72,32,(u,t)=>{
      const side=2*u-1,back=pow(cos(side*pi/2),2)
      const theta=pi+side*(pi+.58-.68*t*t)+.21*t
      const tip=pow(back,9),lip=pow(t,5)
      const r=.084+.27*t+.28*lip+side*(.018+.065*t)-.19*tip*lip
      const height=t*(.72+.54*back+.49*tip+.17*side)-lip*.15*(1-tip)
      const x=r*sin(theta)+.17*tip*lip,z=r*cos(theta)-.12*tip*lip
      const vein=.024*cos(26*theta+2*t)*sin(pi*t)
      const c=mix('#8db741',base,min(1,t*2.35))
      return [f(x*s,height*s,z*s),tint(mix(c,edge,t*t),.8+.2*t+vein+.055*side)]
    })
    // Golden spadix with a rounded tip and tiny raised florets.
    grid(24,36,(u,t)=>{
      const a=u*tau,r=.085*(1-.38*t)*sqrt(min(1,(1-t)*16))
      return [f(s*r*sin(a),s*(.22+.92*t),s*r*cos(a)),mix('#d47a09',heart,t)]
    },true)
    for(let i=0;i<130;i++){
      const t=.28+.68*i/130,a=i*2.4,r=.084*(1-.38*t)
      const q=f(s*r*sin(a),s*(.22+.92*t),s*r*cos(a))
      ball(q,s*.013,s*.018,s*.013,mix('#ed9c0b',heart,rand()),n,5,3)
    }
  }else if(['peony','rose','tulip','ranunculus'].includes(type)){
    let rose=type==='rose',tulip=type==='tulip',peony=type==='peony'
    // radial start, radial end, maximum bulge, tip height, half angular width
    const layers=tulip?[[3,.02,.65,.27,1.35,1.24],[3,.04,.47,.33,1.43,1.26]]:
    rose?[[5,.04,1,.05,.38,.98],[5,.09,.78,.13,.61,1.05],[5,.12,.58,.18,.77,1],[5,.1,.4,.18,.86,1.04],[4,.08,.23,.15,.91,1.25],[4,.03,.105,.1,.94,1.3],[3,.01,.03,.05,.95,1.65]]:
    peony?[[7,.05,.97,.15,.46,.74],[8,.11,.82,.22,.66,.64],[9,.14,.64,.27,.85,.58],[10,.13,.52,.24,.93,.51],[10,.1,.36,.25,1.03,.54],[9,.06,.22,.24,1.06,.62],[7,.05,.09,.18,1.1,.71],[5,.02,.025,.11,1.13,.91]]:
    Array.from({length:9},(_,i)=>[7,.06,.98-.12*i,.18,.38+.1*i-.004*i*i,.76])
    layers.forEach(([count,start,end,bump,H,span],k)=>{
     for(let i=0;i<count;i++){
      const a=i*tau/count+k*2.399+rand()*.16,ph=rand()*tau,alt=H*(.94+.115*rand()),wobble=peony?.022:rose?.017:.009
      const tip=mix(edge,base,k/layers.length*(tulip?.12:.64)+rand()*.1),dark=mix(base,heart,k/layers.length*.65)
      grid(peony?12:16,rose||tulip?13:9,(u,t)=>{
       let x=u*2-1,xt=x*x,t2=t*(1-(tulip?.27:peony?.064:.16)*xt)
       const wave=sin(x*8+ph)+.51*sin(x*18+ph*2)
       let angle=a+span*x*(.65+.35*sin(t*pi*.77))+t*(rose?.58:peony?.22:.07)
       let r=start+(end-start)*t2+bump*sin(t2*pi)+t*t*(wobble*wave+span*(rose?.14:.041)*x)
       if(rose)r+=.13*pow(t,6)*(1-xt)*(1-k*.13)
       let h=alt*t2+t*t*(wobble*wave+.037*x)+.024*k*t
       if(peony){
         // Curl each tip outwards, with a shallower scallop at the edges.
         // Keep neighbouring petals in a consistent over-under spiral.
         const curl=pow(t,4),radius=max(.018,end)
         angle=a+span*x*(.87+.09*sin(t*pi))+t*.22
         r=max(.008,radius*t2+bump*sin(t2*pi)+.027*(1-t2)+
           (.048*x+.009*wave)*curl*min(1,radius*6))
         h=(H+.024*k)*t2+(.024*sin(ph)+.009*wave-.048*xt*xt)*curl
       }
       if(rose)h-=.08*pow(t,5)*(1-xt)
       let col=mix(dark,tip,pow(t,1.45))
       return [f(s*r*sin(angle),s*h,s*r*cos(angle)),tint(col,.78+.246*sqrt(t)+.032*wave*t-.054*xt)]
      })
     }
    })
    ball(f(0,s*(tulip?.55:.41),0),s*.26,s*.32,s*.26,heart,n)
  }else if(type==='daisy'||type==='sunflower'||type==='aster'||type==='gerbera'){
    const sun=type==='sunflower',aster=type==='aster',ger=type==='gerbera'
    let count=sun?18:aster?14:ger?22:14
    for(let k=0;k<(ger?3:2);k++)for(let i=0;i<count;i++){
     let a=tau*(i+k*.54)/count
     ray(a,(.83+rand()*.11)*(1-k*(ger?.14:.103)),sun?.158:aster?.16:ger?.108:.134,.37+rand()*.26+.045*k,-.49+k*.11,base,edge,sun?2:1,9,.09)
    }
    disk(sun?.435:ger?.3:.275,.108,heart,sun?'#a95e24':'#ffce42',sun?165:74)
  }else if(type==='cosmos'||type==='poppy'||type==='lily'){
    let lily=type==='lily',num=lily?6:type==='poppy'?7:9
    for(let i=0;i<num;i++)ray(tau*i/num,.93+rand()*.12,lily?.29:type==='poppy'?.51:.36,lily?1.7:.6+rand()*.28,lily?-1.31:-.29+(.12*(i%2)),base,edge,lily?2:1,14)
    disk(.204,.135,heart,type==='poppy'?'#49344c':'#ffdd55',48)
    if(lily)for(let i=0;i<6;i++){
      let d=D(i*1.047,.36,1),b=take(p,d,s*(.63+.2*rand()))
      rod(p,b,.015*s,'#fceaae');ball(b,.035*s,.105*s,.04*s,'#a14926',D(i,1,.3))
    }
  }else{
    for(let i=0;i<5;i++)ray(i*tau/5,.98,.46,.52,-.17,base,edge,0,5)
    ball(f(0,.27*s,0),s*.23,s*.2,s*.23,heart,n,6,4)
  }
 }
 return {parts,grid,rand,stalk,rod,ball,leaf,flower,head,twig,finish,blade(base,draw){const start=P.length;draw();parts.leaves.push({base,start,end:P.length})}}
}
export const flowers={
 peony:['Peony',.78,'#ff657d','#ffcad8','#d92b56'],
 daisy:['Daisy',.55,'#ffecb7','#fffefa','#f49c08'],
 tulip:['Tulip',.61,'#ed4c49','#ffaf94','#c33337'],
 sunflower:['Sunflower',.78,'#ff8912','#ffda34','#56291f'],
 rose:['Rose',.67,'#bd103e','#ff6673','#740e2e'],
 lavender:['Lavender',.8,'#7744ad','#c89aff','#644bab'],
 cosmos:['Cosmos',.625,'#cb3c73','#ff9cc4','#ec8516'],
 lily:['Lily',.8,'#ed8752','#fff9de','#e9c442'],
 aster:['Aster',.54,'#8165be','#d5b6ff','#ff9d22'],
 poppy:['Poppy',.58,'#be1f23','#ff7054','#362339'],
 ranunculus:['Ranunculus',.535,'#f98b2a','#ffdf77','#bd5236'],
 gerbera:['Gerbera',.67,'#e33345','#ff9864','#902e2c'],
 blue:['Forget-me-not',.18,'#6152d6','#92cafa','#ffcf4d'],
 breath:["Baby’s breath",.105,'#f4e3ba','#fffef6','#f9d880'],
 zantedeschia:['Zantedeschia',.84,'#fff6ca','#fffdf8','#ffdd55']
}
export const greens={eucalyptus:'Eucalyptus',fern:'Fern',olive:'Olive',ruscus:'Ruscus',willow:'Willow',berries:'Berries',wheat:'Wheat'}
export const pots={flute:'Fluted',celadon:'Celadon',blush:'Blush',clay:'Terracotta',porcelain:'Porcelain',sky:'Sky blue',lilac:'Lilac'}
export const decor={pink:'Rose bow',cream:'Ivory bow',sage:'Sage bow',wine:'Velvet bow',monarch:'Butterfly',heart:'Heart pick',star:'Star pick',pearl:'Pearl spray'}
export const bows=['pink','cream','sage','wine']
export function plant({type,x,y,z,seed=1,scale=1,turn=0,lean},thumb=false){
 const B=builder(seed),{grid,rand,stalk,rod,ball,leaf,flower,head,twig}=B
 B.parts.type=type
 const p=V(x,y,z),R=Math.hypot(x,z),a=Math.atan2(x,z)+turn
 const sprig=type in greens||['lavender','breath','blue','pearl'].includes(type)
 const col=['#72934a','#70933d','#638441','#809941'][seed%4]
 const n=vec(thumb?.18:a,thumb?.83:lean??min(.96,.43+.196*R),type==='tulip'?1.66:type==='zantedeschia'?.87:thumb?.66:.42+rand()*.23).normalize()
 B.parts.facing=n
 const root=V(x*.15,2.4,z*.15),d=p.clone().sub(root)
 const bend=vec(a+1.57,.14*(rand()-.5))
 const path=stalk([V(-x*.12,.64,-z*.12),root,root.clone().addScaledVector(d,.51).add(bend).add(V(0,.14,0)),p],sprig?.032:.049,col,sprig?.012:.036)
 const t0=1-d.length()/path.getLength()
 const get=t=>path.getPointAt(max(0,min(1,t0+t*(1-t0))))
 if(type==='lavender'){
   for(let j=-1;j<2;j++){
    const start=get(.36),end=p.clone().add(vec(a+1.46,j*.34*scale,-abs(j)*.34))
    let dir=end.clone().sub(start).normalize(),L=scale*(1-abs(j)*.2),bottom=take(end,dir,-L)
    if(j)twig(start,end,.019,col,.009)
    head(end,()=>{
    for(let i=0;i<34;i++){
     let t=i/34,sz=L*(.108-.048*t),v=vec(i*2.4,.74,.72).normalize(),q=take(bottom,dir,L*t).addScaledVector(v,sz*.74)
     ball(q,sz*.64,sz,sz*.64,mix('#7045af','#d0a6ff',.24*t+.65*rand()),v,7,5)
    }
    })
    leaf(start,vec(a+1.4+j,1,1),.87,.085,'#779555',a)
   }
 }else if(['breath','blue','pearl','berries'].includes(type)){
   let berry=type==='berries',pearl=type==='pearl',blue=type==='blue'
   for(let j=0;j<6;j++){
     let aa=a+j*2.399,b=get(.51+j*.072),c=take(b,vec(aa,.4,.26),scale)
     twig(get(.3+j*.08),c,.015,col,.009)
     for(let k=0;k<(blue?3:5);k++){
       let v=vec(aa+2.4*k,.27*rand(),.21+rand()*.33),e=take(c,v,scale)
       twig(c,e,.009,pearl?'#d8a258':col,.006,5)
       head(e,()=>{
       if(berry||pearl)ball(e,.099*scale,.105*scale,.099*scale,berry?mix('#a5243e','#fb7053',rand()):'#fff1d2')
       else flower(type,e,vec(aa+k*1.02,.92,.6),flowers[type][1]*scale*(.67+rand()*.4),flowers[type].slice(2),k)
       },true)
     }
     if(berry||blue)leaf(b,vec(aa+.68,1,.7),.53,.145,col,aa)
   }
 }else if(type in greens){
   let [num,L,W,c,round]={
    eucalyptus:[14,.61,.296,'#659b82',.48],fern:[36,.74,.092,'#71973c',.74],olive:[16,.8,.126,'#82924b',.72],
    willow:[11,1.1,.13,'#99ad4e',.76],ruscus:[10,.85,.263,'#40824c',.8],wheat:[34,.24,.073,'#e5ac4a',.6]
   }[type]
   for(let i=0;i<num;i++){
    let t=i/num,b=get((type==='wheat'?.65:.19)+(type==='wheat'?.35:.81)*t)
    let side=a+(i%2?1:-1)*1.5+(type==='fern'?0:sin(i*1.3)*.65)
    const dir=vec(side,1,.29+rand()*.62).addScaledVector(d,.15).normalize()
    let k=(1.03-.55*t*t)*scale
    if(type==='wheat'){B.blade(b,()=>{ball(b,.067,.2,.069,mix(c,'#ffdb85',rand()),dir);rod(b,take(b,dir,.44),.007,c)},true)}
    else leaf(b,dir,L*k,W*k,tint(c,.96+.19*rand()),.35+sin(i)*.67,type==='willow'?-.43:.24,round,type==='fern')
   }
 }else if(type in flowers){
   if(thumb){
    for(let i of [-1,1])leaf(get(type==='tulip'?.49:(i===1?.625:.54)),vec(i*1.35,1,type==='tulip'?1.32:.48),type==='tulip'?1.09:flowers[type][1]*1.17,.145,'#699340',.45,.29)
   }else for(let i=0;i<3;i++){
    const aa=a+i*2.38+1.25,point=get(.18+i*.185),long=type==='tulip'
    leaf(point,vec(aa,1,long?1.4:.38+rand()*.7),scale*(long?1.68:.78+.36*rand()),.227*scale,col,aa,.26)
   }
   head(p,()=>{
   ball(take(p,n,-.05),.109,.123,.109,col,n)
   flower(type,p,n,flowers[type][1]*scale,flowers[type].slice(2),type==='zantedeschia'?(thumb?.18:a):seed*1.22)
   })
 }else{
   const f=local(p,vec(thumb?0:a,1,.27),0),gold='#d99c36'
   twig(get(.36),p,.024,gold)
   head(p,()=>{
   if(type==='monarch'){
    ball(p,.045,.045,.32,'#553c35',vec(a,1,.27))
    for(let h of [-1,1]){
     for(let j=0;j<2;j++){
      const wing=(u,v)=>f(h*scale*v*(.7-.16*j)*sin(u*pi*.88),scale*v*(.36-.09*j)*sin(u*pi*.88),scale*v*((.32*cos(u*pi*.88)+.232)*(j?1:-1)))
      grid(24,12,(u,v)=>[wing(u,v),v>.9||u<.07||u>.95?'#633c38':mix('#ec6645','#ffbd4a',v*.8-.2*cos(u*44))])
      for(let i=1;i<7;i++)ball(wing(i/8,.95),.024,.024,.024,'#fff7cb',up,5,4)
     }
     rod(f(0,0,.2),f(h*.12,0,.43),.012,'#503537')
    }
   }else{
    for(let h of [-1,1])grid(60,7,(u,v)=>{
     let t=tau*u,r=(.36+.14*cos(t*5))*v*scale
     return [type==='heart'?f(.42*scale*v*pow(sin(t),3),h*.16*(1-v*v),-scale*v*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))*.027):f(r*sin(t),h*.135*(1-v),-r*cos(t)),type==='heart'?'#f57283':'#ffcc52']
    },true)
   }
   })
 }
 return B.finish()
}
const rims=new Map()
export function vase(type){
 const B=builder(0),{grid}=B
 const [c,ribs,depth,profile]={
  flute:['#fff4dd',26,.032,[.75,.94,1.04,1.07,1.04,.94,.74,.62,.635]],
  celadon:['#91c7b1',0,0,[.72,1,1.22,1.24,1.16,.91,.66,.61,.68]],
  blush:['#ffafac',12,.06,[.67,.75,.93,.97,.94,.83,.68,.66,.75]],
  clay:['#d67748',0,0,[.78,.85,.9,.98,1.07,1.13,.91,.64,.65]],
  porcelain:['#fff9ed',0,0,[.58,.81,.95,.93,.88,.79,.65,.63,.74]],
  sky:['#93bfdd',32,.017,[.8,.85,.85,.85,.85,.85,.82,.67,.67]],
  lilac:['#cea7db',9,.063,[.71,.89,1.12,1.13,.97,.78,.7,.68,.77]]
 }[type]
 const ys=[.06,.22,.52,.86,1.21,1.56,1.86,2.13,2.4]
 const path=new CatmullRomCurve3([V(.14,0),V(profile[0]-.08,0),...profile.map((r,i)=>V(r,ys[i])),V(profile[8]+.025,2.455),V(profile[8]-.028,2.49),V(profile[8]-.08,2.455),V(profile[8]-.105,2.38),V(.5,1.65),V(0,1.58)])
 grid(208,104,(u,t)=>{
   let a=u*tau,{x:r,y}=path.getPoint(t),h=y/2.5,v=min(1,max(0,(2-y)*4))*min(1,y*6),ridge=.5+.5*cos(a*ribs)
   let col=c
   if(type==='porcelain'&& (abs(y-(1.26+.136*cos(8*a)))<.056||abs(y-.33)<.048||abs(y-1.68)<.044||cos(16*a)*cos(y*14)>.48&&y<1.17&&y>.46))col='#3868a7'
   if(type==='clay'&& (abs(y-1.62)<.06||abs(y-1.42)<.04))col='#f7c994'
   if(t>.8)col=tint(c,.52)
   return [vec(a,r+v*depth*(2*ridge-1),y),tint(col,(.81+.19*min(1,h*4))*(1-.05*(1-ridge)*v))]
 },true)
 for(let [y,r] of [[2.455,profile[8]+.021],[.055,profile[0]-.005]]){
  grid(144,8,(u,v)=>[vec(u*tau,r+.018*cos(v*tau),y+.018*sin(v*tau)),type==='clay'?'#ffcc9a':'#dca44b'],true)
 }
 // Remember the outer radius at each height for the bow and its tails.
 const outer=[]
 for(let j=0;j<=104;j++){
   const {x,y}=path.getPoint(j/104)
   outer.push([y,x+depth*min(1,max(0,(2-y)*4))])
   if(y>2.45)break
 }
 rims.set(type,outer)
 return B.finish()
}
export function ribbon(type,pot='flute'){
 const widen=({celadon:.105,clay:.115,blush:.015,sky:.056,lilac:.061,porcelain:0})[pot]||0
 const B=builder(1),{grid,ball}=B,c={pink:'#f78592',cream:'#ffe2ae',sage:'#8caf82',wine:'#ae254a'}[type]
 grid(112,12,(u,v)=>[vec(u*tau,.679+widen*.61+.01*sin(pi*v)+(.071+widen*.53)*pow(1-v,2),2.02+v*.204+.023*sin(u*tau*2)),tint(c,.86+.13*v+.04*sin(v*8))],true)
 for(let s of [-1,1]){
  grid(18,44,(u,t)=>{
   let x=u*2-1,w=(.055+.16*sin(pi*t))*x
   return [V(s*(.055+.685*sin(pi*t)+w*.23),2.127+.21*sin(t*tau)+.13*sin(pi*t)+w*.43,.807+widen+.14*sin(t*tau+.3)+w+.027*sin(u*pi*3)),tint(c,.89+.1*sin(t*tau)+.055*cos(u*6*pi))]
  })
  grid(18,34,(u,t)=>{
   let x=u*2-1,k=t*(1-.115*(1-abs(x))),w=x*(.096+.064*k)
   return [V(s*(.065+.51*k+.045*sin(7*k)+w),2.135-(s===1?.96:1.13)*k+.07*x*k, .86+widen+.34*sin(k*1.6)+.06*sin(8*k)+.04*cos(u*2*pi)+s*w*cos(4*k)),tint(c,.87+.08*sin(k*11)+.052*cos(u*5*pi))]
  })
 }
 ball(V(0,2.135,.85+widen),.163,.145,.145,c,up,24,16)
 if(!rims.has(pot))vase(pot).dispose()
 const outer=rims.get(pot),g=B.finish(),pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=Math.hypot(x,z)
   const k=outer.findIndex(([h])=>h>=y)
   if(k<1)continue
   const [u,a]=outer[k-1],[v,b]=outer[k]
   const limit=a+(b-a)*(y-u)/(v-u)+.022
   if(r<limit){
     if(i<113*13)pos.setXYZ(i,x*limit/r,y,z*limit/r)
     else pos.setZ(i,sqrt(max(0,limit*limit-x*x)))
   }
 }
 g.computeBoundingSphere()
 return g
}
