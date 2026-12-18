import {BufferGeometry,Float32BufferAttribute} from 'three'

// Pick a subset of the original parametric grid. Positions, colours and normals
// are sampled from the already deformed model, including its boundary loops.
export function sampleGrid(patches,fast){
  const indices=[],ids=[]
  for(const [first,w,h,loop] of patches){
    let cols,rows
    // Preserve the actual contour of picks, butterfly wings and bow loops.
    // These are not tubes, even where the parameterization wraps around.
    if(w===72||w===24&&h===36||w===60||(w===24&&!loop)||w===18||w===112){
      cols=w;rows=h
    }else if(w>=100){
      cols=Math.min(w,fast?104:156)
      rows=Math.min(h,fast?36:60)
    }else if(loop){
      if(h===1&&w===4)continue // leaf veins
      if(h===3&&w===5&&fast){
        // Keep the pollen tips and their individual colors. Three facets
        // suffice for a grain that's only a couple of screen pixels wide.
        const i=ids.length
        ids.push(first+12,first+14,first+16,first+18)
        indices.push(i,i+1,i+3,i+1,i+2,i+3,i+2,i,i+3)
        continue
      }
      cols=Math.min(w,fast?4:6)
      rows=h===1?1:h===24?(fast?10:17):h===12?(fast?5:8):Math.min(h,fast?2:4)
    }else{
      cols=Math.min(w,fast?(w<=4?2:w<=12?3:6):Math.ceil(w*.62))
      rows=Math.min(h,fast?(h>25?12:h>=12?5:h<7?2:3):Math.ceil(h*.62))
    }
    if(w===16&&h===8&&loop){cols=12;rows=6}
    // Include the centerline and sample both sides of the curl near the tip.
    if(fast&&!loop&&w===12){cols=4;rows=4}
    if(fast&&!loop&&w===8){cols=4}
    for(let y=0;y<=rows;y++){
      const row=first+(w===12&&h===9&&rows===4?[0,3,6,8,9][y]:Math.round(y*h/rows))*(w+1)
      for(let x=0;x<=cols;x++){
        const i=ids.length
        ids.push(row+Math.round(x*w/cols))
        if(x&&y)indices.push(i-cols-2,i-cols-1,i,i-cols-2,i,i-1)
      }
    }
  }
  return {ids:new Uint32Array(ids),indices}
}
export function copySample(ids,input,out){
  for(let i=0,j=0;i<ids.length;i++){
    const k=3*ids[i]
    out[j++]=input[k];out[j++]=input[k+1];out[j++]=input[k+2]
  }
}
export function motionGeometry(src,fast,detailed=false){
  const g=new BufferGeometry()
  let ids
  if(detailed){
    ids=new Uint32Array(src.attributes.position.count)
    for(let i=0;i<ids.length;i++)ids[i]=i
    g.setIndex(src.index.clone())
  }else{
    const sampled=sampleGrid(src.userData.patches,fast)
    ids=sampled.ids
    g.setIndex(sampled.indices)
  }
  for(const name of ['position','normal','color']){
    const attr=new Float32BufferAttribute(ids.length*3,3)
    copySample(ids,src.attributes[name].array,attr.array)
    g.setAttribute(name,attr)
  }
  g.setAttribute('influence',new Float32BufferAttribute(ids.length,1))
  g.userData.ids=ids
  g.userData.detailed=detailed
  // Map the solver's contiguous vertex ranges to the sampled mesh once.
  const parts=src.userData.parts
  const ranges=[]
  if(parts){
    let i=0
    const blocks=[...parts.heads,...parts.leaves].sort((a,b)=>a.start-b.start)
    for(const block of blocks){
      while(i<ids.length&&3*ids[i]<block.start)i++
      const start=i
      while(i<ids.length&&3*ids[i]<block.end)i++
      if(i>start)ranges.push([start,i,parts.heads.includes(block)&&parts.heads.length===1])
    }
  }
  g.userData.ranges=ranges
  return g
}

// A predicted drag bends the stalks, but never stretches a bloom or leaf.
// The collision solver supplies the actual surface flex on the next pose.
export function setInfluence(g,anchor,selected){
  const pos=g.attributes.position.array,attr=g.attributes.influence,out=attr.array
  const inv=1/Math.max(.69,anchor.y-2.91)
  for(let i=0,j=0;i<out.length;i++,j+=3){
    const x=pos[j]-anchor.x,y=pos[j+1]-anchor.y,z=pos[j+2]-anchor.z
    const t=Math.max(0,Math.min(1,(pos[j+1]-2.51)*inv))
    const q=1+.285*(x*x+y*y+z*z)
    const w=t*t*(3-2*t)/(q*q)
    out[i]=w*Math.max(0,Math.min(1,(w-.19)*7))
  }
  for(const [start,end,main] of g.userData.ranges){
    out.fill(main&&selected?1:out[start],start,end)
  }
  attr.needsUpdate=true
}
