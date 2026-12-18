import {Matrix4} from 'three'

// Prefer hardware graphics. Software WebGL drivers are much slower on small,
// overlapping triangles. Fall back gracefully if a browser disallows Wasm.
export function softwarePath(){
  try{
    const gl=document.createElement('canvas').getContext('webgl2')
    const dbg=gl?.getExtension('WEBGL_debug_renderer_info')
    const use=!gl||/SwiftShader|llvmpipe|Software|Basic Render/i.test(dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    if(!use)return null
    const binary=Uint8Array.from(atob(RASTER_WASM),c=>c.charCodeAt(0))
    return new WebAssembly.Instance(new WebAssembly.Module(binary),{env:{abort(){throw Error('Rasterizer aborted')}}}).exports
  }catch{return null}
}

function screen(view,w,h){
  return new Matrix4().set(w/2,0,0,(w-1)/2, 0,-h/2,0,(h-1)/2, 0,0,-.5,.5, 0,0,0,1)
    .multiply(view.projectionMatrix).multiply(view.matrixWorldInverse)
}
export function rasterizer(canvas,wasm,camera,lightcam){
  const context=canvas.getContext('2d',{alpha:true})
  const base=wasm.base(),mem=wasm.memory,lightSize=1024
  const disk=base+64
  let image,screenWidth,screenHeight,ratio
  let floats,words
  function frame(w,h,dpr){
    screenWidth=w;screenHeight=h;ratio=dpr
  }
  function render(group,preview,anchor,shift){
    const scale=preview?Math.min(ratio,1.15):Math.max(ratio,Math.min(2,Math.sqrt(2350000/(screenWidth*screenHeight))))
    const width=Math.round(screenWidth*scale),height=Math.round(screenHeight*scale)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    else context.clearRect(0,0,width,height)
    // Clip empty margins for landscape windows. The frame is centred on the
    // vase and the bouquet has already been fit vertically.
    const units=camera.top-camera.bottom
    let extent=4.5
    for(const mesh of group.children){
      const bounds=mesh.userData.bounds||mesh.geometry.boundingBox
      if(bounds){
        const {min,max}=bounds
        extent=Math.max(extent,Math.hypot(Math.max(-min.x,max.x),Math.max(-min.z,max.z))+.55)
      }
    }
    const pad=Math.max(0,Math.floor(width/2-height*(preview?Math.max(7,extent):extent)/units))
    const w=width-2*pad,h=height
    const depth=base+256,rgba=depth+4*w*h,light=rgba+4*w*h
    const batch=light+lightSize*lightSize*4
    let size=0
    for(const m of group.children){
      const g=m.geometry
      size=Math.max(size,g.index.count*4+g.attributes.position.count*60)
    }
    const pages=Math.ceil((batch+size-mem.buffer.byteLength)/65536)
    if(pages>0)mem.grow(pages)
    if(!image||image.width!==w||image.height!==h||image.data.buffer!==mem.buffer){
      floats=new Float32Array(mem.buffer)
      words=new Uint32Array(mem.buffer)
      image=new ImageData(new Uint8ClampedArray(mem.buffer,rgba,4*w*h),w,h)
      for(let i=1;i<=12;i++){
        const a=i*2.39996,r=lightSize*.00132*Math.sqrt(i)
        floats[(disk>>2)+2*i-2]=.5+Math.cos(a)*r
        floats[(disk>>2)+2*i-1]=.5+Math.sin(a)*r
      }
    }
    words.fill(0,depth>>2,(preview?light:batch)>>2)
    const angle=group.rotation.y,rot=new Matrix4().makeRotationY(angle)
    const view=screen(camera,width,h)
    view.elements[12]-=pad
    const shadow=screen(lightcam,lightSize,lightSize)
    const viewModel=view.clone().multiply(rot),lightModel=shadow.clone().multiply(rot)
    for(const mesh of group.children){
      const g=mesh.geometry,attrs=g.attributes,n=attrs.position.count
      const pos=batch,norm=pos+n*12,col=norm+n*12,out=col+n*12,idx=out+n*24
      floats.set(attrs.position.array,pos>>2)
      floats.set(attrs.normal.array,norm>>2)
      floats.set(attrs.color.array,col>>2)
      words.set(g.index.array,idx>>2)
      if(!preview){
        floats.set(lightModel.elements,base>>2)
        wasm.project(pos,norm,col,out,n,base,1,0,0,0,0,0,0,0,0,0,1)
        wasm.draw(out,idx,g.index.count,light,0,lightSize,lightSize)
      }
      const u=mesh.material.uniforms
      floats.set(viewModel.elements,base>>2)
      wasm.project(pos,norm,col,out,n,base,Math.cos(angle),Math.sin(angle),u.shine.value,
          (u.focus||u.glow).value,anchor.x,anchor.y,anchor.z,shift.x,shift.y,shift.z,0)
      wasm.draw(out,idx,g.index.count,depth,rgba,w,h)
    }
    if(!preview){
      floats.set(shadow.multiply(view.invert()).elements,base>>2)
      wasm.shade(depth,rgba,w,h,light,lightSize,base,disk)
    }
    context.putImageData(image,pad,0)
  }
  return {render,frame}
}
