import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FiBox, FiLayers, FiMinus, FiPlus, FiRotateCcw } from 'react-icons/fi'
import type { PutRels } from '../model/raschet'
import type { mount } from './PathScene'

export type SceneOptions = {
  rail: PutRels
  wood: boolean
  used: boolean
  count: number
  spacing: number
  holes: number
  spikes: number
  longPlate?: boolean
}
type Props = {
  options: SceneOptions
  fallback: ReactNode
  pick?: (index: number) => void
  selected?: number
  caption?: string
}
export function PathViewer({ options, fallback, pick, caption, selected }: Props) {
  const element = useRef<HTMLCanvasElement>(null)
  const viewer = useRef<ReturnType<typeof mount> | null>(null)
  const [expanded, expand] = useState(false)
  const [state, set] = useState<'loading' | 'ready' | 'error'>('loading')
  const [flat, showFlat] = useState(false)
  const ready = state === 'ready' && !flat
  const { rail, wood, used, count, spacing, holes, spikes, longPlate } = options
  useEffect(() => {
    const canvas = element.current!
    let alive = true
    const fail = () => {
      if (alive) set('error')
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        import('./PathScene')
          .then(({ mount }) => {
            if (!alive) return
            viewer.current = mount(canvas, (i) => pick?.(i), fail)
            set('ready')
          })
          .catch(fail)
      },
      { rootMargin: '220px' },
    )
    observer.observe(canvas)
    return () => {
      alive = false
      observer.disconnect()
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [pick])
  useEffect(() => {
    if (state === 'ready') {
      viewer.current?.draw({ rail, wood, used, count, spacing, holes, spikes, longPlate })
    }
  }, [state, rail, wood, used, count, spacing, holes, spikes, longPlate])
  useEffect(() => {
    if (ready) viewer.current?.separate(expanded)
  }, [ready, expanded, rail, wood, used, count, spacing, holes, spikes, longPlate])
  useEffect(() => {
    if (ready) viewer.current?.highlight(selected ?? -1)
  }, [ready, selected, rail, wood, used, count, spacing, holes, spikes, longPlate])
  const tool =
    'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 shadow-xs hover:border-accent'
  return (
    <div className="relative min-w-0 overflow-hidden rounded-xl bg-[#f3f5f6] max-[850px]:row-start-1">
      <div className="flex flex-wrap items-center justify-between gap-1 px-3 pt-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <FiBox className="text-orange-600" />
          {rail.replace('R', 'Р')} · {wood ? 'Дерево' : 'Железобетон'}
        </div>
        {state === 'ready' && (
          <div className="flex gap-1">
            {!pick && (
              <button type="button" className={tool} onClick={() => showFlat(!flat)}>
                {flat ? '3D' : 'Схема'}
              </button>
            )}
            {ready && (
              <button
                type="button"
                aria-pressed={expanded}
                className={tool}
                onClick={() => expand(!expanded)}
              >
                <FiLayers />
                {expanded ? 'Собрать' : 'Разобрать'}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="relative">
        {!ready && fallback}
        <canvas
          ref={element}
          aria-label="Интерактивная 3D-модель фрагмента пути"
          className={
            'w-full cursor-grab active:cursor-grabbing ' +
            (ready
              ? 'block h-[clamp(265px,25vw,365px)]'
              : 'pointer-events-none absolute inset-0 h-full opacity-0')
          }
        />
        {ready && (
          <div className="absolute right-2 bottom-2 flex gap-1">
            <button
              type="button"
              className={tool}
              aria-label="Отдалить"
              onClick={() => viewer.current?.zoom(0.8)}
            >
              <FiMinus />
            </button>
            <button
              type="button"
              className={tool}
              aria-label="Приблизить"
              onClick={() => viewer.current?.zoom(1.25)}
            >
              <FiPlus />
            </button>
            <button
              type="button"
              className={tool}
              aria-label="Вернуть исходный ракурс"
              onClick={() => viewer.current?.reset()}
            >
              <FiRotateCcw />
            </button>
          </div>
        )}
      </div>
      <p className="px-4 pb-3 text-xs leading-5 text-slate-600">
        {state === 'error' ? (
          '3D недоступно. Показана схема.'
        ) : state === 'loading' ? (
          'Подготовка 3D…'
        ) : ready ? (
          pick ? (
            'Нажмите на деталь или выберите её из списка.'
          ) : (
            <>
              <span className="max-md:hidden">Сдвиг левой кнопкой, вращение правой. </span>
              <span className="md:hidden">Поверните пальцем, масштабируйте двумя. </span>Фрагмент пути.
            </>
          )
        ) : (
          'Схема участка'
        )}{' '}
        {caption}
      </p>
    </div>
  )
}
