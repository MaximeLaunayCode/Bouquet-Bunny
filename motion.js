import {BufferGeometry,Float32BufferAttribute} from 'three'

// Pick a subset of the original parametric grid. Positions, colours and normals
// are sampled from the already deformed model, including its boundary loops.
export function sampleGrid(patches,fast){
  const indices=[],ids=[]
  for(const [first,w,h,loop] of patches){
    let cols,rows
    if(w>=100){
      cols=Math.min(w,fast?104:156)
      rows=Math.min(h,fast?24:60)
    }else if(loop){
      if(h===1&&w===4)continue // leaf veins
      if(h===3&&w===5&&fast)continue // individual pollen grains
      cols=Math.min(w,fast?4:6)
      rows=h===1?1:h===24?(fast?10:17):h===12?(fast?5:8):Math.min(h,fast?2:4)
    }else{
      cols=Math.min(w,fast?(w<=4?2:w<=12?3:6):Math.ceil(w*.62))
      rows=Math.min(h,fast?(h>25?12:h>=12?5:h<7?2:3):Math.ceil(h*.62))
    }
    if(w===16&&h===8&&loop){cols=12;rows=5}
    for(let y=0;y<=rows;y++){
      const row=first+Math.round(y*h/rows)*(w+1)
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
export function motionGeometry(src,fast){
  const g=new BufferGeometry()
  const {ids,indices}=sampleGrid(src.userData.patches,fast)
  g.setIndex(indices)
  for(const name of ['position','normal','color']){
    const attr=new Float32BufferAttribute(ids.length*3,3)
    copySample(ids,src.attributes[name].array,attr.array)
    g.setAttribute(name,attr)
  }
  g.userData.ids=ids
  return g
}
