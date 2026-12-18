import {Matrix4,Matrix3} from 'three'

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
  const base=wasm.base(),mem=wasm.memory
  const disk=base+64
  let image,screenWidth,screenHeight,ratio,previousPad=0
  let floats,words,cache,backdrop,lightPose,lightAngle,shadowSize
  function hit(x,y){
    if(!cache)return
    const {w,h,pad,names}=cache
    const u=Math.floor(x*canvas.width/screenWidth)-pad,v=Math.floor(y*h/screenHeight)
    if(u<0||u>=w||v<0||v>=h)return
    return names[cache.lookup[v*w+u]]
  }
  function select(key){
    if(!cache||cache.selected===key)return
    const {w,pad,rgba,offsets,records,names}=cache
    const paint=(name,on)=>{
      const id=names.indexOf(name)
      if(id<1)return
      wasm.highlight(rgba,offsets,records,id,on,w,base)
      const i=base>>2
      if(words[i+2]>0&&words[i+2]<=w)
        context.putImageData(image,pad,0,words[i],words[i+1],words[i+2],words[i+3])
    }
    paint(cache.selected,false)
    paint(key,true)
    cache.selected=key
  }
  function frame(w,h,dpr){
    screenWidth=w;screenHeight=h;ratio=dpr
  }
  function render(group,preview,shift,dragging=false){
    // Keep the last light-space depth in bouquet coordinates. Reproject it
    // for small view changes. Large turns and solved poses refresh the depth.
    const angle=group.rotation.y,rot=new Matrix4().makeRotationY(angle)
    const relight=!preview||!lightPose||Math.abs(angle-lightAngle)>.19||group.userData.relight
    if(relight){
      shadowSize=preview?320:1024
      lightAngle=angle
      lightPose=screen(lightcam,shadowSize,shadowSize).multiply(rot)
      group.userData.relight=false
    }
    const lightSize=shadowSize
    cache=null
    // Avoid supersampling beyond the display resolution during a gesture.
    // The full-resolution frame and photo always use the requested ratio.
    const scale=preview?Math.min(ratio,1.15,Math.max(1,window.devicePixelRatio||1)):ratio
    const width=Math.round(screenWidth*scale),height=Math.round(screenHeight*scale)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;previousPad=width}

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
    const center=Math.abs(camera.left+camera.right)*.5
    const radius=(dragging?Math.max(7,extent):extent)+center
    const pad=Math.max(0,Math.floor(width/2-height*radius/units))
    const w=width-2*pad,h=height
    const light=base+256,depth=light+1024*1024*4,rgba=depth+4*w*h
    const offsets=rgba+4*w*h
    const ids=offsets+1024,records=ids+((w*h+3)&~3)
    const batch=preview?offsets:records
    const names=[null]
    let selected=null
    let size=0,storage=0
    for(const m of group.children){
      const g=m.geometry
      if(dragging)storage+=8+g.index.count*4+g.attributes.position.count*28
      size=Math.max(size,g.index.count*4+g.attributes.position.count*64)
    }
    // The full-resolution index is built after drawing and reuses the vertex workspace.
    const fixed=batch+size,live=fixed+8*w*h
    const limit=dragging?live+storage:batch+Math.max(size,preview?0:w*h*8)
    const pages=Math.ceil((limit-mem.buffer.byteLength)/65536)
    if(pages>0)mem.grow(pages)
    if(!image||image.width!==w||image.height!==h||image.data.buffer!==mem.buffer){
      floats=new Float32Array(mem.buffer)
      words=new Uint32Array(mem.buffer)
      image=new ImageData(new Uint8ClampedArray(mem.buffer,rgba,4*w*h),w,h)
    }
    const view=screen(camera,width,h)
    view.elements[12]-=pad
    const viewModel=view.multiply(rot)
    // The fixed layer holds colour and depth, including surfaces that can
    // become visible when a dragged flower moves away. The next collision
    // result replaces both the fixed layer and the elastic triangle batches.
    function drawDrag(){
      words.copyWithin(depth>>2,fixed>>2,live>>2)
      const delta=shift.clone().applyMatrix3(new Matrix3().setFromMatrix4(viewModel))
      wasm.elastic(live,backdrop.end,batch,delta.x,delta.y,delta.z,depth,rgba,w,h)
    }
    if(dragging&&!relight&&backdrop&&backdrop.live===live&&backdrop.angle===angle){
      drawDrag()
      context.putImageData(image,pad,0)
      return
    }
    backdrop=null
    let end=live
    for(let i=1;i<=12;i++){
      const a=i*2.39996,r=lightSize*(preview?.00183:.00132)*Math.sqrt(i)
      floats[(disk>>2)+2*i-2]=.5+Math.cos(a)*r
      floats[(disk>>2)+2*i-1]=.5+Math.sin(a)*r
    }
    words.fill(0,depth>>2,batch>>2)
    if(relight){
      words.fill(0,light>>2,(light>>2)+lightSize*lightSize)
      floats.set(lightPose.elements,base>>2)
      for(const {geometry:g} of group.children){
        const n=g.attributes.position.count,out=batch+n*12,idx=out+n*24
        floats.set(g.attributes.position.array,batch>>2)
        words.set(g.index.array,idx>>2)
        wasm.project(batch,0,0,out,n,base,1,0,0,0,1,0)
        wasm.scan(out,idx,g.index.count,light,0,lightSize,lightSize,0,0)
      }
    }
    for(const mesh of group.children){
      const g=mesh.geometry,attrs=g.attributes,n=attrs.position.count
      const pos=batch,norm=pos+n*12,col=norm+n*12,out=col+n*12,dim=out+n*24,idx=dim+n*4
      floats.set(attrs.position.array,pos>>2)
      floats.set(attrs.normal.array,norm>>2)
      floats.set(attrs.color.array,col>>2)
      words.set(g.index.array,idx>>2)
      if(preview){
        if(mesh.userData.pose!==lightPose){
          floats.set(lightPose.elements,base>>2)
          wasm.bake(pos,dim,n,light,lightSize,base,disk)
          mesh.userData.occlusion??=new Float32Array(n)
          mesh.userData.occlusion.set(floats.subarray(dim>>2,idx>>2))
          mesh.userData.pose=lightPose
        }else floats.set(mesh.userData.occlusion,dim>>2)
      }
      const u=mesh.material.uniforms
      names.push(mesh.name)
      if(u.glow.value)selected=mesh.name
      floats.set(viewModel.elements,base>>2)
      wasm.project(pos,norm,col,out,n,base,Math.cos(angle),Math.sin(angle),u.shine.value,
          preview?u.glow.value:0,0,preview?dim:0)
      if(dragging){
        // The projection has consumed the positions. Reuse that space.
        floats.set(attrs.influence.array,pos>>2)
        end=wasm.split(pos,out,n,idx,g.index.count,end,depth,rgba,w,h)
      }
      else wasm.scan(out,idx,g.index.count,depth,rgba,w,h,preview?0:ids,names.length-1)
    }
    if(dragging){
      words.copyWithin(fixed>>2,depth>>2,offsets>>2)
      backdrop={live,end,angle}
      drawDrag()
    }
    if(!preview){
      floats.set(lightPose.clone().multiply(viewModel.invert()).elements,base>>2)
      wasm.shade(depth,rgba,w,h,light,lightSize,base,disk)
      wasm.indexPixels(ids,rgba,offsets,records,w*h)
      cache={names,rgba,w,h,pad,ids,offsets,records,selected:null,lookup:new Uint8Array(mem.buffer,ids,w*h)}
      if(selected!=null)select(selected)
    }
    if(pad>previousPad){
      context.clearRect(previousPad,0,pad-previousPad,height)
      context.clearRect(width-pad,0,pad-previousPad,height)
    }
    previousPad=pad
    context.putImageData(image,pad,0)
  }
  return {render,frame,select,hit}
}
