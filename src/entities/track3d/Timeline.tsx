import { useEffect, useRef, useState, memo, type RefObject } from 'react'
import { FiPlay, FiPause, FiRepeat } from 'react-icons/fi'
import type { Layout } from './layout.ts'
import type { Viewer } from './TrackScene.ts'

type Props={
  data:Layout
  scene:RefObject<Viewer|null>
  focus:string
  select:(name:string,caption?:string)=>void
}

const Diagram=memo(function Diagram({data,branch}:{data:Layout;branch:boolean}){
  const {p,plan,min,max,rows}=data
  const y=(z:number)=>4+56*(z-min)/(max-min)
  const x=(at:number)=>680*at/p.length
  function line(r:{start:number;end:number;z:(at:number)=>number}){
    return Array.from({length:80},(_,i)=>{
      const at=r.start+i*(r.end-r.start)/79
      return x(at)+','+y(r.z(at))
    }).join(' ')
  }
  const route=plan.paths.find(r=>r.state===Number(branch))
  return <svg viewBox="0 0 680 64" preserveAspectRatio="none" aria-hidden="true">
    {rows.map((r,i)=>{
      const w=Math.min(35,x(data.pitch)*.62)
      return <rect key={i} x={x(r.x)-w/2} y={y(r.z-r.length/2)} width={w} height={y(r.length)-y(0)} rx="1" />
    })}
    {plan.rails.map((r,i)=><polyline key={i} points={line(r)} fill="none" stroke="#435361" strokeWidth="2"/>)}
    {route&&<polyline points={line(route)} fill="none" stroke="#f47420" strokeWidth="3.5"/>}
  </svg>
})

function Turnout({data,scene,focus,select}:Props){
  const [branch,set]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const {p}=data
  useEffect(()=>{
    const viewer=scene.current
    if(!viewer)return
    const el=input.current!
    function sync(){
      const percent=viewer!.host.style.getPropertyValue('--x')||'0%'
      el.value=String(parseFloat(percent)*p.length/100)
      el.parentElement!.style.setProperty('--pin',percent)
    }
    sync()
    viewer.host.addEventListener('focusmove',sync)
    return ()=>viewer.host.removeEventListener('focusmove',sync)
  },[p,scene])
  const symmetric=p.layout==='symmetric',trap=p.layout==='trap'
  const names=trap?['Прижать остряк','Отвести остряк']:symmetric?['Вправо','Влево']:['На боковой путь','На основной путь']
  const moving=p.layout==='crossover'||p.code==='2726.00.000'
  function change(){
    if(focus!=='blade'&&focus!=='all'&&!(focus==='frog'&&moving)){
      select('blade')
      scene.current?.view('blade')
    }
    scene.current?.route(!branch)
    set(!branch)
  }
  return <div className="track-view-caption">
    {p.layout!=='diamond'&&<div className="track-buttons">
      <button type="button" className="track-action" onClick={change}><FiRepeat/>{names[Number(branch)]}</button>
      <span>{trap?(branch?'Прижат':'Отведён'):symmetric?(branch?'Правый путь':'Левый путь'):branch?'Боковой путь':'Основной путь'}</span>
    </div>}
    <div className="track-strip">
      <div><b>Вдоль пути</b><span>Потяните по схеме</span></div>
      <div className="track-map">
        <Diagram data={data} branch={branch}/>
        <input ref={input} aria-label="Положение камеры вдоль пути" type="range" min="0" max={p.length} step=".01"
          onChange={event=>{
            select('inspect','Просмотр вдоль пути')
            scene.current?.view('inspect',false,event.target.valueAsNumber)
          }}/>
      </div>
    </div>
  </div>
}

function Bearers({data,scene,select}:Props){
  const {rows,steps,concrete,solo}=data
  const count=rows.length
  const [steel,showSteel]=useState(false)
  const [progress,setProgress]=useState(count)
  const [running,run]=useState(false)
  const limit=steel?steps.length:count
  const done=progress>=limit
  const position=useRef(count)
  const frame=useRef(0)
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[])
  useEffect(()=>{
    const host=scene.current?.host
    function pause(){
      cancelAnimationFrame(frame.current)
      run(false)
    }
    function reset(){
      pause()
      if(position.current>=limit)return
      position.current=limit
      setProgress(limit)
      scene.current?.progress(steel,limit,false)
    }
    host?.addEventListener('manual',pause)
    host?.addEventListener('preset',reset)
    return ()=>{
      host?.removeEventListener('manual',pause)
      host?.removeEventListener('preset',reset)
    }
  },[scene,steel,limit])
  function draw(isSteel:boolean,t:number,playing:boolean){
    const viewer=scene.current!
    position.current=t
    setProgress(t)
    viewer.progress(isSteel,t,playing)
    if(isSteel){
      select('install',t>=steps.length?'Рельсы уложены':steps[Math.floor(t)])
      viewer.view('install',false,t)
    }else{
      const n=Math.min(count,Math.floor(t)+(playing?1:0))
      const size=n?rows[n-1].length.toLocaleString('ru-RU',{minimumFractionDigits:2}):''
      select('follow',n?(solo?'Брус':'Брус № '+n)+' · '+size+' м':'Начало укладки')
      viewer.view('follow',false,t*data.pitch)
    }
  }
  function play(isSteel:boolean,from:number){
    const end=isSteel?steps.length:count
    const duration=isSteel?2030:solo?1550:Math.min(450,Math.max(108,13600/count))
    let previous=performance.now()
    run(true)
    draw(isSteel,from,true)
    function tick(now:number){
      const t=Math.min(end,position.current+Math.min(190,Math.max(0,now-previous))/duration)
      previous=now
      if(t<end){
        draw(isSteel,t,true)
        frame.current=requestAnimationFrame(tick)
      }else{
        position.current=end
        setProgress(end)
        run(false)
        scene.current?.progress(isSteel,end,false)
        scene.current?.view('wood')
        select('wood',isSteel?'Рельсы уложены':solo?'Брус уложен':'Брусья уложены')
      }
    }
    frame.current=requestAnimationFrame(tick)
  }
  function toggle(){
    cancelAnimationFrame(frame.current)
    if(running){
      run(false)
      if(!steel)draw(false,Math.floor(position.current),false)
    }else play(steel,done?0:position.current)
  }
  function rails(){
    cancelAnimationFrame(frame.current)
    showSteel(!steel)
    if(!steel)play(true,0)
    else{
      run(false)
      setProgress(count)
      position.current=count
      scene.current?.progress(false,count,false)
      scene.current?.view('wood')
      select('wood')
    }
  }
  const n=Math.floor(progress)
  return <div className="track-view-caption">
    <div className="track-buttons">
      <button type="button" className="track-action" onClick={toggle}>
        {running?<FiPause/>:<FiPlay/>}{running?'Пауза':!done?'Продолжить':steel?'Повторить':solo?'Уложить брус':'Уложить брусья'}
      </button>
      <button type="button" disabled={!steel&&!done} aria-pressed={steel} onClick={rails}>{steel?'Убрать рельсы':'Уложить рельсы'}</button>
    </div>
    <div className="track-strip">
      <div><b>{steel?'Шаг '+Math.min(n+1,limit)+' из '+limit:concrete?'Пример · '+n+' из '+count:'Уложено '+n+' из '+count}</b><span>Перемотка</span></div>
      <div className="track-map" style={{'--pin':100*progress/limit+'%'} as React.CSSProperties}>
        <svg viewBox="0 0 680 64" preserveAspectRatio="none" aria-hidden="true">
          {steel?steps.map((s,i)=><rect key={s} x={680*i/limit+2} y={24} height={16} rx="2" width={680/limit-4}
            fill={i<n?'#425a6c':i===n?'#ff9b60':'#d7dfe4'}/>):rows.map((r,i)=>{
              const scale=54/(data.max-data.min)
              const w=Math.min(32,430/count)
              return <rect key={i} x={680*(i+.5)/count-w/2} width={w} rx="1" height={r.length*scale}
                y={5+(r.z-r.length/2-data.min)*scale} fill={i<n?(concrete?'#77828c':'#83593e'):'#d7dfe4'}/>
            })}
        </svg>
        <input aria-label={steel?'Ход укладки рельсов':'Ход укладки брусьев'} type="range" min={0} max={limit}
          step={steel ? .01:1} value={progress} onChange={e=>{
            cancelAnimationFrame(frame.current)
            run(false)
            draw(steel,e.target.valueAsNumber,false)
          }}/>
      </div>
    </div>
  </div>
}

export function Timeline(props:Props){
  return props.data.isKit?<Bearers {...props}/>:<Turnout {...props}/>
}
