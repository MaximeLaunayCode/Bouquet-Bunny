import { strict as assert } from 'node:assert'
import { MeshBVH } from 'three-mesh-bvh'
import { Matrix4 } from 'three'
import { plant, vase, ribbon, pots, greens, flowers } from './garden.js'
import { initial } from './presets.js'
import { arrange, separated } from './spacing.js'

// An independent triangle-level test, separate from the game's interval solver.
const identity=new Matrix4()
function tree(g){
  assert.ok(g.attributes.position.array.every(Number.isFinite))
  g.computeBoundingBox()
  return new MeshBVH(g)
}
function hit(a,b){
  if(!a.geometry.boundingBox.intersectsBox(b.geometry.boundingBox))return false
  return a.bvhcast(b,identity,{intersectsTriangles:(t1,t2)=>t1.intersectsTriangle(t2)})
}
function verify(label,stems,allowRefusal=false){
  const models=stems.map(p=>plant(p))
  const heads=arrange(models)
  if(!separated(models,heads)){
    assert.ok(allowRefusal,label+' could not fit')
    console.log(label,'was safely refused')
    return
  }
  const meshes=models.map(tree)
  for(let i=0;i<meshes.length;i++)for(let j=0;j<i;j++){
    assert.ok(!hit(meshes[i],meshes[j]),label+': '+stems[i].type+' intersects '+stems[j].type)
  }
  console.log(label,stems.length+' plants, '+heads.length+' heads, no intersections')
  return meshes
}
const s=initial().stems
const starter=verify('Starter bouquet',s)
const at=(type,i,x,y,z,scale=1)=>({type,x,y,z,scale,seed:i+200})
verify('Peony with forget-me-nots',[s[29],s[31],at('blue',5,-1.11,4.08,1.23)])
verify('Cosmos surrounded by all foliage',[...s,...Object.keys(greens).map((type,i)=>at(type,i,-.41,4.68,1.31,1.55))])
verify('Decorations',[s[7],...['monarch','pearl','heart','star'].map((type,i)=>at(type,i,.1,4.6,1.2))])
verify('Dense mixed bouquet',[...s,...Object.keys(flowers).map((type,i)=>at(type,i,Math.sin(i*1.7),4.68+.21*Math.cos(i),1.31,1.17))])
for(const name of Object.keys(pots)){
  const pot=tree(vase(name)),bow=tree(ribbon('pink',name))
  assert.ok(!hit(pot,bow),name+' clips its bow')
  for(const g of starter){
    assert.ok(!hit(pot,g),name+' clips a plant')
    assert.ok(!hit(bow,g),name+' bow clips a plant')
  }
}
console.log('All seven vases, bows and starter stems are clear')

// Subtract rigid motion so translation alone cannot pass the flex test.
const bloom=plant(at('peony',90,0,4.4,1))
const neighbour=plant(at('peony',91,.66,4.4,1))
const positions=bloom.attributes.position.array
const rest=positions.slice(),head=bloom.userData.parts.heads[0]
arrange([bloom,neighbour])
let maxFlex=0
for(let i=head.start;i<head.end;i+=3){
  maxFlex=Math.max(maxFlex,Math.hypot(positions[i]-rest[i]-head.offset.x,
    positions[i+1]-rest[i+1]-head.offset.y,positions[i+2]-rest[i+2]-head.offset.z))
}
assert.ok(maxFlex>.025,'petals must compress on contact')
arrange([bloom])
assert.deepEqual(positions.slice(head.start,head.end),rest.slice(head.start,head.end))
console.log('Petal compression and full recovery passed')
