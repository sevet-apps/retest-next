import {$, $$, reduced, clamp} from './ui.js'

export function bindAppearance(render) {
  const root=document.documentElement
  const toggle=$('[data-action="theme"]')
  const meta=$('meta[name="theme-color"]')
  let night=root.dataset.theme==='night'
  let active, wave
  function state(){
    toggle.setAttribute('aria-pressed',String(night))
    toggle.title=night?'Switch to day mode':'Switch to night mode'
    root.dataset.theme=night?'night':'day'
    meta.content=night?'#17181b':'#f8f4ee'
  }
  state()
  function apply(){
    state()
    render()
  }
  function stop(){
    wave?.cancel()
    active?.skipTransition()
    active=wave=null
  }
  toggle.addEventListener('click',event=>{
    stop()
    night=!night
    try { localStorage.setItem('retest.next.theme',night?'night':'day') } catch {}
    if(!document.startViewTransition||reduced())return apply()

    const rect=toggle.getBoundingClientRect()
    const x=event.detail?event.clientX:rect.left+rect.width/2
    const y=event.detail?event.clientY:rect.top+rect.height/2
    const r=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+1
    const circle=d=>'circle('+d+'px at '+x+'px '+y+'px)'
    const transition=active=document.startViewTransition(apply)
    transition.ready.then(()=>{
      if(active!==transition)return
      wave=root.animate({clipPath:[circle(0),circle(r)]},{
        duration:690,easing:'cubic-bezier(.44,.07,.18,1)',
        pseudoElement:'::view-transition-new(root)'
      })
    }).catch(()=>{}) // A second click or a navigation can skip this snapshot.
    transition.finished.finally(()=>{
      if(active===transition)active=wave=null
    }).catch(()=>state())
  })
  window.addEventListener('storage',e=>{
    if(e.key==='retest.next.theme' || e.key===null){
      stop()
      night=e.newValue==='night'
      apply()
    }
  })
}

// Keep native toggle buttons. A drag previews selection without changing
// floors or filtering rows until release. A tap never generates two commands.
export function segment(group) {
  const buttons=$$('button',group)
  const selected=()=>buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
  const end=buttons.length-1
  group.style.setProperty('--count',buttons.length)
  let pointer,start,from,dragged=false,discardClick=false
  const select=n=>{
    const button=buttons[n]
    button.focus({preventScroll:true})
    if(n!==selected())button.click()
  }
  group.addEventListener('keydown',e=>{
    const index=buttons.indexOf(e.target)
    const move={ArrowRight:(index+1)%buttons.length,ArrowLeft:(index+end)%buttons.length,Home:0,End:end}
    if(index>=0&&Object.hasOwn(move,e.key)){
      e.preventDefault()
      select(move[e.key])
    }
  })
  group.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return
    pointer=e.pointerId
    start=e.clientX
    from=selected()
    discardClick=dragged=false
    const target=e.target.closest('button')
    if(target)target.setPointerCapture(pointer)
  })
  const pos=x=>clamp((x-group.getBoundingClientRect().left-4)/((group.clientWidth-8)/buttons.length)-.5,0,end)
  group.addEventListener('pointermove',e=>{
    if(pointer!==e.pointerId||(!dragged&&Math.abs(e.clientX-start)<4))return
    dragged=true
    const x=pos(e.clientX)
    group.classList.add('moving')
    group.style.setProperty('--x',x)
    group.style.setProperty('--stretch',reduced()?1:1+Math.abs(Math.sin(x*Math.PI))*.11)
    buttons.forEach((b,n)=>b.classList.toggle('over',n===Math.round(x)))
  })
  const release=e=>{
    if(pointer!==e.pointerId)return
    pointer=null
    if(!dragged)return
    dragged=false
    group.classList.remove('moving')
    buttons.forEach(b=>b.classList.remove('over'))
    group.style.removeProperty('--x')
    group.style.removeProperty('--stretch')
    discardClick=true
    if(e.type==='pointerup'){
      const to=Math.round(pos(e.clientX))
      if(to!==from)select(to)
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])group.addEventListener(name,release)
  group.addEventListener('click',e=>{
    if(discardClick&&e.detail){
      e.preventDefault()
      e.stopImmediatePropagation()
      discardClick=false
    }
  },true)
}

// Only the fill moves. The text never scales or shifts with the thumb.
export function markSegment(group,index) {
  const buttons=$$('button',group)
  const old=buttons.findIndex(b=>b.classList.contains('on'))
  for(const [n,b] of buttons.entries()){
    b.classList.toggle('on',n===index)
    b.setAttribute('aria-pressed',String(n===index))
  }
  if(old>=0&&old!==index&&!reduced()){
    group.elastic?.cancel()
    group.elastic=group.animate([{scale:'1 1'},{scale:'1.13 .94',offset:.27},{scale:'.98 1.02',offset:.73},{scale:'1 1'}],
      {duration:395,easing:'ease-out',pseudoElement:'::before'})
  }
}
