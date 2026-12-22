import { useEffect, useRef, useState } from 'react'
import { FiCamera, FiDownload, FiEye, FiEyeOff, FiMaximize2, FiMinimize2, FiMinus, FiMoon, FiPause, FiPlay, FiPlus, FiRefreshCw, FiSun } from 'react-icons/fi'
import type { Angle, ModelSource, mountScene } from './model-scene'
import type { MainSizes, Rulers } from './explore'
import { ModelWatermark } from '../../shared/ui/ModelWatermark'
import { ModelRulers } from './ModelRulers'
import { createRulerView } from './ruler-layout'
import { saveView } from './snapshot'
import './model.css'

type ModelProps = {
  poster?: string
  logo?: string
  logoLight?: string
  code: string
  src: ModelSource
  file: string
  pdf?: string
  pdfId?: string
  note: string
  parts?: [string, string][]
  guidance?: { focus: string; hints: Record<string, string>; assemblyActions?: { join: string; separate: string } }
  rulers?: Rulers
  sizes?: MainSizes
}

const sizesKey = 'prorels.drawings.dimensions'

export function Model({ rulers, sizes, poster, logo = '/logo-prorels.svg', logoLight = '/logo-prorels-light.svg',
  code, src, file, pdf, pdfId = file, note, parts, guidance }: ModelProps) {
  const host = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const scene = useRef<Awaited<ReturnType<typeof mountScene>> | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [spinning, setSpin] = useState(false)
  const [large, setLarge] = useState(false)
  const [part, setPart] = useState(guidance?.focus ?? '')
  const initialSpread = guidance?.assemblyActions ? 100 : 0
  const [spread, setSpread] = useState(initialSpread)
  const motion = useRef(0)
  const destination = useRef(100 - initialSpread)
  const [playing, setPlaying] = useState(false)
  const [alone, isolate] = useState(false)
  const [dark, setDark] = useState(false)
  const brand = dark ? logoLight : logo
  const [rulerView] = useState(createRulerView)
  const [showSizes, setShowSizes] = useState(() => {
    try { return typeof window === 'undefined' || localStorage.getItem(sizesKey) !== 'off' }
    catch { return true }
  })
  const project = rulers ? rulerView.update : undefined
  const available = sizes?.rail && alone && part !== 'rail' ? undefined : sizes
  const visible = showSizes && status === 'ready' ? available : undefined
  const action = showSizes ? 'Скрыть размеры' : 'Показать размеры, мм'
  const [snapshotError, setError] = useState(false)
  function choose(id: string) {
    setPart(id)
    if (!id) isolate(false)
  }
  function move(value: number) {
    setSpread(value)
    scene.current?.explode(value / 100)
  }
  function stopMotion() {
    cancelAnimationFrame(motion.current)
    setPlaying(false)
  }
  function animate() {
    if (playing) return stopMotion()
    if (spread === 0 || spread === 100) destination.current = 100 - spread
    const target = destination.current
    const start = performance.now()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return move(target)
    setPlaying(true)
    const frame = (now: number) => {
      const t = Math.min(1, (now-start)/Math.max(300, Math.abs(target-spread)*20))
      move(t === 1 ? target : spread + (target-spread)*t*t*(3-2*t))
      if (t < 1) motion.current = requestAnimationFrame(frame)
      else setPlaying(false)
    }
    motion.current = requestAnimationFrame(frame)
  }
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const node = host.current!
    const onError = () => { if (!signal.aborted) setStatus('error') }
    node.addEventListener('webglcontextlost', onError, true)
    import('./model-scene').then(async ({ mountScene }) => {
      if (signal.aborted) return
      const api = await mountScene(node, src, signal, choose, project)
      if (!signal.aborted) {
        if (initialSpread) api.explode(initialSpread / 100)
        scene.current = api
        setStatus('ready')
      }
    }).catch(onError)
    return () => {
      cancelAnimationFrame(motion.current)
      node.removeEventListener('webglcontextlost', onError, true)
      controller.abort()
      scene.current = null
    }
  }, [src, project, initialSpread])
  useEffect(() => { if (status === 'ready') scene.current?.highlight(part, alone) }, [part, alone, status])
  useEffect(() => {
    if (!spinning || !host.current) return
    const observer = new IntersectionObserver(([entry]) => scene.current?.spin(entry.isIntersecting))
    observer.observe(host.current)
    return () => observer.disconnect()
  }, [spinning])
  useEffect(() => {
    if (!large) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLarge(false)
      if (e.key !== 'Tab') return
      const elements = wrap.current?.querySelectorAll<HTMLElement>('a,button:not(:disabled),[tabindex="0"],input')
      if (!elements?.length) return
      const first = elements[0], last = elements[elements.length-1]
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      }
    }
    document.addEventListener('keydown', escape)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', escape)
    }
  }, [large])
  const spin = (on: boolean) => {
    scene.current?.spin(on)
    setSpin(on)
  }
  const view = (angle: Angle) => { spin(false); scene.current?.view(angle) }
  function toggleSizes() {
    setShowSizes(!showSizes)
    try { localStorage.setItem(sizesKey, showSizes ? 'off' : 'on') } catch { /* Только для текущей модели */ }
  }
  async function capture() {
    setError(false)
    stopMotion()
    spin(false)
    const canvas = scene.current?.capture()
    const title = parts?.find(([key]) => key === part)?.[1]
    if (canvas) {
      try { await saveView(canvas, title ? code + ' · ' + title : code, file, dark, visible) }
      catch { setError(true) }
    }
  }
  return <div ref={wrap} className={'model-wrap' + (large ? ' expanded' : '') + (dark ? ' model-dark' : '')}
    role={large ? 'dialog' : undefined} aria-modal={large || undefined} aria-label={large ? code : undefined}>
    <div className="model-stage" data-measured={rulers ? true : undefined}>
      <div className="model-object" role="group" tabIndex={0} aria-label={'3D-модель ' + code + '. Поворот стрелками, масштаб плюс и минус'}
        ref={host} onPointerDown={() => spin(false)} onKeyDown={e => {
          if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0'].includes(e.key)) return
          e.preventDefault()
          spin(false)
          if (e.key === '0') view('iso')
          else if (['+','=','-'].includes(e.key)) scene.current?.zoom(e.key === '-' ? .8 : 1.25)
          else scene.current?.turn(e.key === 'ArrowLeft' ? -.16 : e.key === 'ArrowRight' ? .16 : 0,
            e.key === 'ArrowUp' ? -.16 : e.key === 'ArrowDown' ? .16 : 0)
        }} />
      {status !== 'ready' && poster && <img className="model-poster" src={poster} alt={code} />}
      <ModelWatermark src={brand} />
      {visible && rulers && <ModelRulers ruler={rulers} view={rulerView} />}
      <div className="model-label"><img width="112" height="25" alt="#ПроРельс" src={brand} /> {code}</div>
      {status === 'ready' && available && <button type="button" className="model-measure"
        aria-label={action} title={action} aria-pressed={showSizes} onClick={toggleSizes}>
        {showSizes ? <FiEyeOff aria-hidden /> : <FiEye aria-hidden />}<span>{showSizes ? 'Скрыть размеры' : 'Показать размеры'}</span>
      </button>}
      <button type="button" className="model-theme" title="Сменить фон" aria-label="Тёмный фон" aria-pressed={dark}
        onClick={() => setDark(!dark)}>{dark ? <FiSun /> : <FiMoon />}</button>
      <button type="button" className="model-enlarge" onClick={() => setLarge(!large)}
        aria-label={large ? 'Свернуть модель' : 'Развернуть модель'}>{large ? <FiMinimize2 /> : <FiMaximize2 />}</button>
      {status !== 'ready' && <p role="status" className="model-status">{status === 'loading' ? 'Загрузка модели…'
        : 'Не удалось открыть 3D. Проверьте поддержку WebGL 2 или вернитесь к чертежу.'}</p>}
      {status === 'ready' && <div className="model-nav">
        <button type="button" onClick={() => spin(!spinning)} aria-label={spinning ? 'Остановить вращение' : 'Вращать модель'} aria-pressed={spinning}>{spinning ? <FiPause /> : <FiPlay />}</button>
        <button type="button" onClick={() => view('front')}>{guidance?.assemblyActions ? 'С торца' : 'Спереди'}</button>
        <button type="button" onClick={() => view('top')}>Сверху</button>
        <button type="button" onClick={() => view('side')}>Сбоку</button>
        <button type="button" onClick={() => view('iso')} aria-label="Исходный ракурс"><FiRefreshCw /></button>
      </div>}
      {status === 'ready' && <div className="model-zoom">
        <button type="button" onClick={() => scene.current?.zoom(1.25)} aria-label="Приблизить модель"><FiPlus /></button>
        <button type="button" onClick={() => scene.current?.zoom(.8)} aria-label="Отдалить модель"><FiMinus /></button>
      </div>}
    </div>
    {visible && <div className="model-sizes">
      {visible.rail && <strong>{visible.rail}</strong>}
      <dl aria-label="Основные размеры в миллиметрах">
        {visible.rows.map(([name, value]) => <div key={name}>
          <dt>{name}</dt>
          <dd>{value}{!value.startsWith('М') && <small> мм</small>}</dd>
        </div>)}
      </dl>
    </div>}
    {parts && status === 'ready' && <div className="model-parts">
      {guidance && !alone && <button className="model-animate" type="button" onClick={animate}>
        {playing ? <FiPause aria-hidden /> : <FiPlay aria-hidden />}
        {playing ? 'Пауза' : spread === 100 ? (guidance.assemblyActions?.join ?? 'Собрать')
          : spread ? 'Продолжить' : (guidance.assemblyActions?.separate ?? 'Разобрать')}
      </button>}
      {!alone && <label>В сборе <input type="range" min="0" max="100" aria-label="Раздвинуть детали" value={spread}
        onChange={e => { stopMotion(); destination.current = 100 - initialSpread; move(+e.target.value) }} /> По деталям</label>}
      {guidance && <div className="model-explain" aria-live="polite">
        {part && <strong>{parts.find(([id]) => id === part)?.[1]} · </strong>}
        {guidance.hints[part] ?? note}
      </div>}
      {parts.map(([id, name], i) => <button key={id} type="button" aria-pressed={part === id}
        onClick={() => choose(part === id ? '' : id)}>{i+1}. {name}</button>)}
      {part && <button className="model-solo" type="button" onClick={() => { stopMotion(); isolate(!alone) }}>
        <FiEye aria-hidden />{alone ? 'Показать узел' : 'Только выбранное'}
      </button>}
    </div>}
    <div className="sheet-tools">
      <span className="model-tip">Потяните, чтобы повернуть</span>
      {status === 'ready' && <button type="button" title="Сохранить ракурс" onClick={capture}><FiCamera aria-hidden />PNG</button>}
      {typeof src === 'string' && <a href={src} download={file + '.glb'}><FiDownload aria-hidden />GLB</a>}
      {pdf && <a href={pdf} download={pdfId + '.pdf'} className="sheet-download"><FiDownload aria-hidden />PDF</a>}
    </div>
    {snapshotError && <p role="alert">Сохранить снимок не удалось. Попробуйте ещё раз.</p>}
    {!guidance && <p className="model-note">{note}</p>}
  </div>
}
