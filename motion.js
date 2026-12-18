import {BufferGeometry,Float32BufferAttribute} from 'three'

// Pick a subset of the original parametric grid. Positions, colours and normals
// are sampled from the already deformed model, including its boundary loops.
export function sampleGrid(patches,fast){
  const indices=[],ids=[]
  for(const [first,w,h,loop] of patches){
    let cols,rows
    if(w>=100){
      cols=Math.min(w,fast?78:144)
      rows=Math.min(h,fast?18:48)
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

// Localised motion in bouquet coordinates. Neighbours in contact travel
// together and stems remain anchored to the rim of the vase.
export const motionVertex=`
  attribute vec3 color;
  uniform vec3 shift,anchor,light;
  uniform float focus,shine;
  varying vec3 frontColor,backColor;
  vec3 lit(vec3 n,vec3 c){
    float sun=dot(n,light);
    float sky=.5+.5*n.y;
    float spec=pow(max(0.,dot(n,normalize(vec3(0.,.208,.978)+light))),shine>.5?54.:13.);
    vec3 outColor=c*(vec3(.99,.949,.968)*(.76+.15*sky+.21*sun+.045*abs(sun))+vec3(.04,.035,.01)*sky);
    outColor+=vec3(1.,.91,.73)*(.055+shine*.34)*spec;
    outColor+=vec3(.074,.042,.032)*(1.-sky);
    return outColor-max(outColor-.9,vec3(0.))*.44+focus*vec3(.09,.072,.054);
  }
  void main(){
    vec3 diff=position-anchor;
    float q=1.+.285*dot(diff,diff);
    float falloff=smoothstep(2.51,max(3.2,anchor.y-.4),position.y)/(q*q);
    vec3 p=position+shift*falloff;
    vec3 n=mat3(modelMatrix)*normal;
    float ao=mix(.96,1.,shine);
    frontColor=lit(n,color*ao);
    backColor=lit(-n,color*ao);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
export const motionFragment=`
  varying vec3 frontColor,backColor;
  void main(){gl_FragColor=vec4(gl_FrontFacing?frontColor:backColor,1.);}
`
