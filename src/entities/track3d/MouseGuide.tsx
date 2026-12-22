import { useState, useEffect, type RefObject } from 'react'

export function MouseGuide({host}:{host:RefObject<HTMLDivElement|null>}) {
  const [button,set]=useState('')
  useEffect(()=>{
    const el=host.current!
    let timer:number
    function clear(){window.clearTimeout(timer);set('')}
    function down(e:PointerEvent){
      if(e.pointerType!=='mouse')return
      window.clearTimeout(timer)
      set(['left','wheel','right'][e.button]??'')
    }
    function wheel(){
      window.clearTimeout(timer)
      set('wheel')
      timer=window.setTimeout(clear,420)
    }
    const controller=new AbortController()
    const options={signal:controller.signal,capture:true,passive:true}
    el.addEventListener('pointerdown',down,options)
    el.addEventListener('wheel',wheel,options)
    for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,clear,options)
    window.addEventListener('blur',clear,{signal:controller.signal})
    return ()=>{controller.abort();window.clearTimeout(timer)}
  },[host])
  return <div className="track-hint" data-key={button} aria-hidden="true">
  <svg viewBox="0 0 202 64" width="202" height="64">
    <rect x="81" y="3" width="38" height="58" rx="18" fill="#eff3f6"/>
    <g className="left">
      <path className="key" d="M81 30V21A18 18 0 0 1 99 3H100V30Z"/>
      <path className="leader" d="M57 18H89"/>
      <circle cx="89" cy="18" r="2.6"/>
      <text x="51" y="22" textAnchor="end">Сдвиг</text>
    </g>
    <g className="right">
      <path className="key" d="M119 30V21A18 18 0 0 0 101 3H100V30Z"/>
      <path className="leader" d="M111 18H137"/>
      <circle cx="111" cy="18" r="2.6"/>
      <text x="143" y="22">Поворот</text>
    </g>
    <path d="M81 30H119M100 3V30" stroke="#516578" fill="none" strokeWidth="1.3"/>
    <rect x="81" y="3" width="38" height="58" rx="18" fill="none" stroke="#243d50" strokeWidth="1.8"/>
    <g className="wheel">
      <path className="leader" d="M100 26V38L91 47H67"/>
      <rect x="96" y="13" width="8" height="15" rx="4" stroke="white" strokeWidth="1.5"/>
      <text x="61" y="51" textAnchor="end">Масштаб</text>
    </g>
  </svg>
  <span>Щелчок по детали — в центр</span>
</div>
}
