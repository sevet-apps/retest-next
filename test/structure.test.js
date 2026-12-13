import test from 'node:test'
import assert from 'node:assert/strict'
import {floorData} from '../blueprint.js'
import {overlaps,disjoint,paintOrders} from '../solids.js'
import {room9,fixtures} from '../data/fixtures.js'
import {updateTask,exportRecord} from '../workflow.js'

test('Room footprints meet without overlap, and entrances follow Figure 1',()=>{
  for(const floor of [1,2]){
    const rooms=floorData(floor).rooms
    const rects=rooms.map(([name,x,y,X,Y])=>({name,x,y,w:X-x,d:Y-y,z:0,h:1}))
    for(const [j,a] of rects.entries())for(const b of rects.slice(j+1)){
      assert.ok(!overlaps(a,b),a.name+' and '+b.name)
    }
    const doors=rooms.filter(r=>r[6]==='stairs').map(r=>[r[0],r[5]])
    assert.deepEqual(doors,floor===1?[['S1','l']]:[['S2','b'],['S1','l']])
  }
})
test('Partial partitions become one surface with a through doorway in all four camera quadrants',()=>{
  const solid={x:0,y:0,w:40,d:4,z:0,h:20}
  const gap={...solid,x:26,w:10,priority:12,kind:'void'}
  const boxes=disjoint([solid,{...solid,x:20},{...solid,x:50,y:-10,d:20,w:4},gap])
  const orders=paintOrders(boxes)
  assert.equal(orders.length,4)
  for(const items of orders){
    for(const [j,a] of items.entries()){
      assert.equal(overlaps(a,gap),false)
      for(const b of items.slice(j+1))assert.equal(overlaps(a,b),false)
    }
    assert.equal(items.reduce((v,o)=>v+o.d*o.w*o.h,0),(50*4+16*4)*20)
  }
})
test('Trace cannot save a different fixture or confirm a sample automatically',()=>{
  const storage={getItem(){return this.value},setItem(_,s){this.value=s}}
  const run=(sample)=>updateTask(storage,room9.id,'create-with-sample',sample)
  assert.throws(()=>run(fixtures[1].tests[2].sample),/rejected/)
  assert.equal(storage.value,undefined)
  const [task]=run(room9.tests[2].sample)
  assert.equal(task.sample,room9.tests[2].sample)
  assert.equal(task.confirmed,undefined)
  assert.throws(()=>exportRecord(task),/Confirm/)
})
