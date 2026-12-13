// Axis-aligned CSG and binary space partitioning for the orthographic
// cutaway. Partition once per model. The same four orders cover every tilt.
const axes=[['x','w'],['y','d'],['z','h']]
const eps=1e-6

export function overlaps(a,b) {
  return a.x<b.x+b.w-eps && a.x+a.w>b.x+eps &&
         a.y<b.y+b.d-eps && a.y+a.d>b.y+eps &&
         a.z<b.z+b.h-eps && a.z+a.h>b.z+eps
}

// Carve the intersection out of a box. Keep the remaining disjoint slabs.
function carve(box,cut,out){
  if(!overlaps(box,cut)){out.push(box);return}
  const rest={...box}
  for(const [p,size] of axes){
    const high=rest[p]+rest[size],limit=cut[p]+cut[size]
    if(cut[p]>rest[p]+eps){
      out.push({...rest,[size]:cut[p]-rest[p]})
      rest[p]=cut[p]
      rest[size]=high-cut[p]
    }
    if(limit<high-eps){
      out.push({...rest,[p]:limit,[size]:high-limit})
      rest[size]=limit-rest[p]
    }
  }
}

export function disjoint(boxes){
  // Door clearance and the selected room win over a shared partition.
  const result=[]
  for(const box of boxes.slice().sort((a,b)=>(b.priority||0)-(a.priority||0))){
    if(Math.min(box.w,box.d,box.h)<=eps)continue
    let parts=[box]
    for(const cut of result){
      if(!overlaps(box,cut))continue
      const next=[]
      for(const piece of parts)carve(piece,cut,next)
      parts=next
      if(!parts.length)break
    }
    for(const part of parts)result.push(part)
  }
  return result.filter(box=>box.kind!=='void')
}

function partition(items){
  if(items.length<=1)return items[0]||null
  let best=Infinity,axis,at
  for(const [p,size] of axes){
    const ends=items.flatMap(o=>[o[p],o[p]+o[size]]).sort((a,b)=>a-b)
    const n=items.length
    const candidates=n<10?ends:[ends[n],ends[n-1],ends[Math.floor(n*.6)],ends[Math.floor(n*1.4)]]
    for(const u of new Set(candidates)){
      if(u<=ends[0]+eps||u>=ends.at(-1)-eps)continue
      let left=0,right=0
      for(const o of items){
        if(o[p]<u-eps)left++
        if(o[p]+o[size]>u+eps)right++
      }
      const cost=Math.abs(left-right)+(left+right-n)*5
      if(cost<best){best=cost;axis=p;at=u}
      if(!cost)break
    }
    if(!best)break
  }
  // With many equal extents the interior cut may fall outside the quartiles.
  if(!axis){
    for(const [p,size] of axes){
      const min=Math.min(...items.map(o=>o[p]))
      const max=Math.max(...items.map(o=>o[p]+o[size]))
      const end=items.map(o=>o[p]+o[size]).find(v=>v>min+eps&&v<max-eps)
      if(end!==undefined){axis=p;at=end;break}
    }
  }
  if(!axis)throw Error('Overlapping unsplittable solids')
  const size=axis==='x'?'w':axis==='y'?'d':'h'
  const low=[],high=[]
  for(const box of items){
    const last=box[axis]+box[size]
    if(last<=at+eps)low.push(box)
    else if(box[axis]>=at-eps)high.push(box)
    else{
      low.push({...box,[size]:at-box[axis]})
      high.push({...box,[axis]:at,[size]:last-at})
    }
  }
  return {axis,low:partition(low),high:partition(high)}
}

export function paintOrders(boxes){
  const tree=partition(boxes)
  return [0,1,2,3].map(q=>{
    const positive={x:q&1,y:q&2,z:true},order=[]
    function walk(node){
      if(!node)return
      if(!node.axis){order.push(node);return}
      const lowFirst=positive[node.axis]
      walk(lowFirst?node.low:node.high)
      walk(lowFirst?node.high:node.low)
    }
    walk(tree)
    return order
  })
}
