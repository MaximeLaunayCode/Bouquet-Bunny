import {Box3,Vector3} from 'three'

// Interval bounds along fixed directions enclose every triangle of a flower.
// One clear interval suffices to separate a pair, even for flat or tilted blooms.
const axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)]
for(let i=0;i<42;i++){
  const y=(i+.5)/42, r=Math.sqrt(1-y*y),a=i*2.39996323
  axes.push(new Vector3(r*Math.cos(a),y,r*Math.sin(a)))
}
const margin=.018
function measure(part,src){
  const lo=[],hi=[]
  for(const d of axes){
    let min=Infinity,max=-Infinity
    for(let i=part.start;i<part.end;i+=3){
      const t=src[i]*d.x+src[i+1]*d.y+src[i+2]*d.z
      if(t<min)min=t
      if(t>max)max=t
    }
    lo.push(min);hi.push(max)
  }
  Object.assign(part,{lo,hi,axes,offset:new Vector3(),weight:part.small?20:1})
}

// Solve in bouquet space. Orbiting the camera never rearranges a bouquet.
function contact(a,b,move,pressure=false){
  const x=b.offset.x-a.offset.x,y=b.offset.y-a.offset.y,z=b.offset.z-a.offset.z
  let best=Infinity,normal,sign
  for(let i=0;i<axes.length;i++){
    const d=axes[i],delta=x*d.x+y*d.y+z*d.z
    const l=a.hi[i]-b.lo[i]-delta+margin,r=b.hi[i]-a.lo[i]+delta+margin
    if(l<=0||r<=0)return 0
    if(l<best){normal=d;best=l;sign=1}
    if(r<best){normal=d;best=r;sign=-1}
  }
  if(pressure&&best>.003){
    record(a,normal,sign,best)
    record(b,normal,-sign,best)
  }
  if(move){
    const shift=sign*best*1.12/(a.weight+b.weight)
    a.offset.addScaledVector(normal,-shift*a.weight)
    b.offset.addScaledVector(normal,shift*b.weight)
  }
  return best
}
// Save a few distinct load directions. Broad contacts should create a
// single fold even when several florets are pressing on the same petal.
function record(h,normal,sign,depth){
  const n=normal.clone().multiplyScalar(sign)
  const existing=h.loads.find(load=>load.n.dot(n)>.72)
  if(existing){
    if(depth>existing.depth)Object.assign(existing,{n,depth})
  }else h.loads.push({n,depth})
}
function flexHeads(heads,geometries,pressure){
  const sorted=heads.slice().sort((a,b)=>a.lo[0]-b.lo[0])
  for(let i=0;i<sorted.length;i++){
    const a=sorted[i]
    for(let j=i+1;j<sorted.length&&sorted[j].lo[0]<a.hi[0]+margin;j++)
      contact(a,sorted[j],false,true)
  }
  const v=new Vector3()
  for(const g of geometries){
    const {source,heads,type,facing}=g.userData.parts
    const arr=g.attributes.position.array
    for(const h of heads){
      if(!h.loads.length||['pearl','heart','star','berries'].includes(type))continue
      const loads=h.loads.sort((a,b)=>b.depth-a.depth).slice(0,3)
      // Cache the local shape only. A rigid translation changes the world
      // bounds but does not change the surface under the same contact loads.
      const key=pressure+'|'+loads.map(({n,depth})=>[n.x,n.y,n.z,depth].join()).join('|')
      if(h.saved?.key===key){
        arr.set(h.saved.shape,h.start)
        h.lo=h.saved.lo;h.hi=h.saved.hi;h.flexed=true
        continue
      }
      arr.set(source.subarray(h.start,h.end),h.start)
      for(const {n,depth} of loads){
        const idx=axes.findIndex(d=>Math.abs(d.dot(n))>.999999)
        const extent=(axes[idx].dot(n)>0?h.hi[idx]:-h.lo[idx])-h.base.dot(n)
        if(extent<.045)continue
        const compression=pressure*Math.min(.235*extent,depth*.49)
        const curl=facing.clone().addScaledVector(n,-facing.dot(n))
        const displacement=n.clone().multiplyScalar(-compression).addScaledVector(curl,compression*.69)
        for(let i=h.start;i<h.end;i+=3){
          v.fromArray(arr,i).sub(h.base)
          // The stem attachment stays fixed. The thin outer edge gives way
          // faster than the interior, rolling a little toward the bloom face.
          const t=Math.max(0,Math.min(1,(v.dot(n)/extent-.23)/.77))
          if(!t)continue
          const amount=t*t*(1.55-.55*t)
          arr[i]+=amount*displacement.x
          arr[i+1]+=amount*displacement.y
          arr[i+2]+=amount*displacement.z
        }
      }
      measure(h,arr)
      h.saved={key,shape:arr.slice(h.start,h.end),lo:h.lo,hi:h.hi}
      h.flexed=true
    }
  }
}
function solve(heads){
  const sorted=heads.slice()
  for(let pass=0;pass<112;pass++){
    let worst=0
    for(const a of sorted)a.left=a.lo[0]+a.offset.x
    sorted.sort((a,b)=>a.left-b.left)
    for(let i=0;i<sorted.length;i++){
      const a=sorted[i]
      for(let j=i+1;j<sorted.length&&sorted[j].left<a.hi[0]+a.offset.x+margin;j++){
        worst=Math.max(worst,contact(a,sorted[j],true))
      }
      const floor=2.57-a.lo[1]-a.offset.y
      if(floor>0){a.offset.y+=floor;worst=Math.max(worst,floor)}
    }
    if(worst<.0005)break
  }
}

// Fixed-size spatial bins limit branch and leaf queries to their neighbours.
class Space {
  cells=new Map()
  visit(x,y,z,X,Y,Z,fn){
    for(let i=Math.floor(x*2);i<=Math.floor(X*2);i++)
      for(let j=Math.floor(y*2);j<=Math.floor(Y*2);j++)
        for(let k=Math.floor(z*2);k<=Math.floor(Z*2);k++)fn(i*65536+j*256+k)
  }
  put(b){
    this.visit(b.lo[0],b.lo[1],b.lo[2],b.hi[0],b.hi[1],b.hi[2],id=>{
      let list=this.cells.get(id)
      if(!list)this.cells.set(id,list=[])
      list.push(b)
    })
  }
  near(x,y,z,X,Y,Z){
    const hits=new Set()
    this.visit(x,y,z,X,Y,Z,id=>{
      const list=this.cells.get(id)
      if(list)for(const obj of list){
        if(obj.hi[0]>=x&&obj.lo[0]<=X&&obj.hi[1]>=y&&obj.lo[1]<=Y&&obj.hi[2]>=z&&obj.lo[2]<=Z)hits.add(obj)
      }
    })
    return hits
  }
}
function solid(h,offset,scale=1){
  const lo=[],hi=[]
  for(let i=0;i<axes.length;i++){
    const t=axes[i].dot(offset)
    lo.push(h.lo[i]*scale+t)
    hi.push(h.hi[i]*scale+t)
  }
  return {lo,hi}
}
function moveBlock(g,start,end,offset,scale=1,src=g.userData.parts.source){
  const arr=g.attributes.position.array
  for(let i=start;i<end;i+=3){
    arr[i]=src[i]*scale+offset.x
    arr[i+1]=src[i+1]*scale+offset.y
    arr[i+2]=src[i+2]*scale+offset.z
  }
}
function tube(a,b,r,owner){
  const lo=[],hi=[]
  for(const d of axes){
    const x=d.dot(a),y=d.dot(b)
    lo.push(Math.min(x,y)-r)
    hi.push(Math.max(x,y)+r)
  }
  return {lo,hi,owner}
}
// Find the least displacement that puts a whole connected segment outside a
// common face of the solid. Anchored ends constrain which exit is possible.
function repel(a,b,r,obj,fixA,fixB){
  let cost=Infinity,da=0,db=0,axis
  for(let k=0;k<axes.length;k++){
    const d=axes[k],p=d.dot(a),q=d.dot(b),min=obj.lo[k]-r,max=obj.hi[k]+r
    if(Math.max(p,q)<=min||Math.min(p,q)>=max)return 0
    const l=Math.max(0,p-min),m=Math.max(0,q-min)
    const u=Math.max(0,max-p),v=Math.max(0,max-q)
    const low=l*l+m*m,high=u*u+v*v
    if(low<cost&&!(fixA&&l>0)&&!(fixB&&m>0)){cost=low;da=-l;db=-m;axis=d}
    if(high<cost&&!(fixA&&u>0)&&!(fixB&&v>0)){cost=high;da=u;db=v;axis=d}
  }
  if(!axis)return 0
  a.addScaledVector(axis,da*1.001)
  b.addScaledVector(axis,db*1.001)
  return cost
}
function clearance(a,b,obj){
  let best=-Infinity
  for(let i=0;i<axes.length;i++){
    const d=axes[i],u=d.dot(a),v=d.dot(b)
    best=Math.max(best,Math.min(u,v)-obj.hi[i],obj.lo[i]-Math.max(u,v))
    if(best>.06)break
  }
  return best
}
function gaps(space,a,b,r,owner,skip){
  const all=space.near(Math.min(a.x,b.x)-r,Math.min(a.y,b.y)-r,Math.min(a.z,b.z)-r,
    Math.max(a.x,b.x)+r,Math.max(a.y,b.y)+r,Math.max(a.z,b.z)+r)
  let room=r
  for(const obj of all){
    if(obj===skip||obj.owner===owner)continue
    room=Math.min(room,clearance(a,b,obj))
  }
  return room
}
// Locally reroute an obstructed span. Every candidate includes both of its
// connections, so a detour cannot just hand the collision to the next joint.
function detour(space,path,i,r,owner,skip,fixedTip){
  const last=path.length-1
  const room=(a,b)=>gaps(space,a,b,r,owner,skip)
  for(const width of [1,2,4,8]){
    const left=Math.max(0,i-width+1),right=Math.min(last,i+width)
    for(let k=0;k<64;k++){
      const d=axes[(k*13+2)%axes.length],m=(k%2?1:-1)*(.034+Math.floor(k/12)*.046)*Math.sqrt(width)
      const temp=[]
      let good=true
      for(let j=left;j<=right;j++){
        const s=(j-left)/(right-left)
        const candidate=path[j].clone()
        if(j>0&&(j<last||!fixedTip)){
          if(width>1)candidate.lerp(path[left].clone().lerp(path[right],s),.5)
          candidate.addScaledVector(d,m*(width===1?((k%3===0&&j===left)||(k%3===1&&j===right)?0:1):Math.sin(Math.PI*s)))
          candidate.y=Math.max(2.553,candidate.y)
        }
        const prev=temp.at(-1)||path[left-1]
        if(prev&&room(prev,candidate)<r*.38){good=false;break}
        temp.push(candidate)
      }
      if(!good||(right<last&&room(temp.at(-1),path[right+1])<r*.38))continue
      temp.forEach((v,n)=>path[left+n].copy(v))
      return true
    }
  }
  return false
}
function route(space,path,r,owner,skip,fixedTip){
  const last=path.length-1
  const p=path[0].clone(),q=p.clone()
  for(const point of path){p.min(point);q.max(point)}
  const nearby=Array.from(space.near(p.x-.18,p.y-.18,p.z-.18,q.x+.18,q.y+.18,q.z+.18))
    .filter(h=>h!==skip&&h.owner!==owner)
  if(!nearby.length)return null
  let pass=0
  for(;pass<26;pass++){
    let worst=0
    for(let j=0;j<last;j++){
      const i=pass%2?last-1-j:j,a=path[i],b=path[i+1]
      const x=Math.min(a.x,b.x)-r,y=Math.min(a.y,b.y)-r,z=Math.min(a.z,b.z)-r
      const X=Math.max(a.x,b.x)+r,Y=Math.max(a.y,b.y)+r,Z=Math.max(a.z,b.z)+r
      for(const obj of nearby){
        if(obj.hi[0]<x||obj.lo[0]>X||obj.hi[1]<y||obj.lo[1]>Y||obj.hi[2]<z||obj.lo[2]>Z)continue
        worst=Math.max(worst,repel(a,b,r,obj,i===0,fixedTip&&i+1===last))
      }
      if(i)a.y=Math.max(a.y,2.553)
      if(!fixedTip||i+1<last)b.y=Math.max(b.y,2.553)
    }
    if(worst<.0000002)break
    if(pass<8)for(let i=1;i<last;i++)path[i].multiplyScalar(.66).addScaledVector(path[i-1],.17).addScaledVector(path[i+1],.17)
  }
  // Check the final route against the full neighbourhood. A last adjustment
  // can touch a previously cleared strand, particularly in a dense bunch.
  for(let i=0;i<last;i++){
    if(gaps(space,path[i],path[i+1],r,owner,skip)<.002)
      detour(space,path,i,r,owner,skip,fixedTip)
  }
  const widths=new Float32Array(last+1).fill(r)
  for(let i=0;i<last;i++){
    const room=gaps(space,path[i],path[i+1],r,owner,skip)
    if(room<r-.002){
      if(room<.0002)owner.hits++
      widths[i]=Math.min(widths[i],Math.max(.0001,room-.001))
      widths[i+1]=Math.min(widths[i+1],Math.max(.0001,room-.001))
    }
  }
  return widths
}
// Interpolate along the stem at each leaf/branch attachment.
function attach(p,spine,path){
  let best=Infinity,edge=0,t=0
  for(let i=1;i<spine.length;i++){
    const line=spine[i].clone().sub(spine[i-1])
    const f=Math.max(0,Math.min(1,p.clone().sub(spine[i-1]).dot(line)/line.lengthSq()))
    const d=line.multiplyScalar(f).add(spine[i-1]).distanceToSquared(p)
    if(d<best){best=d;edge=i-1;t=f}
  }
  return path[edge].clone().lerp(path[edge+1],t)
}
function stem(space,g,slot,factor=1){
  const parts=g.userData.parts,{heads,spine,twigs}=parts
  const tip=spine.at(-1),main=heads.find(h=>h.base.distanceToSquared(tip)<1e-8)
  const target=tip.clone()
  if(main)target.add(main.offset)
  const n=spine.length-1,collar=spine.findIndex(p=>p.y>=2.4)
  const path=spine.map((p,i)=>{
    if(i<=collar)return new Vector3(slot.x,1.8+.76*i/collar,slot.z)
    const t=(i-collar)/(n-collar)
    return slot.clone().lerp(target,t).addScaledVector(new Vector3(0,1,0),.095*Math.sin(Math.PI*t))
  })
  parts.hits=0
  const r=parts.radius*factor
  const widths=route(space,path.slice(collar),r+.004,parts,main?.solid,!!main)
  for(let j=0;j<=n;j++){
    const scale=factor*(widths&&j>=collar?Math.min(1,widths[j-collar]/r):1)
    const delta=path[j].clone().addScaledVector(spine[j],-scale)
    moveBlock(g,j*30,(j+1)*30,delta,scale)
    if(j>collar)space.put(tube(path[j-1],path[j],widths?Math.min(r,Math.max(widths[j-collar-1],widths[j-collar])):r,parts))
  }
  const ends=new Map()
  for(const twig of twigs){
    const {a,b,start,end,rows}=twig,r=twig.r*factor
    const head=heads.find(h=>h.base===b)
    const u=ends.get(a)||attach(a,spine,path)
    const v=b.clone()
    if(head)v.add(head.offset)
    else v.y=Math.max(v.y,2.62)
    const branch=Array.from({length:rows+1},(_,j)=>u.clone().lerp(v,j/rows))
    const branchWidths=route(space,branch,r+.003,parts,head?.solid,!!head)
    ends.set(b,branch[rows])
    const step=(end-start)/(rows+1)
    for(let j=0;j<=rows;j++){
      const scale=factor*(branchWidths?Math.min(1,branchWidths[j]/r):1)
      const delta=branch[j].clone().addScaledVector(a.clone().lerp(b,j/rows),-scale)
      moveBlock(g,start+j*step,start+(j+1)*step,delta,scale)
      if(j)space.put(tube(branch[j-1],branch[j],branchWidths?Math.min(r,Math.max(branchWidths[j-1],branchWidths[j])):r,parts))
    }
  }
  parts.path=path
}
function leaf(space,g,part,curled=false){
  const {spine,path}=g.userData.parts
  const {base,start,end,lo,hi}=part,p=attach(base,spine,path)
  const delta=p.clone().sub(base)
  const set=space.near(lo[0]+delta.x-.01,lo[1]+delta.y-.01,lo[2]+delta.z-.01,
    hi[0]+delta.x+.01,hi[1]+delta.y+.01,hi[2]+delta.z+.01)
  let scale=1,normal=null
  if(lo[1]+delta.y<2.53)scale=Math.max(0,Math.min(1,(p.y-2.53)/(base.y-lo[1])))
  // Cap the leaf's reach at the first touching plane, including its vein.
  for(const b of set){
    if(b.owner===g.userData.parts)continue
    let allowed=0,dir,sign
    for(let k=0;k<axes.length;k++){
      const d=axes[k],pos=d.dot(p)
      const gap=Math.max(b.lo[k]-pos,pos-b.hi[k])-.006
      if(gap<=0)continue
      const reach=pos<b.lo[k]?hi[k]-d.dot(base):d.dot(base)-lo[k]
      const limit=reach<=gap?1:gap/reach
      if(limit>allowed){allowed=limit;dir=d;sign=pos<b.lo[k]?-1:1}
      if(allowed>=scale)break
    }
    if(allowed<scale){scale=allowed;normal=dir?.clone().multiplyScalar(sign)}
    if(!scale)break
  }
  const arr=g.attributes.position.array
  if(!curled&&normal&&part.axis&&scale<.985&&scale>.02){
    // Bend along a circular arc away from the contact. Preserve distance
    // along the midrib, then recheck the curled shape against every neighbour.
    const {axis,length}=part,src=g.userData.parts.source
    const side=normal.addScaledVector(axis,-normal.dot(axis))
    if(side.lengthSq()<.002)side.set(-axis.z,0,axis.x)
    side.normalize()
    const angle=Math.min(1.38,(1-scale)*2.65),radius=length/angle
    const v=new Vector3()
    for(let i=start;i<end;i+=3){
      v.fromArray(src,i).sub(base)
      const u=Math.max(0,v.dot(axis)),t=u/radius
      v.addScaledVector(axis,radius*Math.sin(t)-u).addScaledVector(side,radius*(1-Math.cos(t)))
      v.add(base).toArray(arr,i)
    }
    const bent={...part}
    measure(bent,arr)
    return leaf(space,g,bent,true)
  }
  const offset=p.clone().addScaledVector(base,-scale)
  moveBlock(g,start,end,offset,scale,curled?arr:undefined)
  if(scale>.001)space.put(solid(part,offset,scale))
}
// Assign separate stem positions within even the narrowest vase neck.
function slots(geometries){
  const options=[]
  for(let ring=0;ring<=4;ring++){
    const count=Math.max(1,ring*6)
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count
      options.push(new Vector3(Math.sin(a)*.108*ring,2.56,Math.cos(a)*.108*ring))
    }
  }
  const assigned=new Map()
  for(const g of geometries){
    const tip=g.userData.parts.spine.at(-1)
    let best=Infinity,index=0
    for(let i=0;i<options.length;i++){
      let d=(options[i].x-tip.x*.154)**2+(options[i].z-tip.z*.154)**2
      if(d<best){best=d;index=i}
    }
    assigned.set(g,options.splice(index,1)[0])
  }
  return assigned
}
// Compute area-weighted normals directly over the contiguous buffers and
// collect bounds in the same pass. Avoid temporary objects per triangle.
function finishSurface(g,preview){
  const indices=g.index.array,p=g.attributes.position.array,n=g.attributes.normal.array
  n.fill(0)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    n[a]+=x;n[a+1]+=y;n[a+2]+=z
    n[b]+=x;n[b+1]+=y;n[b+2]+=z
    n[c]+=x;n[c+1]+=y;n[c+2]+=z
  }
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2]
    const f=1/(Math.sqrt(x*x+y*y+z*z)||1)
    n[i]=x*f;n[i+1]=y*f;n[i+2]=z*f
    if(!preview){
      x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i])
      y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])
      z0=Math.min(z0,p[i+2]);z1=Math.max(z1,p[i+2])
    }
  }
  if(preview)return
  g.attributes.normal.needsUpdate=true
  g.boundingBox??=new Box3()
  g.boundingBox.min.set(x0,y0,z0)
  g.boundingBox.max.set(x1,y1,z1)
  g.boundingBox.getBoundingSphere(g.boundingSphere)
}
export function arrange(geometries,pressure=1,preview=false){
  const heads=[]
  let space=new Space()
  for(const g of geometries){
    const parts=g.userData.parts
    if(!parts.source){
      parts.source=g.attributes.position.array.slice()
      for(const h of [...parts.heads,...parts.leaves])measure(h,parts.source)
    }
    for(const h of parts.heads){
      h.rest??={lo:h.lo,hi:h.hi}
      Object.assign(h,h.rest,{flexed:false,loads:[]})
      h.offset.set(0,0,0)
      heads.push(h)
    }
  }
  if(pressure)flexHeads(heads,geometries,pressure)
  solve(heads)
  const assigned=slots(geometries)
  for(const g of geometries)for(const h of g.userData.parts.heads){
    moveBlock(g,h.start,h.end,h.offset,1,h.flexed?g.attributes.position.array:undefined)
    h.solid=solid(h,h.offset)
    space.put(h.solid)
  }
  // Use thinner stalks when there is insufficient room in a packed vase.
  // Reserve every collar before routing any stem out of the opening.
  const order=geometries.slice()
  for(const factor of [1,.75,.51,.39]){
    if(factor!==1){
      space=new Space()
      heads.forEach(h=>space.put(h.solid))
    }
    for(const g of geometries){
      const p=assigned.get(g)
      space.put(tube(p,p,g.userData.parts.radius*factor,g.userData.parts))
    }
    for(const g of order)stem(space,g,assigned.get(g),factor)
    if(order.every(g=>!g.userData.parts.hits))break
    order.sort((a,b)=>b.userData.parts.hits-a.userData.parts.hits)
  }
  for(const g of geometries){
    for(const part of g.userData.parts.leaves)leaf(space,g,part)
    g.attributes.position.needsUpdate=true
    finishSurface(g,preview)
  }
  if(pressure&&!separated(geometries,heads))return arrange(geometries,pressure===1?.5:0,preview)
  return heads
}

// Fail closed if there was no continuous route through a packed arrangement.
// Offsets include a clearance allowance, so small residuals are harmless.
export function separated(geometries,heads){
  if(geometries.some(g=>g.userData.parts.hits))return false
  const sorted=heads.slice().sort((a,b)=>a.solid.lo[0]-b.solid.lo[0])
  for(let i=0;i<sorted.length;i++){
    const a=sorted[i]
    if(a.solid.lo[1]<2.54)return false
    for(let j=i+1;j<sorted.length&&sorted[j].solid.lo[0]<a.solid.hi[0];j++){
      if(contact(a,sorted[j],false)>=margin-.0001)return false
    }
  }
  return true
}
