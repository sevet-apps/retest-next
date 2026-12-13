import {disjoint,paintOrders} from './solids.js'
import {staircase} from './stairs.js'
import {floorData} from './blueprint.js'

// A small orthographic renderer. Build floor materials once in plan space.
// The moving parts are real vertices, so all callouts share one projection.
const palette = {
 tread:['#e8e4de','#998f86','#b2a292'],lower:['#c6cfd8','#7f92a4','#637991'],
 landing:['#ead0b3','#b7a08a','#947352'],banister:['#d4a266','#ac865d','#d5a270'],
 wall:['#fdfefe','#d5dfe9','#b1c1d3','#edf2f7'],
 ledge:['#edf2fb','#aebfd0','#93a8bd'],
 blue:['#9cb6cf','#748fae','#90a5bb'],
 wood:['#f4dfc6','#b99b80','#dbb593'],
 desk:['#fffaf1','#cabaad','#dac2a3'],
 silver:['#e9edf5','#aeb9ca','#c3d1de'],
 glass:['#cae6ef','#7594aa','#8baec1'],
 hot:['#ffbd70','#de762b','#ff9748'],
 active:['#92e2c2','#36a585','#5dccaa'],
}
const dusk = {
 tread:['#c9bdae','#736052','#91724c'],lower:['#938e8b','#54545a','#3e4853'],
 landing:['#d9aa73','#ae7c58','#946742'],banister:['#f5ba70','#a57653','#8d5830'],
 wall:['#a29e96','#686867','#51545b'],ledge:['#858586','#43474d','#525465'],
 blue:['#748398','#41526b','#37475a'], wood:['#dca366','#896044','#aa7347'],
 desk:['#b8a494','#856d54','#76594b'], silver:['#989b9b','#6d727c','#545c66'],
 glass:['#ffdf95','#cb8850','#ffd07c'],hot:['#ffbc5f','#fa6d23','#ffc06e'],
 active:['#90f3c9','#189d76','#6ad9a9']
}
function path(c,points) {
 c.beginPath()
 points.forEach(([x,y],i)=>i ? c.lineTo(x,y):c.moveTo(x,y))
 c.closePath()
}
export function geometry(floor, selected, status) {
 const night=document.documentElement.dataset.theme==='night'
 const {rooms,outline}=floorData(floor)
 const boxes=[],labels=[],wells=[]
 let structural=false
 const tile=document.createElement('canvas'), c=tile.getContext('2d')
 const minX=Math.min(...outline.map(p=>p[0]))-16,minY=68
 tile.width=(Math.max(...outline.map(p=>p[0]))-minX+15)*3
 tile.height=(floor===1?790:490)*3
 c.scale(3,3)
 c.translate(-minX,-minY)
 const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const box=(x,y,w,d,h,kind='wall',z=0)=>{
   const priority=kind==='void'?12:!structural?0:kind==='ledge'?10:kind==='glass'?2:kind==='wall'?3:7
   const box={x,y,w,d,h,z,kind,priority}
   if (!z && !structural) {
     fill(x+1.9,y+0.9,w+1,d+2,'#34537720')
     if (kind!=='banister') {
       c.save()
       c.shadowColor='#35517954';c.shadowBlur=10;c.shadowOffsetX=4;c.shadowOffsetY=5
       fill(x,y,w,d,'#61708455')
       c.restore()
     }
   }
   boxes.push(box)
   return box
 }
 function wall(x,y,length,vertical,edge,door,kind) {
   const r=2.2
   const beam=(a,len,h,t,z=0)=>box(x+(vertical?-r:a),y+(vertical?a:-r),vertical?r*2:len,vertical?len:r*2,h,t,z)
   const high=edge?25:20
   if(door){
     const t=typeof door==='number'?door:Math.max(r,Math.min(length/2-6.5,18))
     beam(-r,t+r,high,kind)
     beam(t,13,1.3,'ledge')
     // Clear the doorway through every wall that shares this stretch.
     beam(t,13,25,'void',1.3)
     beam(t+13,length-t-13+r,high,kind)
   } else if (edge && length>46){
     const count=Math.floor(length/25),len=(length-16)/count
     beam(-r,8+r,high,kind)
     beam(8,length-16,6,kind)
     for (let i=0;i<count;i++){
       const a=8+i*len
       beam(a+2,len-2,14,'glass',6)
       beam(a,2,14,kind,6)
     }
     beam(8,length-16,5,kind,20)
     beam(length-8,8+r,high,kind)
   } else beam(-r,length+2*r,high,kind)
 }
 path(c,outline)
 c.fillStyle=night?'#86807a':'#f8f6f1';c.fill()
 c.save()
 c.clip()
 for(let x=minX;x<1410;x+=9) fill(x,70,.6,790,'#65768916')
 for(let y=70;y<840;y+=9) fill(minX,y,1300,.6,'#65768916')
 c.restore()
 const defs=new Map()
 const add=(x,y,l,v,e,d,k)=>{
   const key=[x,y,l,v].join(),old=defs.get(key)
   defs.set(key,[x,y,l,v,old?old[4]&&e:e,d||old?.[5],k==='wall'&&old?old[6]:k])
 }
 for(const [name,x,y,X,Y,door,type] of rooms) {
   const w=X-x,h=Y-y, cx=x+w/2,cy=y+h/2
   const active=name===selected
   const kind=active?(status==='archive'?'blue':status==='needs'?'hot':'active'):'wall'
   const roomColor=night?({court:'#b27b51',books:'#746256',tables:'#575c5a',class:'#52545a'}[type]||'#58585a'):type==='court'?'#f1d8b8':type==='books'?'#e4ded5':type==='tables'?'#e3eceb':type==='class'?'#e1e9f1':'#d9e3ed'
   fill(x,y,w,h,active?(kind==='blue'?(night?'#49647e':'#bfd5ff'):kind==='hot'?(night?'#fa9646':'#ffdab1'):(night?'#308263':'#bfeedd')):roomColor)
   c.save()
   c.beginPath();c.rect(x,y,w,h);c.clip()
   const light=night?c.createRadialGradient(cx,cy,1,cx,cy,Math.max(w,h)*.79):c.createLinearGradient(x,y,x+w,y+h)
   light.addColorStop(0,night?(active?'#ffdf9077':'#ffc48941'):'#42608228');light.addColorStop(.85,night?'#1118258a':'#ffffff2e')
   fill(x,y,w,h,light)
   if(type==='court') {
     for(let i=0;i<w;i+=3.5)fill(x+i,y,1.05,h,'#b17f4b24')
     c.strokeStyle='white';c.lineWidth=1.5
     c.strokeRect(x+12,y+13,w-24,h-26)
     c.beginPath();c.moveTo(x+12,cy);c.lineTo(X-12,cy);c.stroke()
     for(const a of [y+13,Y-13,cy]){
       c.beginPath();c.arc(cx,a,a===cy?16:37,a===Y-13?Math.PI:0,a===y+13?Math.PI:Math.PI*2);c.stroke()
       if (a!==cy) {
         c.strokeRect(cx-13, a,26,a===y+13?29:-29)
         box(cx-7,a-1,14,2,12,'silver')
       }
     }
   } else if(type==='class') {
     const left=door==='r' || name===9
     const inset=left?x+10:X-25
     box(left?x+4:X-10,Y-h*.6,6,h*.5,7,'silver')
     box(cx-19,y+3,38,3,12,'blue')
     box(inset,y+10,18,8,7,'wood')
     for(let i=0;i<3;i++)for(let j=0;j<2;j++){
       const a=x+18+i*(w-44)/2, b=cy-11+j*24
       box(a+1,b+7,7,5,5,'blue')
       box(a-1,b,12,7,6,active?'wood':'desk')
       if((i+j+Math.floor(x))%3===0)box(a,b+1,4,4,.5,'silver',6)
     }
   } else if(type==='tables'||type==='table') {
     const cols=w>100?3:2,rows=h>130?5:1
     for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){
       const a=x+(i+.5)*w/cols-9,b=y+(j+.5)*h/rows-5
       box(a,b-4,19,3,4,'blue');box(a,b+11,19,3,4,'blue');box(a,b,20,10,7,'desk')
     }
   } else if(type==='stairs') {
     staircase(floor,name,x,y,X,Y,box,wells,fill)
     c.restore()
     continue
   } else if(type==='books'){
     for(let i=0;i<5;i++){
       box(x+16+21*i,y+26,9,50,12,'wood')
       for(let j=0;j<5;j++)box(x+17+i*21,y+28+9*j,7,6,1,(j+i)%2?'silver':'blue',12)
     }
     box(X-46,Y-38,24,12,6,'desk')
   } else if(type==='kitchen'||type==='office'){
     box(x+6,y+5,w-12,10,9,'silver')
     box(x+6,y+15,9,h-20,9,'silver')
     box(cx-15,cy,30,10,9,'desk')
   }
   c.shadowColor='#19304c80';c.shadowBlur=22;c.shadowOffsetX=8;c.shadowOffsetY=11
   c.strokeStyle='#31435c';c.lineWidth=4;c.strokeRect(x,y,w,h)
   c.restore()
   const ext=(side)=>floor===2?(side==='l'?x===250:side==='r'?X===500:side==='b'?Y===536:y===101):
    side==='l'?(x<=615||x===701&&y>=529):side==='r'?(X===1380||X===935&&y>=529||X===914||X===868&&y<210):
    side==='b'?(Y>=830||Y===609||Y===605||Y===529&&x<701):(y===93||y===307||y===334)
   add(x,y,w,false,ext('t'),name==='Speech'?3:door==='t',kind)
   add(x,Y,w,false,ext('b'),door==='b',kind)
   add(x,y,h,true,ext('l'),door==='l',kind)
   add(X,y,h,true,ext('r'),door==='r',kind)
   if(typeof name==='number'||['Library','Gym','Cafeteria','Music','Kitchen','Lounge'].includes(name))labels.push({name,x:cx,y:cy})
 }
 // Resolve partial shared spans, T junctions, corners and door openings
 // once, before sorting. No visible wall occupies another wall's space.
 structural=true
 for(const def of defs.values())wall(...def)
 const solids=disjoint(boxes)
 return {night,tile,minX,minY,boxes:solids,orders:paintOrders(solids),wells,outline,labels}
}

export function paint(ctx, geo, view, width, height, density, padX=0, padY=0) {
 const {night,tile,minX,minY,orders,wells,outline,labels}=geo
 const {angle,tilt,zoom,x,y}=view
 const A=Math.cos(angle),B=Math.sin(angle),C=Math.sin(tilt),D=Math.cos(tilt)
 const at=([u,v],z=0)=>[(u*A-v*B),(u*B+v*A)*C-z*D]
 const coords=outline.map(p=>at(p))
 const bound=(i,m)=>m(...coords.map(p=>p[i]))
 const dw=bound(0,Math.max)-bound(0,Math.min),dh=bound(1,Math.max)-bound(1,Math.min)
 const k=zoom*Math.min(width/dw,height/(dh+20))
 const offX=width/2-(bound(0,Math.max)+bound(0,Math.min))*.5*k+x
 const offY=height/2-(bound(1,Math.max)+bound(1,Math.min))*.5*k+y
 function project(px,py,z=0){
   const [a,b]=at([px,py],z)
   return [offX+a*k,offY+b*k]
 }
 ctx.setTransform(1,0,0,1,0,0)
 ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height)
 ctx.setTransform(density,0,0,density,padX*density,padY*density)
 ctx.save()
 ctx.translate(offX,offY);ctx.scale(k,k)
 const poly=(ps,color,edge,line=.62)=>{
   path(ctx,ps);ctx.fillStyle=color;ctx.fill()
   if(edge){ctx.strokeStyle=edge;ctx.lineWidth=line;ctx.stroke()}
 }
 ctx.save()
 ctx.shadowColor=night?'#080709ce':'#344e7160';ctx.shadowBlur=32*density;ctx.shadowOffsetY=20*density
 poly(coords.map(([a,b])=>[a,b+13*D]),night?'#37383f':'#7b90a6')
 ctx.shadowBlur=9*density;ctx.shadowOffsetY=4*density
 poly(coords.map(([a,b])=>[a,b+13*D]),night?'#37383f':'#7b90a6')
 ctx.restore()
 for(let i=0;i<coords.length;i++){
   const a=coords[i],b=coords[(i+1)%coords.length]
   if(b[0]>a[0]) continue
   poly([a,b,[b[0],b[1]+13*D],[a[0],a[1]+13*D]],night?(b[1]>a[1]?'#333640':'#44474c'):b[1]>a[1]?'#94a9c2':'#bbc8d6')
 }
 ctx.save()
 ctx.transform(A,B*C,-B,A*C,0,0)
 ctx.drawImage(tile,minX,minY,tile.width/3,tile.height/3)
 ctx.restore()
 const q=(B>=0?1:0)|(A>=0?2:0)
 const colors=night?dusk:palette
 const seam=.55/(density*k)
 ctx.lineJoin='round'
 function render(items){
   for(const o of items){
     const {x:u,y:v,w,d,z,h,kind,slope}=o
     const s=colors[kind]
     const top=t=>slope?Math.min(z+h,slope.base+(t-slope.x)*slope.grade):z+h
     const a=at([u,v],top(u)),b=at([u+w,v],top(u+w)),c=at([u+w,v+d],top(u+w)),e=at([u,v+d],top(u))
     if(Math.max(a[0],b[0],c[0],e[0])*k+offX < -padX || Math.min(a[0],b[0],c[0],e[0])*k+offX > width+padX)continue
     if(Math.min(a[1],b[1],c[1],e[1])*k+offY > height+padY || (Math.max(a[1],b[1],c[1],e[1])+h*D)*k+offY < -padY)continue
     // A matching subpixel stroke seals antialiasing gaps at BSP cuts.
     const face=(p,r,side,g1=h,g2=h)=>{
       const color=s[side]
       poly([p,r,[r[0],r[1]+g2*D],[p[0],p[1]+g1*D]],color,color,seam)
     }
     if(C<.99999){
       const l=top(u)-z,r=top(u+w)-z
       if(B>1e-6)face(b,c,2,r,r)
       else if(B< -1e-6)face(e,a,2,l,l)
       if(A>1e-6)face(c,e,1,r,l)
       else if(A< -1e-6)face(a,b,1,l,r)
     }
     const step=kind==='tread'||kind==='lower'
     poly([a,b,c,e],s[0],step?'#475461a6':s[0],step?.36:seam)
   }
 }
 for(const well of wells){
   ctx.save()
   path(ctx,well.rect.map(p=>at(p)))
   ctx.clip()
   render(well.orders[q])
   ctx.restore()
 }
 render(orders[q])
 ctx.restore()
 return {labels,project,k}
}
