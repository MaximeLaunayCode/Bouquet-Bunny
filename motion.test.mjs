import {strict as assert} from 'node:assert'
import {flowers,greens,decor,bows,plant} from './garden.js'
import {motionGeometry,setInfluence} from './motion.js'
import {arrange} from './spacing.js'

const anchor={x:.4,y:4.7,z:.65,seed:9,scale:1,turn:0}
const types=Object.keys({...flowers,...greens,...decor}).filter(k=>!bows.includes(k))
for(const type of types){
  const source=plant({type,...anchor})
  arrange([source])
  for(const fast of [true,false]){
    for(const selected of [true,false]){
      const g=motionGeometry(source,fast,selected)
      const {ids,ranges}=g.userData
      assert.ok(ids.every(i=>i<source.attributes.position.count))
      assert.ok(g.index.array.every(i=>i<ids.length))
      if(selected){
        assert.deepEqual(g.attributes.position.array,source.attributes.position.array,type+' lost detail')
        assert.deepEqual(g.index.array,source.index.array)
      }
      setInfluence(g,anchor,selected)
      const weight=g.attributes.influence.array
      for(const [a,b,main] of ranges){
        assert.ok(weight.subarray(a,b).every(v=>v===weight[a]),type+' stretches under drag')
        if(main&&selected)assert.equal(weight[a],1)
      }
      if(type==='heart'||type==='star'){
        const head=source.userData.parts.heads[0]
        assert.equal(ids.filter(i=>i*3>=head.start&&i*3<head.end).length,(head.end-head.start)/3)
      }
    }
  }
}
console.log(types.length,'plant and ornament types retain their selected meshes and move without stretching')
