import {logo,icon as i} from './icons.js'
import {sources} from './data/sources.js'
import {room9,fixtures,archive,findFixture} from './data/fixtures.js'
import {inspector,locationDetail,evidence,testDetail} from './inspector.js'
import {loadTasks,updateTask,compare,exportRecord,exportRecords,taskKey} from './workflow.js'
import {$,$$,btn,link,pdf,modal,dialog,esc,moveFocus,narrow,toast,hideToast,reduced} from './ui.js'
import {traceSamples} from './trace.js'
import {SchoolPlan} from './plan.js'
import {showQueue} from './tasks.js'
import {bindAppearance,segment,markSegment} from './motion.js'

const main=$('main')
let focusAfterMap=false
let plan,map,card,f=room9,floor=1,historic=false,record=false,tasks=[],view='',loading=0
const taskFor=fixture=>tasks.find(t=>t.fixture===fixture?.id)
const status=fixture=>fixture.needsTask&&!taskFor(fixture)?.confirmed?'needs':'ok'
const list=()=> (historic?archive:fixtures).filter(x=>x.floor===floor)
const remember=()=>{
  try{localStorage.setItem('retest.next.last',f?.id||room9.id)}catch{}
}
try{
  tasks=loadTasks(localStorage)
  f=findFixture(localStorage.getItem('retest.next.last'))||room9
  floor=f.floor;historic=!!f.historic
}catch{toast('Storage unavailable. Allow site storage to save tasks.')}
$('header').innerHTML=`<a href="#plan" class="brand" aria-label="Retest home"><strong>${logo}Retest</strong></a>
<nav aria-label="Main">${['School map','3D plan','Tasks','Sources'].map((t,j)=>btn(['map','plan','tasks','sources'][j],i(['map','cube','tasks','folder'][j])+t+(j===2?'<span id="badge" hidden></span>':''))).join('')}</nav>
<button class="edge" data-action="about"></button>
  ${btn('theme',i('moon',19).replace('class="icon"','class="icon moon"')+i('sun',20).replace('class="icon"','class="icon sun"'),'Night mode','header-action')}${btn('guide',i('help',21),'Demo guide','help')}`

bindAppearance(()=>{plan?.relight();map?.redraw()})
// Keep the focus sequence aligned with the two-row header on phones.
const mobileHeader=matchMedia('(max-width:800px)')
function orderHeader(){
  const nav=$('header nav')
  if(mobileHeader.matches)$('header').append(nav)
  else $('.brand').after(nav)
}
mobileHeader.addEventListener('change',orderHeader)
orderHeader()

function header(){
  const scope=view==='map'?'Pasco, WA':historic?'Nov 2016':taskFor(f)?'Jan 2025':'Oct 2024'
  const text=view==='map'?'School directory':historic?'Archived samples':'Historical demo'
  $('.edge').innerHTML=i('time')+text+'<span>'+scope+'</span>'
  const open=tasks.filter(t=>!t.confirmed).length
  $('#badge').hidden=!open
  $('#badge').textContent=open
  const queue=$('[data-action="tasks"]')
  queue.ariaLabel=open?'Tasks · '+open+' in progress':'Tasks'
  queue.title=queue.ariaLabel
  const skip=$('#skip')
  skip.textContent=view==='map'?'Skip to school search':f?'Skip to fixture':'Skip to fountain list'
  for(const button of $$('nav button')){
    const current=button.dataset.action===view
    button.classList.toggle('on',current)
    if(current)button.setAttribute('aria-current','page')
    else button.removeAttribute('aria-current')
  }
}

function school() {
  main.className='school-page'
  main.innerHTML=`<section aria-label="Longfellow school plan">
    <div class="school"><h1>Longfellow Elementary</h1>
      <p>${i('pin',15)} Pasco, WA <b>·</b> ${pdf('archive',5,'2016 plan · Figure 1','figure')}</p>
      <div class="switch" role="group" aria-label="Floor">${btn('floor:1','Floor 1')}${btn('floor:2','Floor 2')}</div>
      ${btn('layers',i('layers')+'Layers'+i('down',15),'','more')}
    </div>
    ${btn('directory',i('list',16)+'Fountains','List fountains on this floor','directory')}
    <div class="world" tabindex="0" role="group"><canvas aria-hidden="true"></canvas><div class="points"></div></div>
    <div class="toolbar" role="group" aria-label="Plan camera">
      ${[['mode','orbit','Switch to panning'],['minus','minus','Zoom out'],['plus','plus','Zoom in'],['top','layers','Toggle overhead view'],['reset','reset','Reset camera']].map(([key,name,label])=>btn('camera:'+key,i(name,20),label)).join('')}
    </div>
    <div class="legend"></div>
    <div class="touch-hint">Drag to rotate · Pinch to zoom · Two fingers to pan</div><div class="hint">${i('mouse',14)} Drag to rotate <b>·</b> Shift + drag to pan <b>·</b> Scroll to zoom</div>
  </section><aside aria-label="Fixture details"></aside>`
  card=$('aside')
  segment($('.school .switch'))
  plan=new SchoolPlan($('section'),select)
  refresh('home')
}
function refresh(camera='stay',focus=false){
  header()
  if(!plan)return
  document.title=(f?f.name+' · ':'')+'Longfellow Elementary · Retest'
  markSegment($('.school .switch'),floor-1)
  $('.legend').innerHTML=historic?`<div><span class="key archived"></span>2016 sampling point</div>`:
    `<div><span class="key warn"></span>Retest needed</div><div><span class="key ok"></span>Returned to service</div>`
  $('.more').innerHTML=i('layers')+(historic?'2016 points':'Layers')+i('down',15)
  card.hidden=!f
  if(f){
    card.innerHTML=inspector(f,taskFor(f),record)
    card.scrollTop=0
    const input=$('.sample-search input',card)
    if(input){
      input.oninput=()=>{
        const term=input.value.trim().toLowerCase()
        let shown=0
        for(const row of $$('.choice',card)){
          const words=[$('b',row).textContent,$('code',row).textContent].join(' ')
          row.parentElement.hidden=!words.toLowerCase().includes(term)
          if(!row.parentElement.hidden)shown++
        }
        $('.no-match',card).hidden=shown>0
      }
      input.onkeydown=e=>{
        if(e.key==='Escape'){e.preventDefault();input.value='';input.oninput()}
      }
    }
    card.classList.toggle('has-step',!!$('#step'))
    if(!reduced() && focus)card.animate([{opacity:.55,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:245,easing:'ease-out'})
    if(focus){
      const step=$('#step')||$('#fixture-title')
      moveFocus(step)
      if(narrow())card.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'})
    }
  }
  plan.render(floor,historic,f,status,camera)
  const directoryButton=$('.directory')
  if(directoryButton)directoryButton.title='Fountains · Floor '+floor
}
function select(item,focus=true) {
  if(!item)return
  if(dialog.open)dialog.close()
  f=item;floor=f.floor;historic=!!f.historic;record=false
  remember()
  if(view!=='plan'){focusAfterMap=true;navigate('plan');return}
  refresh(focus?'focus':'home',focus)
}
function save(action,sample) {
  try {
    tasks=updateTask(localStorage,f.id,action,sample)
    record=false
    refresh('stay',true)
    return true
  } catch(e) {
    toast(e.name==='Error'?e.message:'Could not save. Check browser storage and try again.')
    return false
  }
}
function attach(sample,button){
  const found=compare(f.id,sample)
  const err=button.nextElementSibling
  $$('.error').forEach(el=>{el.textContent=''})
  $$('.choice').forEach(el=>el.removeAttribute('aria-invalid'))
  if(found.error){
    err.textContent=sample+' · '+found.error+' Choose '+f.name+' to continue.'
    button.setAttribute('aria-invalid','true')
    if(!reduced())button.animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:240})
    moveFocus(button)
    err.scrollIntoView({block:'nearest'})
    return
  }
  save('attach',sample)
}
// The mobile sheet has no spare margin for a floating toast. Reuse its
// small type label so the source link and replay button remain visible.
let receiptTimer
function receipt(message) {
  const title=plan&&!card?.hidden&&$('.title span',card)
  if(!narrow()||!title)return toast(message)
  clearTimeout(receiptTimer)
  title.classList.add('receipt')
  title.innerHTML=i('check',16)+esc(message)
  receiptTimer=setTimeout(()=>{
    title.classList.remove('receipt')
    title.innerHTML=i('drop',17)+' Drinking fountain'
  },3500)
}
function download(batch=false) {
  const confirmed=tasks.filter(t=>t.confirmed)
  const csv=batch?exportRecords(confirmed):exportRecord(taskFor(f))
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download=batch?'Retest-Longfellow-confirmed.csv':'Retest-'+f.id+'.csv'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),20000)
  if(batch)dialog.close()
  receipt('CSV prepared · '+(batch?confirmed.length*3:3)+' samples')
}

function resetDialog(item){
  modal('Replay '+item.name+'?',`<p>This clears only the local demo task for ${item.id}. You can repeat the October 2024 review. Published records stay unchanged.</p>
    ${btn('reset-now:'+item.id,i('reset')+'Restart demo for '+item.name,'','primary')}${btn('dismiss','Cancel','','subtle')}`)
}
function layers(){
  modal('Plan layers',`<p>Longfellow Elementary · Choose which set of drinking fountains to explore.</p>
    <div class="stack">
    ${btn('period:cases',i('cube',21)+'<div><b>2024–25 · Follow-up</b><p>Six fountains · Room-level locations</p></div>'+i(historic?'right':'check'),'','task')}
    ${btn('period:archive',i('time',21)+'<div><b>2016 · Archived points</b><p>Twenty fountain locations · Figure 1</p></div>'+i(!historic?'right':'check'),'','task')}
    ${btn('labels',i('list')+(plan.labels?'Hide':'Show')+' room labels','','subtle')}
    ${btn('upload:'+(f&&!historic?f.id:room9.id),i('upload')+'Upload floor plan','','subtle')}</div>
    <p>Both floors are schematic. Furnishings, heights and colors are illustrative. No current installation has been surveyed by Retest.</p>`)
}
function directory(){
  modal('Fountains · Floor '+floor,`<p>${historic?'2016 survey points':'2024–25 follow-up'} · Zoom in to separate nearby markers.</p>
    <div class="stack tasks">${list().map(x=>btn('point:'+x.id,`<div><b>${x.name} · ${x.id}</b><p>${historic?'Archived sample':status(x)==='ok'?x.finalStatus:'Retest needed'}</p></div>${i('right')}`,'','task')).join('')}</div>
    ${btn('period:'+(historic?'cases':'archive'),'Show '+(historic?'2024–25 rooms':'2016 points'),'','subtle')}`)
}
function sourcesPanel(){
  modal('Sources',`<p>Public records checked Dec 13, 2026. This is a historical demonstration. Check with the district for current conditions.</p>
  <h3>Longfellow Elementary</h3>
  <div class="stack">${[['plan',4,'Action Plan · Room 9, p. 4'],['june',1,'June 5, 2024 · WA DOH, p. 1'],['oct',3,'October 9, 2024 · WA DOH, p. 3'],['jan',2,'January 16, 2025 · PBS, p. 2'],['jan',5,'OnSite laboratory IDs, PDF p. 5'],['archive',5,'2016 survey · Figure 1, PDF p. 5']].map(a=>pdf(...a)).join('')}</div>
  <p>Figure 1 accompanies the Nov 2016 survey, published July 21, 2017. The district lists the action plan as updated Feb 7, 2025 and adopted Mar 25, 2025. No later Longfellow result or floor plan was found on the pages checked.</p>
  <div class="stack">${link(sources.program,'District drinking water program')}${link(sources.school,'Longfellow Elementary')}</div>
  <h3>Pasco school map</h3>
  <p>The city lists 31 locations, including a community college. Retest shows 30 K–12 schools. Report availability refers to the linked district index.</p>
  <div class="stack">${link(sources.geo,'City of Pasco · Schools GeoJSON')}${link(sources.districtMap,'School district map · 2025–26')}${link('https://tigerweb.geo.census.gov/','Streets and water · U.S. Census Bureau')}</div>
  <h3>After the headlines</h3>
  <div class="stack">${link('https://www.gao.gov/products/gao-18-382','U.S. GAO · School water after Flint')}${link('https://www.mass.gov/water-smart','MassDEP · Water-Smart and LCCA')}</div>`)
}
function about(){
  modal('Historical demo',`<p>After replacement, Room 9’s drinking fountain tested at 23 parts per billion of lead. Reconstruct how a member of staff could verify the next sample.</p>
  <div class="proof"><b>Why the date matters</b><p>Oct 9, 2024 is the collection date. The district received those results on Nov 15, 2024. The replay starts with that October set and lets you bring in the Jan 16, 2025 retest, received Jan 29.</p>${pdf('plan',1,'Action Plan · p. 1')}</div>
  <p>Confirming an ID match updates your demo only. All service decisions shown come from the district’s published plan. Retest has no live water data.</p>
  ${btn('guide','View demo guide '+i('right'),'','subtle')}`)
}
function guide(){
  modal('Try the Room 9 demo',`<p>Follow one drinking fountain after replacement. No sign-in required.</p>
    <ol><li>Find Longfellow Elementary on the school map or start with Room 9 on the 3D plan.</li>
    <li>Review the 23 ppb result and create a retest task for <b>LFES-028-CDF</b>.</li>
    <li>Try Room 16. The result is below 1 ppb, but the ID belongs to another fountain.</li>
    <li>Choose Room 9. Verify the source row ending in <b>006DW</b>, confirm, then export the CSV.</li></ol>
    <p>Trace samples compares two January sample IDs on the plan. Choosing one only previews the match. Follow the link to check the original document.</p>
    <p>Use Tasks to check all four follow-ups or export the records you confirmed together. Drag the floor switch or press the arrow keys to change floors.</p>
    <p>Drag to rotate. Pinch or scroll to zoom. Use two fingers to pan. Shift + drag pans. On the focused plan, arrows rotate, Shift + arrows pan, + and − zoom, and Home resets the view. Layers opens the 2016 archive and local plan uploads.</p>
    ${btn('point:'+room9.id,(taskFor(room9)?'Return to':'Open')+' Room 9 '+i('arrow'),'','primary')}
    ${taskFor(room9)?btn('reset-task:'+room9.id,'Restart Room 9','','subtle'):''}`)
}

function openTrace(){
  const target=f
  traceSamples(target,taskFor(f),sample=>{
    if(f!==target)return
    const task=taskFor(target)
    dialog.close()
    if(task?.sample){record=false;refresh('stay',true)}
    else save(task?'attach':'create-with-sample',sample)
  })
}
function navigate(dest){
  if(location.hash!=='#'+dest) location.hash=dest
  else if(view!==dest)route()
  else if(dest==='plan')select(room9,false)
}
async function route(){
  const id=++loading
  hideToast()
  if(dialog.open)dialog.close()
  plan?.dispose();plan=null;map?.dispose();map=null
  window.scrollTo(0,0)
  const trace=location.hash==='#trace'
  if(trace){f=room9;historic=false;floor=1;record=false}
  view=location.hash==='#map'?'map':'plan'
  header()
  if(view==='plan'){
    school()
    if(trace)openTrace()
    if(focusAfterMap)moveFocus($('#step')||$('#fixture-title'))
    focusAfterMap=false
    return
  }
  main.innerHTML='<p class="loading">Opening Pasco schools…</p>'
  try{
    const {openMap}=await import('./map.js')
    if(id===loading)map=await openMap(main,()=>select(room9,false),()=>id===loading)
  }catch{
    if(id===loading)main.innerHTML=`<div class="loading">Map files unavailable. ${btn('retry','Retry','','subtle')}${btn('plan','Open Room 9','','primary')}</div>`
  }
}

document.addEventListener('click',async event=>{
  const button=event.target.closest('button[data-action]')
  if(!button)return
  const [action,value]=button.dataset.action.split(':')
  switch(action){
    case 'dismiss':dialog.close();break
    case 'about':view==='map'?sourcesPanel():about();break
    case 'guide':guide();break
    case 'tasks':showQueue(taskFor);break
    case 'batch':download(true);break
    case 'sources':sourcesPanel();break
    case 'plan':case 'map':navigate(action);break
    case 'retry':route();break
    case 'point':select(findFixture(value));break
    case 'floor':
      if(floor!==Number(value)){
        floor=Number(value)
        f=list()[0];record=false;remember();refresh('home')
      }break
    case 'period':
      dialog.close();historic=value==='archive'
      f=list().find(x=>x.room===f?.room)||list()[0]
      record=false;remember();refresh('home');break
    case 'camera':plan.action(value);break
    case 'directory':directory();break
    case 'layers':layers();break
    case 'labels':dialog.close();plan.labels=!plan.labels;plan.draw();break
    case 'close-card':f=null;refresh('home');moveFocus($('.directory'));break
    case 'copy':
      try{await navigator.clipboard.writeText(f.id);receipt('Fixture ID copied')}
      catch{toast('Fixture ID · '+f.id)}break
    case 'location':locationDetail(f);break
    case 'clear-sample':{
      const input=$('.sample-search input',card)
      input.value='';input.oninput();input.focus()
    }break
    case 'bar':case 'test':testDetail(f,value);break
    case 'evidence':evidence(f);break
    case 'trace':openTrace();break
    case 'create':save('create');break
    case 'attach':attach(value,button);break
    case 'detach':save('detach');break
    case 'resume':case 'record':record=action==='record';refresh('stay',true);break
    case 'confirm':if(save('confirm',value))receipt('Sample confirmed · Record ready');break
    case 'export':download();break
    case 'reset-task':resetDialog(value?findFixture(value):f);break
    case 'reset-now':
      dialog.close()
      try{tasks=updateTask(localStorage,value,'reset');select(findFixture(value),false);window.scrollTo(0,0)}
      catch{toast('Could not reset this task.')}break
    case 'upload':
      try{(await import('./upload.js')).upload(findFixture(value))}
      catch{toast('Plan editor unavailable. Try reloading this page.')}break
  }
})
$('#skip').onclick=()=>view==='map'?moveFocus($('#search'),true):f?moveFocus($('#step')||$('#fixture-title'),true):directory()
window.addEventListener('hashchange',route)
window.addEventListener('storage',e=>{
  if(e.key===taskKey||e.key===null){
    try{
      tasks=loadTasks(localStorage);refresh()
      if(dialog.open && dialog.classList.contains('task-panel'))showQueue(taskFor,Number($('.tabs').dataset.active))
    }catch{toast('Could not refresh tasks.')}
  }
})
route()
