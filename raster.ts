// Orthographic CPU rasterizer for software-only browsers. All pointers refer
// to one reusable arena, managed by raster.js. No allocation inside a frame.
export function base():usize {return __heap_base}
@inline function sat(x:f32):f32 {return max<f32>(0,min<f32>(1,x))}
@inline function channel(x:f32):u32 {return u32(255.0*sat(x-max<f32>(0,x-.9)*.44))}
@inline function byte(c:f32):f32 {return f32(channel(c))}

// Project a batch into a reusable screen-space vertex buffer. Adjacent faces
// share work, and depth testing precedes all per-pixel colour interpolation.
export function project(pos:usize,normal:usize,color:usize,out:usize,count:i32,m:usize,
  ca:f32,sa:f32,shine:f32,focus:f32,shadow:bool,occlusion:usize):void {
  const x0=load<f32>(m),x1=load<f32>(m+16),x2=load<f32>(m+32),x3=load<f32>(m+48)
  const y0=load<f32>(m+4),y1=load<f32>(m+20),y2=load<f32>(m+36),y3=load<f32>(m+52)
  const z0=load<f32>(m+8),z1=load<f32>(m+24),z2=load<f32>(m+40),z3=load<f32>(m+56)
  for(let i=0;i<count;i++,out+=24,pos+=12,normal+=12,color+=12){
    let x=load<f32>(pos),y=load<f32>(pos+4),z=load<f32>(pos+8)
    store<f32>(out,x0*x+x1*y+x2*z+x3)
    store<f32>(out+4,y0*x+y1*y+y2*z+y3)
    store<f32>(out+8,z0*x+z1*y+z2*z+z3)
    if(shadow)continue
    const a=load<f32>(normal),b=load<f32>(normal+4),c=load<f32>(normal+8)
    const nx=ca*a+sa*c,nz=ca*c-sa*a
    const eye:f32=.208*b+.978*nz
    const side:f32=eye<0?-1:1
    const sun:f32=side*(-.577*nx+.698*b+.425*nz)
    const sky:f32=.5+.5*side*b
    const diff:f32=.769+.151*sky+.21*sun+.045*abs(sun)
    let spec=sat((sun+abs(eye))*.566)
    spec*=spec;spec*=spec;spec*=spec
    if(shine>.5){spec*=spec;spec*=spec}
    const gloss:f32=spec*spec*(.055+.34*shine)
    const edge=sat(1-abs(eye))
    const rim:f32=edge*edge*edge*(sky+.6)
    const dim:f32=occlusion?load<f32>(occlusion+4*i):0
    store<f32>(out+12,(1-.0175*dim)*byte(load<f32>(color)*(.99*diff+.04*sky)+gloss+.19*rim+.074*(1-sky)+.09*focus))
    store<f32>(out+16,(1-.0245*dim)*byte(load<f32>(color+4)*(.949*diff+.035*sky)+.91*gloss+.132*rim+.042*(1-sky)+.072*focus))
    store<f32>(out+20,(1-.0195*dim)*byte(load<f32>(color+8)*(.968*diff+.01*sky)+.73*gloss+.102*rim+.032*(1-sky)+.054*focus))
  }
}
@inline function mix3(a:usize,b:usize,c:usize,u:f32,v:f32,w:f32):u32 {
  return u32(i32(u*load<f32>(a)+v*load<f32>(b)+w*load<f32>(c)))
}
// Flower meshes are dominated by thin, diagonal triangles. Walk the two
// edges rather than testing samples inside the entire bounding rectangle.
export function scan(verts:usize,idx:usize,count:i32,depth:usize,rgba:usize,width:i32,height:i32,ids:usize,id:u32):void {
  for(let i=0;i<count;i+=3,idx+=12){
    let a=verts+24*load<u32>(idx),b=verts+24*load<u32>(idx+4),c=verts+24*load<u32>(idx+8)
    if(load<f32>(a+4)>load<f32>(b+4)){let tmp=a;a=b;b=tmp}
    if(load<f32>(b+4)>load<f32>(c+4)){let tmp=c;c=b;b=tmp}
    if(load<f32>(a+4)>load<f32>(b+4)){let tmp=a;a=b;b=tmp}
    const ax=load<f32>(a),ay=load<f32>(a+4),bx=load<f32>(b),by=load<f32>(b+4),cx=load<f32>(c),cy=load<f32>(c+4)
    const top=max(0,i32(ceil(ay))),bottom=min(height,i32(ceil(cy)))
    if(top>=bottom)continue
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if(abs(det)<.00001)continue
    const inv:f32=1/det
    const ux=(by-cy)*inv,uy=(cx-bx)*inv,vx=(cy-ay)*inv,vy=(ax-cx)*inv
    const az=load<f32>(a+8),bz=load<f32>(b+8),cz=load<f32>(c+8)
    const middle=i32(ceil(by))
    const ac=(cx-ax)/(cy-ay),ab=(bx-ax)/(by-ay),bc=(cx-bx)/(cy-by)
    for(let y=top;y<bottom;y++){
      const row=f32(y)
      const l=ax+ac*(row-ay)
      const r=y<middle?ax+ab*(row-ay):bx+bc*(row-by)
      const left=max(0,i32(ceil(l<r?l:r))),end=min(width,i32(ceil(l<r?r:l)))
      if(left>=end)continue
      let u=ux*(f32(left)-cx)+uy*(row-cy),v=vx*(f32(left)-cx)+vy*(row-cy)
      let off:usize=(y*width+left)*4
      for(let x=left;x<end;x++,u+=ux,v+=vx,off+=4){
        const w:f32=1-u-v
        const z=az*u+bz*v+cz*w
        if(z<=load<f32>(depth+off))continue
        store<f32>(depth+off,z)
        if(ids)store<u8>(ids+(off>>2),u8(id))
        if(rgba)store<u32>(rgba+off,0xff000000|mix3(a+12,b+12,c+12,u,v,w)|
          (mix3(a+16,b+16,c+16,u,v,w)<<8)|(mix3(a+20,b+20,c+20,u,v,w)<<16))
      }
    }
  }
}

// Reconstruct the light-space point once per visible pixel, independent of
// the number of hidden petals. The 12-tap disk is in light texel coordinates.
export function shade(depth:usize,rgba:usize,width:i32,height:i32,light:usize,size:i32,m:usize,disk:usize):void {
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const off:usize=4*(y*width+x)
    const z=load<f32>(depth+off)
    if(z==0)continue
    const u=f32(x)*load<f32>(m)+f32(y)*load<f32>(m+16)+z*load<f32>(m+32)+load<f32>(m+48)
    const v=f32(x)*load<f32>(m+4)+f32(y)*load<f32>(m+20)+z*load<f32>(m+36)+load<f32>(m+52)
    const t=f32(x)*load<f32>(m+8)+f32(y)*load<f32>(m+24)+z*load<f32>(m+40)+load<f32>(m+56)
    if(u<9||v<9||u>=f32(size)-9||v>=f32(size)-9)continue
    let amount:f32=0
    for(let i=0;i<12;i++){
      const q=i32(u+load<f32>(disk+8*i)),r=i32(v+load<f32>(disk+8*i+4))
      amount+=sat((load<f32>(light+4*(r*size+q))-t-.0007)*450)
    }
    const col=load<u32>(rgba+off)
    store<u32>(rgba+off,0xff000000|u32(i32(f32(col&255)*(1.0-amount*.0175)))|
      (u32(i32(f32((col>>8)&255)*(1.0-amount*.0245)))<<8)|(u32(i32(f32((col>>16)&255)*(1.0-amount*.0195)))<<16))
  }
}

// Cache compact, visible pixel lists for picking and exact selection restore.
// Lists contain (pixel index, original shaded colour), grouped by object.
export function indexPixels(ids:usize,rgba:usize,offsets:usize,records:usize,count:i32):void {
  memory.fill(offsets,0,4*256)
  for(let i=0;i<count;i++){
    const id=load<u8>(ids+i)
    if(id){
      const offset=offsets+4*u32(id)
      store<u32>(offset,load<u32>(offset)+1)
    }
  }
  let sum:u32=0
  for(let k=1;k<256;k++){
    const offset=offsets+4*k
    sum+=load<u32>(offset)
    store<u32>(offset,sum)
  }
  for(let i=0;i<count;i++){
    const id=load<u8>(ids+i)
    if(!id)continue
    const offset=offsets+4*u32(id),dest=load<u32>(offset)-1
    store<u32>(offset,dest)
    store<i32>(records+dest*8,i)
    store<u32>(records+dest*8+4,load<u32>(rgba+i*4))
  }
}
export function highlight(rgba:usize,offsets:usize,records:usize,id:u32,on:bool,width:i32,rect:usize):void{
  const start=load<u32>(offsets+4*id),end=load<u32>(offsets+4*id+4)
  let x0=width,y0=i32.MAX_VALUE,x1:i32=-1,y1:i32=-1
  for(let k=start;k<end;k++){
    const i=load<i32>(records+8*k),c=load<u32>(records+8*k+4)
    const x=i%width,y=i/width
    x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)
    let out=c
    if(on)out=0xff000000|min<u32>(255,(c&255)+21)|
      (min<u32>(255,((c>>8)&255)+17)<<8)|(min<u32>(255,((c>>16)&255)+13)<<16)
    store<u32>(rgba+4*i,out)
  }
  store<i32>(rect,x0);store<i32>(rect+4,y0)
  store<i32>(rect+8,x1-x0+1);store<i32>(rect+12,y1-y0+1)
}

// Sample the light at mesh vertices after a pose change. Carry this occlusion
// with the mesh until the next solve, even during elastic displacement.
export function bake(pos:usize,out:usize,count:i32,light:usize,size:i32,m:usize,disk:usize):void {
  for(let k=0;k<count;k++,pos+=12,out+=4){
    const x=load<f32>(pos),y=load<f32>(pos+4),z=load<f32>(pos+8)
    const u=x*load<f32>(m)+y*load<f32>(m+16)+z*load<f32>(m+32)+load<f32>(m+48)
    const v=x*load<f32>(m+4)+y*load<f32>(m+20)+z*load<f32>(m+36)+load<f32>(m+52)
    const t=x*load<f32>(m+8)+y*load<f32>(m+24)+z*load<f32>(m+40)+load<f32>(m+56)
    let amount:f32=0
    if(u>=9&&v>=9&&u<f32(size)-9&&v<f32(size)-9){
      for(let i=0;i<6;i++){
        const q=i32(u+load<f32>(disk+8*i)),r=i32(v+load<f32>(disk+8*i+4))
        amount+=sat((load<f32>(light+4*(r*size+q))-t-.0007)*450)
      }
    }
    store<f32>(out,amount*2)
  }
}

// A surface outside the elastic field cannot move between solver updates.
// Split its triangles out once, keeping a depth-tested backdrop and compact
// batches of projected vertices with their individual elastic weights.
export function split(pos:usize,verts:usize,n:i32,idx:usize,count:i32,
  ax:f32,ay:f32,az:f32,dest:usize,depth:usize,rgba:usize,width:i32,height:i32):usize {
  const weights=dest+8,indices=weights+4*n
  const inv:f32=1/max<f32>(.69,ay-2.91)
  for(let i=0;i<n;i++,pos+=12){
    const y=load<f32>(pos+4)
    const vx=load<f32>(pos)-ax,vy=y-ay,vz=load<f32>(pos+8)-az
    const t=sat((y-2.51)*inv)
    const q:f32=1+.285*(vx*vx+vy*vy+vz*vz)
    const w=t*t*(3-2*t)/(q*q)
    store<f32>(weights+4*i,w*sat((w-.19)*7))
  }
  let still=0,live=0
  for(let i=0;i<count;i+=3){
    const tri=idx+4*i
    const a=load<u32>(tri),b=load<u32>(tri+4),c=load<u32>(tri+8)
    if(load<f32>(weights+4*a)+load<f32>(weights+4*b)+load<f32>(weights+4*c)>0){
      memory.copy(indices+live*4,tri,12)
      live+=3
    }else{
      memory.copy(idx+still*4,tri,12)
      still+=3
    }
  }
  if(still)scan(verts,idx,still,depth,rgba,width,height,0,0)
  if(!live)return dest
  store<i32>(dest,n)
  store<i32>(dest+4,live)
  memory.copy(indices+live*4,verts,n*24)
  return indices+live*4+n*24
}
export function elastic(src:usize,end:usize,scratch:usize,dx:f32,dy:f32,dz:f32,
  depth:usize,rgba:usize,width:i32,height:i32):void {
  while(src<end){
    const n=load<i32>(src),count=load<i32>(src+4)
    const weights=src+8,idx=weights+4*n,verts=idx+4*count
    memory.copy(scratch,verts,n*24)
    for(let i=0;i<n;i++){
      const weight=load<f32>(weights+4*i)
      if(weight==0)continue
      const v=scratch+24*i
      store<f32>(v,load<f32>(v)+dx*weight)
      store<f32>(v+4,load<f32>(v+4)+dy*weight)
      store<f32>(v+8,load<f32>(v+8)+dz*weight)
    }
    scan(scratch,idx,count,depth,rgba,width,height,0,0)
    src=verts+n*24
  }
}
