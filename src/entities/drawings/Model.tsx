import { useEffect, useRef, useState } from 'react'
import { FiDownload, FiMaximize2, FiMinimize2, FiMinus, FiPause, FiPlay, FiPlus, FiRefreshCw } from 'react-icons/fi'
import type { Angle, mountScene } from './model-scene'
import './model.css'

type ModelProps = {
  logo?: string
  code: string
  src: string
  file: string
  pdf: string
  note: string
  parts?: [string, string][]
}

export function Model({ logo = '/logo-prorels.svg', code, src, file, pdf, note, parts }: ModelProps) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<Awaited<ReturnType<typeof mountScene>> | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [spinning, setSpin] = useState(false)
  const [large, setLarge] = useState(false)
  const [part, setPart] = useState('')
  const [spread, setSpread] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const node = host.current!
    const onError = () => { if (!signal.aborted) setStatus('error') }
    node.addEventListener('webglcontextlost', onError, true)
    import('./model-scene').then(async ({ mountScene }) => {
      if (signal.aborted) return
      const api = await mountScene(node, src, signal, setPart)
      if (!signal.aborted) {
        scene.current = api
        setStatus('ready')
      }
    }).catch(onError)
    return () => {
      node.removeEventListener('webglcontextlost', onError, true)
      controller.abort()
      scene.current = null
    }
  }, [src])
  useEffect(() => { scene.current?.highlight(part) }, [part])
  useEffect(() => {
    if (!large) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setLarge(false) }
    document.addEventListener('keydown', escape)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', escape)
    }
  }, [large])
  const spin = (on: boolean) => { scene.current?.spin(on); setSpin(on) }
  const view = (angle: Angle) => { spin(false); scene.current?.view(angle) }
  return <div className={'model-wrap' + (large ? ' expanded' : '')}>
    <div className="model-stage">
      <div className="model-object" role="img" aria-label={'3D-модель ' + code} ref={host} onPointerDown={() => spin(false)} />
      <div className="model-label"><img width="112" height="25" alt="#ПроРельс" src={logo} /> {code}</div>
      <button type="button" className="model-enlarge" onClick={() => setLarge(!large)}
        aria-label={large ? 'Свернуть модель' : 'Развернуть модель'}>{large ? <FiMinimize2 /> : <FiMaximize2 />}</button>
      {status !== 'ready' && <p role="status" className="model-status">{status === 'loading' ? 'Загрузка модели…'
        : 'Не удалось открыть 3D. Проверьте поддержку WebGL 2 или откройте чертёж в PDF.'}</p>}
      {status === 'ready' && <div className="model-nav">
        <button type="button" onClick={() => spin(!spinning)} aria-label={spinning ? 'Остановить вращение' : 'Вращать модель'} aria-pressed={spinning}>{spinning ? <FiPause /> : <FiPlay />}</button>
        <button type="button" onClick={() => view('front')}>Спереди</button>
        <button type="button" onClick={() => view('top')}>Сверху</button>
        <button type="button" onClick={() => view('side')}>Сбоку</button>
        <button type="button" onClick={() => view('iso')} aria-label="Исходный ракурс"><FiRefreshCw /></button>
      </div>}
      {status === 'ready' && <div className="model-zoom">
        <button type="button" onClick={() => scene.current?.zoom(1.25)} aria-label="Приблизить модель"><FiPlus /></button>
        <button type="button" onClick={() => scene.current?.zoom(.8)} aria-label="Отдалить модель"><FiMinus /></button>
      </div>}
    </div>
    {parts && status === 'ready' && <div className="model-parts">
      <label>В сборе <input type="range" min="0" max="100" aria-label="Раздвинуть детали" value={spread}
        onChange={e => { setSpread(+e.target.value); scene.current?.explode(+e.target.value / 100) }} /> По деталям</label>
      {parts.map(([id, name], i) => <button key={id} type="button" aria-pressed={part === id}
        onClick={() => setPart(part === id ? '' : id)}>{i+1}. {name}</button>)}
    </div>}
    <div className="sheet-tools">
      <span className="model-tip">Потяните, чтобы повернуть</span>
      <a href={src} download={file + '.glb'}><FiDownload aria-hidden />GLB</a>
      <a href={pdf} download={file + '.pdf'} className="sheet-download"><FiDownload aria-hidden />PDF</a>
    </div>
    <p className="model-note">{note}</p>
  </div>
}
