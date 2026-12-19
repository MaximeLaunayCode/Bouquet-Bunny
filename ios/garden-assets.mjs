// Offline asset compiler. No JS or Three.js ships in the application.
import { writeFileSync, readFileSync } from 'node:fs'
import { plant, vase, ribbon, flowers, greens, decor, pots, bows } from '../garden.js'
import { arrange, separated } from '../spacing.js'
import { initial } from '../presets.js'
import { Vector3 } from 'three'

const stems = initial().stems
const starter = stems.map(s => plant(s))
if (!separated(starter, arrange(starter))) throw Error('Starter failed collision validation')
const shapes = [vase('flute'), ...starter, ribbon('pink')]
// Preserve the first three template IDs used by existing recipes.
const tray = [...new Set(['daisy','cosmos','peony',...Object.keys(flowers),
  ...Object.keys(greens),...Object.keys(decor).filter(k=>!bows.includes(k))])]
for (const type of tray) {
  const g = plant({type,x:0,y:5,z:0,seed:87,turn:0})
  arrange([g])
  shapes.push(g)
}

const firstVessel = shapes.length
const vesselIndices = {}
for (const pot of Object.keys(pots)) {
  vesselIndices[pot] = pot === 'flute' ? 0 : shapes.push(vase(pot))-1
  for (const bow of bows) {
    vesselIndices[pot+'-'+bow] = pot === 'flute' && bow === 'pink' ? 38 : shapes.push(ribbon(bow,pot))-1
  }
}

// Bake the reference key light's visibility into the fourth colour component.
// Keep RGB, normals and all triangles for live lighting as the bouquet turns.
const light = new Vector3(-.72,.87,.53).normalize()
const right = new Vector3().crossVectors(new Vector3(0,1,0),light).normalize()
const up = new Vector3().crossVectors(light,right)
const size = 1536
function shade(models) {
  const depth = new Float32Array(size*size).fill(-Infinity)
  const projected = models.map(g => {
    const p = g.attributes.position
    const points = Array.from({length:p.count}, (_,i) => {
      const v = new Vector3().fromBufferAttribute(p,i)
      v.y -= 3.8
      return [size*(.5+right.dot(v)/10), size*(.5+up.dot(v)/10), light.dot(v)]
    })
    const idx=g.index.array
    for(let i=0;i<idx.length;i+=3) {
      const [x,y,z]=points[idx[i]], [u,v,w]=points[idx[i+1]], [a,b,c]=points[idx[i+2]]
      const det=(u-x)*(b-y)-(a-x)*(v-y)
      if(Math.abs(det)<1e-8) continue
      for(let j=Math.ceil(Math.min(y,v,b));j<=Math.max(y,v,b);j++)
        for(let k=Math.ceil(Math.min(x,u,a));k<=Math.max(x,u,a);k++){
          const s=((k-x)*(b-y)-(j-y)*(a-x))/det, t=((j-y)*(u-x)-(k-x)*(v-y))/det
          if(s>=0 && t>=0 && s+t<=1) depth[j*size+k]=Math.max(depth[j*size+k],z+s*(w-z)+t*(c-z))
        }
    }
    return points
  })
  return projected.map(points=>points.map(([x,y,z])=>{
    let total=0
    for(let j=1;j<=16;j++){
      const r=Math.sqrt(j)*.00114*size, angle=j*2.4
      const d=depth[Math.round(y+r*Math.sin(angle))*size+Math.round(x+r*Math.cos(angle))]
      total+=Math.min(1,Math.max(0,(d-z-.012)/.061)) || 0
    }
    return total/16
  }))
}
const visibility = [...shade(shapes.slice(0,39)), ...shapes.slice(39).map(g=>shade([g])[0])]
const chunks=[]
for(const [id,g] of shapes.entries()) {
  const {position:p,normal:n,color:c}=g.attributes, index=g.index.array
  const origin=stems[id-1] ?? {x:0,y:id>=39 && id<firstVessel?5:0,z:0}
  const vertices=new Float32Array(p.count*12)
  const parts=g.userData.parts
  for(let i=0;i<p.count;i++){
    const t=Math.max(0,Math.min(1,(p.getY(i)-2.5)/(origin.y-2.5)))
    vertices.set([p.getX(i)-origin.x,p.getY(i)-origin.y,p.getZ(i)-origin.z,t*t*(3-2*t),
      n.getX(i),n.getY(i),n.getZ(i),0,c.getX(i),c.getY(i),c.getZ(i),visibility[id][i]],i*12)
  }
  if(parts) {
    // All vertices around a stalk ring must follow the same centreline.
    const collar=parts.spine.findIndex(p=>p.y>=2.4)
    for(let row=0; row<parts.spine.length; row++){
      const t=Math.max(0,(row-collar)/(parts.spine.length-1-collar))
      for(let j=0;j<10;j++) vertices[(10*row+j)*12+3]=t
    }
    const progress=y=>Math.max(0,Math.min(1,(y-2.56)/(origin.y-2.56)))
    const rigid=['heart','star','monarch','pearl'].includes(parts.type)
    for(const block of parts.heads){
      const main=parts.heads.length===1
      const weight=main?1:progress(block.base.y+block.offset.y)
      for(let j=block.start/3;j<block.end/3;j++){
        vertices[j*12+3]=weight
        vertices[j*12+7]=main && !rigid?1:2
      }
    }
    for(const block of parts.leaves){
      const base=new Vector3().fromBufferAttribute(p,block.start/3)
      const weight=progress(base.y)
      for(let j=block.start/3;j<block.end/3;j++){
        const length=new Vector3().fromBufferAttribute(p,j).distanceTo(base)
        vertices[j*12+3]=weight
        vertices[j*12+7]=-Math.min(1,length/(block.length || 1))
      }
    }
    for(const twig of parts.twigs) {
      const stride=(twig.end-twig.start)/3/(twig.rows+1)
      for(let i=twig.start/3;i<twig.end/3;i+=stride){
        let y=0
        for(let j=0;j<stride;j++) y+=p.getY(i+j)
        for(let j=0;j<stride;j++) vertices[(i+j)*12+3]=progress(y/stride)
      }
    }
  }
  if(!vertices.every(Number.isFinite)) throw Error('Invalid vertices')
  chunks.push(Buffer.from(new Uint32Array([p.count,index.length]).buffer),Buffer.from(vertices.buffer),
              Buffer.from(Uint32Array.from(index).buffer))
}
const file = path => new URL(path,import.meta.url)
writeFileSync(file('App/Resources/Garden.bin'),Buffer.concat(chunks))
const names = {...Object.fromEntries(Object.entries(flowers).map(([k,v])=>[k,v[0]])),...greens,...decor,...pots}
const icons = JSON.parse(readFileSync(file('../icons.json')))
for(const key of Object.keys(names)){
  writeFileSync(file('App/Resources/'+key+'.webp'),Buffer.from(icons[key].split(',')[1],'base64'))
}
const list = keys => keys.map(k=>'.'+k).join(', ')
const dictionary = obj => Object.entries(obj).map(([k,v])=>'        "'+k+'": '+JSON.stringify(v)+',').join('\n')
const catalog = `
// Generated alongside the mesh archive to keep asset indices in sync.
public enum Catalog {
    public static let flowers: [Species] = [${list(Object.keys(flowers))}]
    public static let greenery: [Species] = [${list(Object.keys(greens))}]
    public static let ornaments: [Species] = [${list(Object.keys(decor).filter(k=>!bows.includes(k)))}]
    public static let tray: [Species] = [${list(tray)}]
    public static let count = ${shapes.length}
    public static let names = [
${dictionary(names)}
    ]
    public static let vessels = [
${dictionary(vesselIndices)}
    ]
}
`
const fixture = '// Generated by ios/garden-assets.mjs from presets.js.\npublic enum Starter {\n    public static var stems: [Stem] { [\n' +
  stems.map(({type,x,y,z,seed,scale,turn}) =>
    '        Stem(.'+type+', at: ['+[x,y,z].join(', ')+'], seed: '+seed+', scale: '+scale+', turn: '+turn+', template: '+seed+'),'
  ).join('\n')+'\n    ] }\n}\n'
const path=file('BloomCore/Sources/BloomCore/Starter.swift')
if(process.argv.includes('--check')){
  if(readFileSync(path,'utf8')!==fixture+catalog)throw Error('Regenerate Starter.swift')
}else writeFileSync(path,fixture+catalog)
