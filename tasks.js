import {fixtures} from './data/fixtures.js'
import {icon as i} from './icons.js'
import {btn,modal,$,$$,dialog} from './ui.js'
import {segment,markSegment} from './motion.js'

const followUps=fixtures.filter(f=>f.needsTask)
  .sort((a,b)=>Number(b.tests[1].ppb)-Number(a.tests[1].ppb))

// A fixture can need follow-up before anyone has created a task for it.
export function showQueue(taskFor,filter=0){
  const done=f=>!!taskFor(f)?.confirmed
  const completed=followUps.filter(done)
  const total=followUps.length
  const n=completed.length
  const pct=Math.round(n*100/total)
  const filters=['All '+total,'To do '+(total-n),'Done '+n]
  modal('Retest tasks',`<p>Longfellow Elementary · Saved in this browser</p>
  <div class="meter"><div><b>${n} of ${total} confirmed</b><span>${pct}%</span></div>
    <div><i style="width:${pct}%"></i></div></div>
  <div class="switch tabs" role="group" aria-label="Filter follow-ups">
    ${filters.map((name,index)=>btn('filter:'+index,name)).join('')}
  </div>
  <div class="stack queue" aria-live="polite"></div>
  ${n?btn('batch',i('download')+'Export confirmed records ('+n+')','','subtle'):''}`,'task-panel')

  const tabs=$('.tabs',dialog)
  const rows=$('.queue',dialog)
  const row=f=>{
    const task=taskFor(f)
    const label=done(f)?'Confirmed':task?.sample?'Review match':task?'In progress':'Not started'
    const state=done(f)?'good':task?'':'neutral'
    const id=f.name+' · '+f.id
    return btn('point:'+f.id,`<div><b>${f.name}</b><p>${f.id}<span class="oct-reading">${f.tests[1].ppb} ppb in Oct</span></p></div>
      <span class="status ${state}">${label}</span>${i('right',16)}`,
      id+' · '+label+' · '+f.tests[1].ppb+' ppb in October','task')
  }
  function display(index){
    tabs.dataset.active=index
    markSegment(tabs,index)
    rows.innerHTML=followUps.filter(f=>index===0||done(f)===(index===2)).map(row).join('')
    if(!rows.children.length){
      const empty=index===2
      rows.innerHTML=`<div class="empty">${i(empty?'tasks':'check',28)}
        <h3>${empty?'No confirmed records yet':'All four samples confirmed'}</h3>
        <p>${empty?'Confirm a matching sample to see it here.':'Review completed records in Done.'}</p>
        ${btn('show-all','Show all follow-ups','','link')}</div>`
      $('button',rows).onclick=()=>{$('button',tabs).focus();display(0)}
    }
  }
  segment(tabs)
  $$('button',tabs).forEach((tab,index)=>tab.onclick=()=>display(index))
  display(filter)
}
