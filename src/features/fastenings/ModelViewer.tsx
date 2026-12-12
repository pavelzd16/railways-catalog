import { useEffect, useRef, useState } from 'react'
import {
  FiBox,
  FiTag,
  FiLayers,
  FiMinus,
  FiPlus,
  FiRotateCcw,
  FiMaximize,
  FiMinimize,
  FiArrowLeft,
  FiEye,
  FiEyeOff,
} from 'react-icons/fi'
import { Callouts } from './Callouts'
import { ModelWatermark } from '../../shared/ui/ModelWatermark'
import type { Fastening } from './registry'
import type { Detail } from './composition'
import type { Viewer, Marks } from './assembly'
import { profiles } from './profiles'

interface Props {
  item: Fastening
  detail: Detail
  pick: (key: number) => void
  solo: boolean
  setSolo: (value: boolean) => void
  setAvailable: (value: boolean) => void
}

export function ModelViewer({ item, detail, pick, solo, setSolo, setAvailable }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const mount = useRef<HTMLDivElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const handlePick = useRef(pick)
  const active = useRef(detail.key)
  const motion = useRef(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'static'>('loading')
  const [fraction, setFraction] = useState(0)
  const [labels, setLabels] = useState(true)
  const [marks, setMarks] = useState<Marks | null>(null)
  const [highlight, setHighlight] = useState(true)

  const [full, setFull] = useState(false)
  const [current, setCurrent] = useState(item.slug)
  const ready = status === 'ready'
  useEffect(() => {
    handlePick.current = pick
    active.current = detail.key
  }, [pick, detail.key])

  useEffect(() => {
    const host = mount.current!
    let stop = false
    const fallback = () => {
      if (!stop) setStatus('static')
    }
    const lost = (event: Event) => {
      event.preventDefault()
      fallback()
    }
    host.addEventListener('webglcontextlost', lost, true)
    Promise.all([import('./assembly.js'), profiles()])
      .then(([module, outlines]) => {
        if (stop) return
        viewer.current = module.assembly(
          host,
          outlines,
          (key) => {
            setHighlight(true)
            handlePick.current(key)
          },
          setMarks,
        )
        setStatus('ready')
      })
      .catch(fallback)
    return () => {
      stop = true
      host.removeEventListener('webglcontextlost', lost, true)
      cancelAnimationFrame(motion.current)
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [])
  useEffect(() => {
    setAvailable(ready)
  }, [setAvailable, ready])
  useEffect(() => {
    if (ready) viewer.current?.labels(labels)
  }, [ready, labels])
  if (current !== item.slug) {
    setHighlight(true)
    setFraction(0)
    setCurrent(item.slug)
  }
  useEffect(() => {
    cancelAnimationFrame(motion.current)
    if (!ready) return
    try {
      viewer.current?.show(item.slug, active.current, 0)
    } catch {
      queueMicrotask(() => setStatus('static'))
    }
  }, [item.slug, ready])
  useEffect(() => {
    if (ready && current === item.slug) {
      if (solo) cancelAnimationFrame(motion.current)
      viewer.current?.isolate(solo ? detail.key : false)
      if (!solo) viewer.current?.select(highlight ? detail.key : -1)
    }
  }, [detail.key, current, item.slug, solo, highlight, ready])
  useEffect(() => {
    if (!full) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false)
      if (e.key === 'Tab' && panel.current) {
        const focusable = Array.from(
          panel.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), canvas'),
        )
        const first = focusable[0],
          last = focusable.at(-1)
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last?.focus()
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }
    }
    document.addEventListener('keydown', handle)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', handle)
    }
  }, [full])

  function adjust(next: number) {
    setFraction(next)
    if (ready) viewer.current?.fraction(next / 100)
  }
  function toggle() {
    cancelAnimationFrame(motion.current)
    const start = performance.now(),
      from = fraction,
      to = from > 0 ? 0 : 100
    if (!ready || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      adjust(to)
      return
    }
    const frame = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / 820))
      adjust(Math.round(from + (to - from) * t * t * (3 - 2 * t)))
      if (t < 1) motion.current = requestAnimationFrame(frame)
    }
    motion.current = requestAnimationFrame(frame)
  }
  function back() {
    cancelAnimationFrame(motion.current)
    setSolo(false)
    setHighlight(true)
  }

  const isolated = solo && ready
  return (
    <section
      ref={panel}
      className={'fa-left' + (full ? ' full-mode' : '')}
      role={full ? 'dialog' : 'group'}
      aria-modal={full || undefined}
      aria-label={'Модель ' + item.name}
    >
      <div className="fa-tools">
        <div className="fa-modeltitle">
          <b>{isolated ? detail.name : item.name}</b>
          <span>{isolated ? item.name : item.rail + ' · ' + item.support}</span>
        </div>
        <div className="fa-actions">
          {ready && !isolated && (
            <>
              <button
                className={'fa-marks' + (labels ? ' fa-on' : '')}
                aria-pressed={labels}
                onClick={() => setLabels(!labels)}
              >
                <FiTag />
                Подписи
              </button>
              <button
                className="fa-ico"
                aria-label={highlight ? 'Снять выделение' : 'Выделить деталь'}
                title={highlight ? 'Снять выделение' : 'Выделить деталь'}
                onClick={() => setHighlight(!highlight)}
              >
                {highlight ? <FiEye /> : <FiEyeOff />}
              </button>
            </>
          )}
          <button
            className="fa-ico"
            aria-label={full ? 'Свернуть' : 'На весь экран'}
            title={full ? 'Свернуть' : 'На весь экран'}
            onClick={() => setFull(!full)}
          >
            {full ? <FiMinimize /> : <FiMaximize />}
          </button>
        </div>
      </div>
      <div className="fa-view">
        <div className="fa-mount" ref={mount} hidden={!ready} />
        {!ready && (
          <>
            <img
              className="fa-static"
              src={'/atlas/' + item.slug + (fraction ? '-parts' : '') + '.webp'}
              alt={item.name + (fraction ? ' в разобранном виде' : ' в сборе')}
            />
            <small className="fa-static-text">
              {status === 'loading' ? 'Загрузка модели…' : 'Для вращения нужен WebGL 2'}
            </small>
          </>
        )}
        <ModelWatermark />
        {ready && !isolated && labels && marks && (
          <Callouts
            item={item}
            selected={highlight ? detail.key : -1}
            marks={marks}
            pick={(key) => {
              setHighlight(true)
              pick(key)
            }}
          />
        )}
        {ready && (
          <div className="fa-zooms">
            <button
              className="fa-ico"
              aria-label="Приблизить"
              title="Приблизить"
              onClick={() => viewer.current?.zoom(0.18)}
            >
              <FiPlus />
            </button>
            <button
              className="fa-ico"
              aria-label="Отдалить"
              title="Отдалить"
              onClick={() => viewer.current?.zoom(-0.18)}
            >
              <FiMinus />
            </button>
            <button
              className="fa-ico"
              aria-label="Исходный вид"
              title="Исходный вид"
              onClick={() => viewer.current?.reset()}
            >
              <FiRotateCcw />
            </button>
          </div>
        )}
      </div>
      <div className={'fa-controls' + (isolated ? ' fa-solo' : '')}>
        <div className="fa-pose">
          {isolated ? (
            <button className="fa-night" onClick={back}>
              <FiArrowLeft />К узлу
            </button>
          ) : (
            <button className="fa-night" onClick={toggle} disabled={status === 'loading'}>
              <FiLayers />
              {fraction ? 'Собрать' : 'Разобрать'}
            </button>
          )}
        </div>
        {ready && !isolated && (
          <>
            <input
              aria-label="Степень разборки"
              type="range"
              min="0"
              max="100"
              step="1"
              value={fraction}
              style={{
                background: 'linear-gradient(to right,#f97223 ' + fraction + '%,#dce4ec ' + fraction + '%)',
              }}
              onChange={(e) => {
                cancelAnimationFrame(motion.current)
                adjust(Number(e.target.value))
              }}
            />
            <output>{fraction}%</output>
            <div className="fa-sep" />
            <button className="fa-front" onClick={() => viewer.current?.front()}>
              <FiBox />
              Торец
            </button>
          </>
        )}
      </div>
    </section>
  )
}
