import { Link } from 'react-router'
import { FiArrowUpRight } from 'react-icons/fi'
import { calculatorDrawing } from './bindings'
import { drawingPath, libraryPath, preview } from './library'
import type { Drawing } from './types'

export function DrawingLink({ drawing }: { drawing: Drawing }) {
  return (
    <Link to={drawingPath(drawing)} className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-white px-3 py-2.5 text-foreground hover:border-primary hover:text-primary">
      <img loading="lazy" src={preview(drawing)} alt={drawing.subtitle + ' · ' + drawing.code} className="h-14 w-16 shrink-0 object-contain" />
      <span className="min-w-0 flex-1">
        <b className="block text-sm leading-5">{drawing.kind} {drawing.code}</b>
        <span className="text-xs text-muted-foreground">{drawing.standard}</span>
      </span>
      <FiArrowUpRight className="shrink-0 text-primary" aria-hidden />
    </Link>
  )
}

export function RelatedDrawings({ title, items }: { title: string; items: Drawing[] }) {
  if (!items.length) return null
  return (
    <section aria-label={title} className="mt-9">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{title}</h2>
        <Link to={libraryPath} className="text-sm font-bold text-primary hover:underline">Все чертежи →</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{items.map(d => <DrawingLink key={d.slug} drawing={d} />)}</div>
    </section>
  )
}

export function CalculatorDrawing({ id }: { id: string }) {
  const drawing = calculatorDrawing(id)
  if (!drawing) return null
  return (
    <Link to={drawingPath(drawing)} target="_blank" rel="noopener" className="flex items-center gap-4 rounded-lg border border-border bg-white p-3 hover:border-primary">
      <img src={preview(drawing)} loading="lazy" alt={drawing.subtitle + ' · ' + drawing.code} className="h-20 w-20 shrink-0 object-contain" />
      <span className="flex-1 text-sm"><b className="block text-primary">{drawing.heading}</b>
        {drawing.family ? 'Размеры профиля' : drawing.subtitle} · {drawing.standard}
      </span>
      <FiArrowUpRight aria-label="В новой вкладке" className="shrink-0 text-primary" />
    </Link>
  )
}
