import { useRef, useState, type ReactNode } from 'react'
import { FiBox, FiDownload, FiMaximize2, FiMinus, FiPlus, FiX, FiArrowUpRight } from 'react-icons/fi'
import { Link } from 'react-router'
import { drawingPath, filePath, hasModel, modelPath } from './library'
import type { Drawing, Sheet } from './types'
import type { ProductSheet } from './bindings'
import './drawings.css'

export function SheetTabs({ labels, index, select }: {
  labels: string[]; index: number; select: (index: number) => void
}) {
  return (
    <div role="group" aria-label="Вид изображения" className="sheet-tabs">
      {labels.map((label, i) => <button key={label} type="button" aria-pressed={i === index}
        onClick={() => select(i)} aria-label={label}>
        {label === 'Фотографии' || label === 'Чертёж с размерами'
          ? <><span className="sm:hidden">{i ? 'Чертёж' : 'Фото'}</span><span className="hidden sm:inline">{label}</span></>
          : label}
      </button>)}
    </div>
  )
}

export function Viewer({ drawing, sheet, children, compact = false }: {
  drawing: Drawing; sheet: Sheet; children?: ReactNode; compact?: boolean
}) {
  const box = useRef<HTMLDialogElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const title = drawing.heading + ' · ' + sheet.label
  const pdf = <a href={filePath(sheet.id, 'pdf')} download={sheet.id + '.pdf'} className="sheet-download">
    <FiDownload aria-hidden />Скачать PDF
  </a>

  function resize(value: number, anchor?: { clientX: number; clientY: number }) {
    const node = area.current!
    const bounds = node.getBoundingClientRect()
    const dx = anchor ? anchor.clientX - bounds.left : node.clientWidth / 2
    const dy = anchor ? anchor.clientY - bounds.top : node.clientHeight / 2
    const picture = node.querySelector('img')!
    const rect = picture.getBoundingClientRect()
    const x = (bounds.left + dx - rect.left) / rect.width
    const y = (bounds.top + dy - rect.top) / rect.height
    setZoom(Math.max(1, Math.min(5,value)))
    requestAnimationFrame(() => {
      const after = picture.getBoundingClientRect()
      node.scrollBy(after.left + x * after.width - bounds.left - dx, after.top + y * after.height - bounds.top - dy)
    })
  }
  function show() {
    setZoom(1)
    box.current?.showModal()
    area.current?.scrollTo(0, 0)
  }

  return <>
    <button className="sheet-canvas" type="button" onClick={show} aria-label={'Увеличить — ' + title}>
      <img width="1120" height="840" src={filePath(sheet.id)} alt={title} />
    </button>
    {children}
    <div className="sheet-tools">
      <button type="button" onClick={show}><FiMaximize2 aria-hidden />Увеличить</button>
      {compact
        ? <Link to={drawingPath(drawing) + (sheet.id !== drawing.slug ? '?vid=' + sheet.id.slice(drawing.slug.length + 1) : '')}>Все размеры <FiArrowUpRight aria-hidden /></Link>
        : <a href={filePath(sheet.id)} download={sheet.id + '.svg'}><FiDownload aria-hidden />SVG</a>}
      {compact && hasModel(drawing) && <Link to={modelPath(drawing, sheet.id)}><FiBox aria-hidden />3D</Link>}
      {pdf}
    </div>
    <dialog ref={box} aria-label={title} className="sheet-reader" onKeyDown={e => {
      if (e.ctrlKey || e.metaKey || !['+','=','-','0'].includes(e.key)) return
      e.preventDefault()
      resize(e.key === '0' ? 1 : zoom + (e.key === '-' ? -.5 : .5))
    }}>
      <div className="sheet-reader-top">
        <b>{title}</b>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Уменьшить" disabled={zoom <= 1} onClick={() => resize(zoom - .5)}><FiMinus /></button>
          <button type="button" aria-label="Исходный масштаб" onClick={() => resize(1)}>{zoom * 100}%</button>
          <button type="button" aria-label="Увеличить масштаб" disabled={zoom >= 5} onClick={() => resize(zoom + .5)}><FiPlus /></button>
        </div>
        {pdf}
        <button type="button" aria-label="Закрыть чертёж" onClick={() => box.current?.close()}><FiX size={24} /></button>
      </div>
      <div ref={area} className="sheet-reader-scroll" tabIndex={0} role="region" aria-label="Просмотр чертежа"
        data-enlarged={zoom > 1} title="Двойной щелчок меняет масштаб. Увеличенный лист можно перемещать."
        onDoubleClick={e => resize(zoom === 1 ? 2.5 : 1,e)}
        onPointerDown={e => {
          if (zoom === 1 || e.button !== 0 || e.pointerType !== 'mouse') return
          const el = e.currentTarget
          drag.current = { x:e.clientX, y:e.clientY, left:el.scrollLeft, top:el.scrollTop }
          el.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e => {
          const start = drag.current
          if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          e.currentTarget.scrollTo(start.left + start.x - e.clientX,start.top + start.y - e.clientY)
        }}
        onLostPointerCapture={() => { drag.current = null }}>
        <div style={{ width: zoom * 100 + '%', minHeight: '100%' }} className="grid place-items-center">
          <img draggable={false} alt={title} src={filePath(sheet.id)} style={{ width: 'min(100%, ' + (zoom * 4 / 3) + ' * (100dvh - min(92px, 30dvh)))' }} />
        </div>
      </div>
    </dialog>
  </>
}

export function ProductGallery({ views, children, thumbnails }: {
  views: ProductSheet[]; children: ReactNode; thumbnails: ReactNode
}) {
  const [index, select] = useState(0)
  const current = views[index - 1]
  const tabs = views.length > 0 && <SheetTabs labels={['Фотографии', ...views.map(v => v.label)]} index={index} select={select} />
  if (!current) return <>{children}{tabs}{thumbnails}</>
  return <>
    <Viewer key={current.sheet.id} drawing={current.drawing} sheet={current.sheet} compact>{tabs}</Viewer>
    {current.hint && <p className="mt-2 text-sm text-muted-foreground">{current.hint}</p>}
  </>
}
