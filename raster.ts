// Orthographic CPU rasterizer for software-only browsers. All pointers refer
// to one reusable arena, managed by raster.js. No allocation inside a frame.
export function base():usize {return __heap_base}
@inline function sat(x:f32):f32 {return max<f32>(0,min<f32>(1,x))}
@inline function channel(x:f32):u32 {return u32(255.0*sat(x-max<f32>(0,x-.9)*.44))}
@inline function byte(c:f32):f32 {return f32(channel(c))}

// Project a batch into a reusable screen-space vertex buffer. Adjacent faces
// share work, and depth testing precedes all per-pixel colour interpolation.
export function project(pos:usize,normal:usize,color:usize,out:usize,count:i32,m:usize,
  ca:f32,sa:f32,shine:f32,focus:f32,ax:f32,ay:f32,az:f32,dx:f32,dy:f32,dz:f32,shadow:bool):void {
  const x0=load<f32>(m),x1=load<f32>(m+16),x2=load<f32>(m+32),x3=load<f32>(m+48)
  const y0=load<f32>(m+4),y1=load<f32>(m+20),y2=load<f32>(m+36),y3=load<f32>(m+52)
  const z0=load<f32>(m+8),z1=load<f32>(m+24),z2=load<f32>(m+40),z3=load<f32>(m+56)
  const moving=dx!=0||dy!=0||dz!=0
  for(let i=0;i<count;i++,out+=24,pos+=12,normal+=12,color+=12){
    let x=load<f32>(pos),y=load<f32>(pos+4),z=load<f32>(pos+8)
    if(moving&&y>2.51){
      const vx=x-ax,vy=y-ay,vz=z-az
      const t=sat((y-2.51)/max<f32>(.69,ay-2.91))
      const q:f32=1+.285*(vx*vx+vy*vy+vz*vz)
      const w=t*t*(3-2*t)/(q*q)
      x+=dx*w;y+=dy*w;z+=dz*w
    }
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
    store<f32>(out+12,byte(load<f32>(color)*(.99*diff+.04*sky)+gloss+.19*rim+.074*(1-sky)+.09*focus))
    store<f32>(out+16,byte(load<f32>(color+4)*(.949*diff+.035*sky)+.91*gloss+.132*rim+.042*(1-sky)+.072*focus))
    store<f32>(out+20,byte(load<f32>(color+8)*(.968*diff+.01*sky)+.73*gloss+.102*rim+.032*(1-sky)+.054*focus))
  }
}
@inline function mix3(a:usize,b:usize,c:usize,u:f32,v:f32,w:f32):u32 {
  return u32(u*load<f32>(a)+v*load<f32>(b)+w*load<f32>(c))
}
export function draw(verts:usize,idx:usize,count:i32,depth:usize,rgba:usize,width:i32,height:i32):void {
  for(let i=0;i<count;i+=3,idx+=12){
    const a=verts+24*load<u32>(idx),b=verts+24*load<u32>(idx+4),c=verts+24*load<u32>(idx+8)
    const ax=load<f32>(a),ay=load<f32>(a+4),bx=load<f32>(b),by=load<f32>(b+4),cx=load<f32>(c),cy=load<f32>(c+4)
    const minX=max(0,i32(ceil(min(ax,min(bx,cx))))),maxX=min(width-1,i32(max(ax,max(bx,cx))))
    const minY=max(0,i32(ceil(min(ay,min(by,cy))))),maxY=min(height-1,i32(max(ay,max(by,cy))))
    if(maxX<minX||maxY<minY)continue
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if(abs(det)<.00001)continue
    const ux=(by-cy)/det,uy=(cx-bx)/det,vx=(cy-ay)/det,vy=(ax-cx)/det
    const az=load<f32>(a+8),bz=load<f32>(b+8),cz=load<f32>(c+8)
    for(let y=minY;y<=maxY;y++){
      let u=ux*(f32(minX)-cx)+uy*(f32(y)-cy),v=vx*(f32(minX)-cx)+vy*(f32(y)-cy)
      let off:usize=(y*width+minX)*4
      for(let x=minX;x<=maxX;x++,u+=ux,v+=vx,off+=4){
        const w:f32=1-u-v
        if(u<-.00001||v<-.00001||w<-.00001)continue
        const z=az*u+bz*v+cz*w
        if(z<=load<f32>(depth+off))continue
        store<f32>(depth+off,z)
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
    store<u32>(rgba+off,0xff000000|u32(f32(col&255)*(1.0-amount*.0175))|
      (u32(f32((col>>8)&255)*(1.0-amount*.0245))<<8)|(u32(f32((col>>16)&255)*(1.0-amount*.0195))<<16))
  }
}
