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
  const [zoom, setZoom] = useState(1)
  const title = drawing.heading + ' · ' + sheet.label
  const pdf = <a href={filePath(sheet.id, 'pdf')} download={sheet.id + '.pdf'} className="sheet-download">
    <FiDownload aria-hidden />Скачать PDF
  </a>

  function resize(value: number) {
    const node = area.current!
    const x = (node.scrollLeft + node.clientWidth / 2) / node.scrollWidth
    const y = (node.scrollTop + node.clientHeight / 2) / node.scrollHeight
    setZoom(value)
    requestAnimationFrame(() => {
      node.scrollTo(node.scrollWidth * x - node.clientWidth / 2, node.scrollHeight * y - node.clientHeight / 2)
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
        ? <Link to={drawingPath(drawing) + (sheet.id.endsWith('-podoshva') ? '?vid=podoshva' : '')}>Все размеры <FiArrowUpRight aria-hidden /></Link>
        : <a href={filePath(sheet.id)} download={sheet.id + '.svg'}><FiDownload aria-hidden />SVG</a>}
      {compact && hasModel(drawing) && <Link to={modelPath(drawing, sheet.id)}><FiBox aria-hidden />3D</Link>}
      {pdf}
    </div>
    <dialog ref={box} aria-label={title} className="sheet-reader">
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
      <div ref={area} className="sheet-reader-scroll" tabIndex={0} role="region" aria-label="Просмотр чертежа">
        <div style={{ width: zoom * 100 + '%', minHeight: '100%' }} className="grid place-items-center">
          <img alt={title} src={filePath(sheet.id)} style={{ width: 'min(100%, ' + (zoom * 4 / 3) + ' * (100dvh - min(92px, 30dvh)))' }} />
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
