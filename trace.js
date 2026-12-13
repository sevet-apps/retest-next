import {fixtures,candidates} from './data/fixtures.js'
import {icon as i} from './icons.js'
import {$,$$,btn,modal,dialog,pdf,esc,shortDate,clamp,reduced} from './ui.js'
import {compare} from './workflow.js'
import {geometry,paint} from './model.js'

const vial=`<svg width="32" height="50" viewBox="0 0 32 50" fill="none" aria-hidden="true">
 <rect x="7" y="6" width="18" height="42" rx="8" fill="#ecf8ff" stroke="#90a5b8" stroke-width="1.2"/>
 <path d="M9 22q4-3 7-1t7-1v19a7 7 0 0 1-14 0Z" fill="#54b0ed"/>
 <path d="M9 21q4-3 7-1t7-1" stroke="#2294dd" stroke-width="1.25"/>
 <path d="M11 12v27" stroke="#fff" stroke-width="2.5" opacity=".8" stroke-linecap="round"/>
 <path d="M20 17h4m-3 5h3m-4 5h4m-3 5h3m-4 5h4" stroke="#365677"/>
 <rect x="5" y="1" width="22" height="8" rx="2.5" fill="#ff8842" stroke="#b85117"/>
 <path d="M8 3v4m4-4v4m4-4v4m4-4v4m4-4v4" stroke="#c25219" stroke-width="1.25"/>
</svg>`

export function traceSamples(target,task,attach){
 const other=fixtures.find(f=>f.room===(target.room===16?9:16))
 const rows=candidates.filter(t=>[other.id,target.id].includes(t.fixture))
 const label=target.name.replace(' ','&nbsp;')
 const row=rows[0]
 modal('Trace a sample to its room',`
 <p class="trace-info">${shortDate(row.date)} · Check either ID against ${label}.</p>
 <div class="trace-lab">
   <div class="tube-options">${rows.map((r,j)=>btn('pick:'+j,vial+`<div><code>${r.sample.slice(0,-5)}<b>${r.sample.slice(-5)}</b></code><strong>${esc(r.ppb)} <small>ppb</small></strong></div>`,'Check '+r.sample+' · '+r.ppb+' ppb','tube')).join('')}</div>
   <div class="trace-stage" aria-hidden="true"><canvas></canvas><svg class="thread"><path pathLength="1" stroke-width="6" stroke="var(--panel)"/><path pathLength="1" stroke-width="2.3" stroke="var(--accent)"/></svg>
    <div class="room-pin"></div><small></small></div>
 </div>
 <div class="outcome"><div class="verdict">
   ${i('locate',19)}<div role="status" aria-atomic="true"><b>Looking for ${label}</b><p>${target.id} · Floor ${target.floor}</p></div>
 </div></div>
 <div class="trace-footer">${pdf(row.doc,row.page,'Lab report · PBS, p. '+row.page)}<span></span></div>`,'trace')
 const stage=$('.trace-stage',dialog),can=$('canvas',stage),ctx=can.getContext('2d')
 const buttons=$$('.tube',dialog),pin=$('.room-pin',stage),paths=$$('.thread path',stage)
 const verdict=$('.verdict',dialog),footer=$('.trace-footer span',dialog)
 const status=$('[role=status]',verdict)
 const home=()=>({angle:-.9,tilt:.68,zoom:.87,x:0,y:0})
 let continuing=false,view=home(),visit,frame,scene=geometry(target.floor),level=target.floor
 function draw(motion=false){
   cancelAnimationFrame(frame)
   const w=stage.clientWidth,h=stage.clientHeight
   if(!w||!h||!dialog.open)return
   const density=clamp(devicePixelRatio,1.5,2)
   can.width=Math.round(w*density);can.height=Math.round(h*density)
   const project=v=>paint(ctx,scene,v,w,h,density).project
   $('small',stage).textContent=`2016 plan · Floor ${level} · Room only`
   if(!visit){project(view);return}
   const {owner,good,j}=visit
   const pt=scene.labels.find(l=>l.name===owner.room)
   const start={...view},end={...home(),zoom:level===1?1.87:1.55}
   const [a,b]=project(end)(pt.x,pt.y,14)
   end.x=clamp(w*(good?.4:.6),74,w-74)-a
   end.y=h*.63-b
   const origin=buttons[j].offsetLeft+buttons[j].offsetWidth/2
   const time=performance.now()
   const tick=now=>{
     const t=!motion?1:clamp((now-time)/600,0,1)
     const u=1-(1-t)**4
     for(const key of ['zoom','x','y'])view[key]=start[key]+(end[key]-start[key])*u
     const [x,y]=project(view)(pt.x,pt.y,14)
     pin.style.left=x+'px';pin.style.top=y+'px'
     pin.style.opacity=clamp((t-.35)*3,0,1)
     for(const p of paths){
       p.setAttribute('d',`M${origin} 0 C${origin} ${y*.59} ${x} ${y*.16} ${x} ${y-22}`)
       p.style.strokeDashoffset=1-Math.min(1,t*1.35)
     }
     if(t<1)frame=requestAnimationFrame(tick)
   }
   tick(time)
 }
 function choose(j){
   if(visit?.j===j)return
   const sample=rows[j].sample
   const match=compare(target.id,sample)
   const owner=match.owner,good=!!match.row
   visit={owner,good,j}
   for(const [k,btn] of buttons.entries())btn.setAttribute('aria-pressed',j===k)
   verdict.className='verdict '+(good?'yes':'no')
   verdict.querySelector('svg').outerHTML=i(good?'check':'x',18)
   status.innerHTML=`<b>${good?'Fixture ID matches':'Different fixture ID'}</b><p>${owner.name} · ${owner.id}</p>`
   $('.link',verdict)?.remove()
   verdict.insertAdjacentHTML('beforeend',pdf('plan',owner.page,'Action Plan, p. '+owner.page))
   const action=task?.confirmed?'View record':task?.sample?'Review sample':task?'Attach sample':'Create task & attach sample'
   footer.innerHTML=good?btn('use-match',action+' '+i('arrow',17),'','primary'):back()
   if(good)$('button',footer).onclick=()=>{continuing=true;attach(sample)}
   if(owner.floor!==level)view=home()
   level=owner.floor
   stage.classList.add('picked')
   pin.innerHTML=i('drop',17)+' '+owner.name+' · Approx.'
   scene=geometry(level,owner.room,good?'ok':'needs')
   draw(!reduced())
 }
 const back=()=>btn('dismiss','Back to '+target.name,'','subtle')
 footer.innerHTML=back()
 buttons.forEach((el,j)=>{
   el.setAttribute('aria-pressed','false')
   el.onclick=()=>choose(j)
 })
 const resize=new ResizeObserver(()=>draw())
 resize.observe(stage)
 dialog.addEventListener('close',()=>{
   resize.disconnect()
   cancelAnimationFrame(frame)
   if(location.hash==='#trace'&&!dialog.open){
     history.replaceState(null,'','#plan')
     if(!continuing)($('.trace-open')||$('#step')||$('#fixture-title'))?.focus()
   }
 },{once:true})
}
