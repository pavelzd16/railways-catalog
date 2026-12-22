import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { FiInfo, FiMaximize2, FiMinimize2, FiMinus, FiPlus, FiRotateCcw } from 'react-icons/fi'
import { ModelWatermark } from '../../shared/ui/ModelWatermark.tsx'
import { bearerDesign } from './bearers.ts'
import { turnoutDesign } from './turnouts.ts'
import { mountTrack } from './TrackScene.ts'
import type { TrackItem } from './types.ts'
import { layout } from './layout.ts'
import { viewpoints } from './views.ts'
import { MouseGuide } from './MouseGuide.tsx'
import { Timeline } from './Timeline.tsx'
import './TrackModel.css'

const turns: Record<string, [number, number]> = {
  ArrowRight: [.2, 0], ArrowLeft: [-.2, 0], ArrowDown: [0, .2], ArrowUp: [0, -.2],
}

export default function TrackModel({ item, logo }: { item: TrackItem; logo?: string }) {
  const design = useMemo(() => item.family === 'turnout' ? turnoutDesign(item) : bearerDesign(item), [item])
  const data = useMemo(()=>layout(item),[item])
  const views = useMemo(()=>viewpoints(data),[data])
  const [selected,set] = useState({item,name:views[0].id,caption:''})
  if(selected.item!==item)set({item,name:views[0].id,caption:''})
  const name = selected.item===item?selected.name:views[0].id
  const caption = (selected.item===item&&selected.caption)||views.find(v=>v.id===name)?.caption
  function select(name:string,caption=''){
    set(prev=>prev.name===name&&prev.item===item&&prev.caption===caption?prev:{name,item,caption})
  }
  function preset(id:string){
    host.current?.dispatchEvent(new Event('preset'))
    select(id)
    scene.current?.view(id)
  }
  function manual(){host.current?.dispatchEvent(new Event('manual'))}
  const [expanded, expand] = useState(false)
  const [failed, fail] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof mountTrack> | null>(null)

  function onError() {
    fail(true)
  }

  useLayoutEffect(() => {
    try {
      scene.current = mountTrack(host.current!, onError)
    } catch {
      queueMicrotask(onError)
    }
    return () => {
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  useLayoutEffect(() => {
    try {
      scene.current?.load(data, views[0].id)
    } catch {
      queueMicrotask(onError)
    }
  }, [data, views])

  useEffect(() => {
    if (!expanded) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') expand(false)
      if (event.key !== 'Tab') return
      const targets = panel.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input,[tabindex="0"]')
      const first = targets[0], last = targets[targets.length - 1]
      if (document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
    document.addEventListener('keydown', keydown)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', keydown)
    }
  }, [expanded])

  const toggleLabel = expanded ? 'Свернуть модель' : 'Развернуть модель'
  const note = data.concrete&&data.isKit?'Количество и длины брусьев на экране приведены для примера. Состав комплекта определяет эпюра проекта.':
    data.solo?'Сечение показано условно. Переводной механизм не показан.':design.note
  return <section className="track-model" aria-label={'3D-модель ' + item.sku}>
    <div ref={panel} className="track-panel" data-expanded={expanded}
      role={expanded ? 'dialog' : undefined} aria-modal={expanded || undefined} aria-label={item.title}>
      <div className="track-selector" role="group" aria-label="Варианты модели">
        {views.map(v=><button type="button" key={v.id} aria-pressed={name===v.id}
          onClick={()=>preset(v.id)}>{v.title}</button>)}
      </div>
      <div className="track-stage">
        <div className="track-bar">
          <strong>{item.sku}</strong><span>{caption}</span>
          <button type="button" title={toggleLabel} aria-label={toggleLabel} onClick={() => expand(!expanded)}>
            {expanded ? <FiMinimize2 /> : <FiMaximize2 />}
          </button>
        </div>
        <div ref={host} className="model-object track-object" role="group" tabIndex={failed ? -1 : 0}
          aria-label="Левая кнопка перемещает, правая поворачивает. Стрелки на клавиатуре поворачивают модель."
          onKeyDown={event => {
            if (turns[event.key]) {
              event.preventDefault()
              manual()
              scene.current?.turn(...turns[event.key])
            }
          }} />
        <div className="track-measure" hidden><span/></div>
        {failed ? <p role="status">Не удалось показать модель. Откройте страницу в браузере с поддержкой WebGL 2 или включите аппаратное ускорение.</p> :
          <ModelWatermark src={logo} />}
        {!failed&&<MouseGuide host={host}/>}
        {!failed && <div className="track-tools" role="group" aria-label="Управление камерой">
          <button type="button" title="Приблизить модель" aria-label="Приблизить модель" onClick={()=>{manual();scene.current?.zoom(.74)}}><FiPlus /></button>
          <button type="button" title="Отдалить модель" aria-label="Отдалить модель" onClick={()=>{manual();scene.current?.zoom(1/.74)}}><FiMinus /></button>
          <button type="button" title="Сбросить ракурс" aria-label="Сбросить ракурс" onClick={()=>{manual();scene.current?.reset()}}><FiRotateCcw /></button>
        </div>}
      </div>
      {!failed&&<Timeline key={item.sku} data={data} scene={scene} focus={name} select={select}/>}
    </div>
    <dl>{design.facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    <p className="track-note"><FiInfo aria-hidden />{note} {data.isKit&&'Рельсы в комплект брусьев не входят. Порядок сборки условный.'} {['TM-0103','TM-0104'].includes(item.sku)&&'Показан пример с Р50.'}</p>
  </section>
}
