import {paintOrders} from './solids.js'

// Figure 1 uses different axes for the two stairs. u runs from the hall
// to the landing, v across the flights. Heights and finishes are schematic.
export function staircase(floor,name,x,y,X,Y,box,well,fill){
  const across=name==='S1'
  const length=across?X-x:Y-y, width=across?Y-y:X-x
  const run=length-12, step=run/10, rise=floor===1?1.28:.63
  const rect=(u,v,l,w)=>across?[x+u,y+v,l,w]:[x+v,Y-u-l,w,l]
  const part=(u,v,l,w,z,h,kind)=>box(...rect(u,v,l,w),h,kind,z)
  if(floor===1){
    // The survey shows the exposed half-flight immediately above Speech.
    for(let i=0;i<10;i++){
      part(i*step,1.3,step,width-3.6,0,rise*(i+1),'tread')
    }
    part(run,1.3,length-run-1,width-3.6,0,rise*10,'landing')
    // A solid sloping stringer and a continuous cap beside the run.
    const side=part(0,0,run,1.3,0,rise*10+4,'banister')
    side.slope={x,base:4+rise,grade:9*rise/run}
    part(run,0,length-run,1.3,0,10*rise+4,'banister')
    part(length-1,1.3,1,width-3.6,0,10*rise+4,'banister')
    return
  }

  // The upstairs flights descend below the slab, seen only through the
  // cutout. The screen-space clip hides every tread behind the near edge.
  const inset=2.3,span=width-2*inset,half=(span-1.6)/2
  const pit=[],bottom=-rise*21
  function tread(u,v,l,w,top,kind){
    const [a,b,c,d]=rect(u,v,l,w)
    pit.push({x:a,y:b,w:c,d,z:bottom,h:top-bottom,kind})
  }
  fill(...rect(0,inset,length-inset,span),'#748799')
  for(let i=0;i<10;i++){
    tread(i*step,inset,step,half,-rise*(i+1),'tread')
    tread(i*step,inset+half+1.6,step,half,-rise*(20-i),'lower')
  }
  tread(run,inset,length-run-inset,span,-10*rise,'landing')
  const [a,b,c,d]=rect(0,inset,length-inset,span)
  well.push({rect:[[a,b],[a+c,b],[a+c,b+d],[a,b+d]],orders:paintOrders(pit)})
  function rail(u,v,l,w){
    part(u,v,l,w,0,1.4,'ledge')
    for(let i=0;i<=3;i++)part(u+(l-1)*i/3,v+(w-1)*i/3,1,1,1.4,4.6,'blue')
    part(u,v,l,w,6,1.2,'wood')
  }
  rail(0,inset+half,run,1.6)
  rail(0,.35,length-1.75,1.2)
  rail(0,width-1.6,length-1.75,1.2)
  rail(length-1.75,.35,1.2,width-.75)
  // Guard the opening at the foot of the lower flight.
  rail(0,inset+half+1.6,1.2,half)
}
