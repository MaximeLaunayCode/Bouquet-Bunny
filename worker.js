import {plant} from './garden.js'
import {arrange,separated} from './spacing.js'
import {copySample,sampleGrid} from './motion.js'

// Reuse unchanged geometry between requests. The main thread accepts at most
// one pending solve and replaces intermediate input with the latest pose.
const cache=new Map()
self.onmessage=({data:{stems,fast,warm,sel}})=>{
  const keep=new Set()
  const items=stems.map(p=>{
    keep.add(p.seed)
    const key=JSON.stringify(p)
    let item=cache.get(p.seed)
    if(item?.key!==key){
      const geometry=plant(p)
      item={key,geometry,seed:p.seed,ids:sampleGrid(geometry.userData.patches,fast).ids}
      cache.set(p.seed,item)
    }
    return item
  })
  for(const key of cache.keys())if(!keep.has(key))cache.delete(key)
  const meshes=items.map(v=>v.geometry)
  const heads=arrange(meshes,1,true)
  if(warm)return
  if(!separated(meshes,heads)){self.postMessage(null);return}
  const vertices=items.map(({geometry,ids,seed})=>{
    if(seed===sel){
      const {position,normal}=geometry.attributes
      const data=new Float32Array(position.count*6)
      data.set(position.array)
      data.set(normal.array,position.array.length)
      return data
    }
    const data=new Float32Array(ids.length*6)
    copySample(ids,geometry.attributes.position.array,data)
    copySample(ids,geometry.attributes.normal.array,data.subarray(ids.length*3))
    return data
  })
  self.postMessage(vertices,vertices.map(a=>a.buffer))
}
