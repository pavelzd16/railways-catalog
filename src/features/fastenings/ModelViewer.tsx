import { useEffect, useRef, useState } from 'react'
import {
  FiBox,
  FiChevronLeft,
  FiChevronRight,
  FiEye,
  FiEyeOff,
  FiMaximize,
  FiMinimize,
  FiMinus,
  FiPlus,
  FiRotateCcw,
} from 'react-icons/fi'
import type { Fastening } from './registry'
import type { Detail } from './composition'
import type { Viewer } from './assembly'
import { profiles } from './profiles'

interface Props {
  item: Fastening
  detail: Detail
  pick: (key: number) => void
  move: (step: number) => void
}

export function ModelViewer({ item, detail, pick, move }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const mount = useRef<HTMLDivElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const handlePick = useRef(pick)
  const active = useRef(detail.key)
  const motion = useRef(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'static'>('loading')
  const [fraction, setFraction] = useState(0)
  const [solo, setSolo] = useState(false)
  const [highlight, setHighlight] = useState(true)
  const [zoom, setZoom] = useState(100)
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
          (z) => setZoom(Math.round(z * 100)),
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
  if (current !== item.slug) {
    setSolo(false)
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
          panel.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, canvas'),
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
  function focus(value: boolean) {
    cancelAnimationFrame(motion.current)
    setSolo(value)
    setHighlight(true)
  }
  return (
    <div
      ref={panel}
      className={'fa-model' + (full ? ' full-mode' : '')}
      role={full ? 'dialog' : 'group'}
      aria-modal={full || undefined}
      aria-label={'Модель ' + item.name}
    >
      <div className="fa-tools">
        <strong>
          <FiBox /> {item.name}
          {ready && !solo && <small>Вращайте модель и нажимайте на детали</small>}
        </strong>
        <div>
          {ready && (
            <>
              <button type="button" className="fa-front" onClick={() => viewer.current?.front()}>
                Торец
              </button>
              <button
                type="button"
                title="Уменьшить"
                aria-label="Уменьшить"
                disabled={zoom <= 70}
                onClick={() => viewer.current?.zoom(-0.2)}
              >
                <FiMinus />
              </button>
              <button
                type="button"
                title="Исходный ракурс"
                aria-label="Исходный ракурс"
                onClick={() => viewer.current?.reset()}
              >
                <FiRotateCcw />
                <span>{zoom}%</span>
              </button>
              <button
                type="button"
                title="Увеличить"
                aria-label="Увеличить"
                disabled={zoom >= 280}
                onClick={() => viewer.current?.zoom(0.2)}
              >
                <FiPlus />
              </button>
              {!solo && (
                <button
                  type="button"
                  aria-label={highlight ? 'Снять выделение' : 'Выделить деталь'}
                  title={highlight ? 'Снять выделение' : 'Выделить деталь'}
                  onClick={() => setHighlight(!highlight)}
                >
                  {highlight ? <FiEye /> : <FiEyeOff />}
                </button>
              )}
            </>
          )}
          <button
            type="button"
            aria-label={full ? 'Свернуть' : 'На весь экран'}
            title={full ? 'Свернуть' : 'На весь экран'}
            onClick={() => setFull(!full)}
          >
            {full ? <FiMinimize /> : <FiMaximize />}
          </button>
        </div>
      </div>
      <div className="fa-canvas" ref={mount} hidden={!ready} />
      {!ready && (
        <img
          className="fa-still"
          src={'/atlas/' + item.slug + (fraction ? '-parts' : '') + '.webp'}
          alt={item.name + (fraction ? ' в разобранном виде' : ' в сборе')}
        />
      )}
      <div className="fa-caption">
        {ready ? (
          <>
            <button aria-label="Предыдущая деталь" onClick={() => move(-1)}>
              <FiChevronLeft />
            </button>
            <b>{detail.name}</b>
            <button aria-label="Следующая деталь" onClick={() => move(1)}>
              <FiChevronRight />
            </button>
            {!solo && (
              <button className="fa-solo" onClick={() => focus(true)}>
                Крупно
              </button>
            )}
          </>
        ) : (
          <span>
            {status === 'loading'
              ? 'Загрузка модели…'
              : 'Статическая иллюстрация · для вращения нужен WebGL 2'}
          </span>
        )}
      </div>
      <div className="fa-explode">
        {solo && ready ? (
          <button onClick={() => focus(false)}>Вернуться к узлу</button>
        ) : (
          <>
            <button onClick={toggle} disabled={status === 'loading'}>
              {fraction ? 'Собрать' : 'Разобрать'}
            </button>
            {ready && (
              <>
                <input
                  aria-label="Степень разборки"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={fraction}
                  onChange={(e) => {
                    cancelAnimationFrame(motion.current)
                    adjust(Number(e.target.value))
                  }}
                />
                <output>{fraction}%</output>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
