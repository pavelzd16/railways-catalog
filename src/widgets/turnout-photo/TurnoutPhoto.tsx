import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { FiArrowUpRight } from 'react-icons/fi'
import { Link } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { photoHeight, photoWidth, turnoutCatalog, turnoutPoints, turnoutProducts, type TurnoutCatalogEntry, type TurnoutPoint } from './turnout-photo-data'
import './turnout-photo.css'

const photo = '/photo/strelochnyy-perevod.webp'
const photoSmall = '/photo/strelochnyy-perevod-836.webp'
const labelInset = 20
const leaderLength = 13

function pointPosition(point: TurnoutPoint): CSSProperties {
  return { left: `${point.x / photoWidth * 100}%`, top: `${point.y / photoHeight * 100}%` }
}

function labelPosition(point: TurnoutPoint): CSSProperties {
  return {
    [point.side]: `${labelInset / photoWidth * 100}%`,
    top: `${point.labelY / photoHeight * 100}%`,
    width: `${point.labelWidth / photoWidth * 100}%`,
  }
}

function leaderPath(point: TurnoutPoint) {
  const leftEnd = labelInset + point.labelWidth
  const from = point.side === 'left' ? leftEnd : photoWidth - leftEnd
  const bend = from + (point.side === 'left' ? leaderLength : -leaderLength)
  return `M ${from} ${point.labelY} H ${bend} L ${point.x} ${point.y}`
}

function ProductLinks({ entry }: { entry: TurnoutCatalogEntry }) {
  return (
    <ul className="space-y-2">
      {entry.skus.map((sku) => (
        <li key={sku}>
          <Link to={turnoutProducts[sku].href} className="flex items-start gap-2 rounded-lg border border-border p-3 text-sm text-primary hover:border-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <span className="flex-1">
              {turnoutProducts[sku].title}
              <span className="mt-1 block text-xs text-muted-foreground">{sku}</span>
            </span>
            <FiArrowUpRight className="mt-0.5 shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function PhotoCaptions({ onSelect }: { onSelect: (point: TurnoutPoint) => void }) {
  return (
    <div className="turnout-photo__captions absolute inset-0 hidden pointer-events-none xl:block">
      <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${photoWidth} ${photoHeight}`} aria-hidden="true">
        {turnoutPoints.map((point) => (
          <g key={point.name}>
            <path d={leaderPath(point)} stroke="#16222d" strokeWidth={3.5} />
            <path d={leaderPath(point)} stroke="#ffbe91" strokeWidth={1.4} />
          </g>
        ))}
      </svg>

      {turnoutPoints.map((point) => {
        const entry = turnoutCatalog[point.name]
        const style = labelPosition(point)
        if (!entry) {
          return <span key={point.name} className="turnout-photo__caption" style={style}>{point.name}</span>
        }

        const caption = <><FiArrowUpRight aria-hidden="true" />{point.name}</>
        if (entry.skus.length === 1) {
          return (
            <Link key={point.name} className="turnout-photo__caption turnout-photo__caption--linked" style={style} to={turnoutProducts[entry.skus[0]].href}>
              {caption}
            </Link>
          )
        }

        return (
          <button key={point.name} type="button" className="turnout-photo__caption turnout-photo__caption--linked" style={style} aria-haspopup="dialog" onClick={() => onSelect(point)}>
            {caption}
          </button>
        )
      })}
    </div>
  )
}

export function TurnoutPhoto() {
  const titleId = useId()
  const figureId = useId()
  const viewportRef = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<TurnoutPoint | null>(null)
  const [showAll, setShowAll] = useState(false)
  const selectedCatalog = selected ? turnoutCatalog[selected.name] : undefined

  useEffect(() => {
    const viewport = viewportRef.current
    if (viewport) viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2
  }, [])

  return (
    <section className="border-t border-border bg-white py-10 md:py-14" aria-labelledby={titleId}>
      <div className="container mx-auto px-6 xl:px-8">
        <div className="mx-auto max-w-[84rem]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id={titleId} className="section-title">Стрелочный перевод в деталях</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto min-w-36 whitespace-nowrap"
              aria-controls={figureId}
              aria-pressed={showAll}
              onClick={() => setShowAll((value) => !value)}
            >
              {showAll ? 'Скрыть все' : 'Показать все'}
            </Button>
          </div>

          <figure id={figureId}>
            <div ref={viewportRef} className="turnout-photo__viewport overflow-x-auto rounded-xl border border-border" role="group" aria-label="Интерактивная фотография стрелочного перевода">
              <div className="turnout-photo__image relative min-w-[42rem] sm:min-w-0">
                <img
                  src={photo}
                  srcSet={`${photoSmall} 836w, ${photo} ${photoWidth}w`}
                  sizes="(max-width: 719px) 672px, (max-width: 1408px) calc(100vw - 3rem), 1344px"
                  width={photoWidth}
                  height={photoHeight}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  alt="Стрелочный перевод с рельсами, тягами и электроприводом на летнем железнодорожном пути"
                  className="block h-auto w-full"
                />

                {showAll && <PhotoCaptions onSelect={setSelected} />}

                {turnoutPoints.map((point) => (
                  <button
                    key={point.name}
                    type="button"
                    className="turnout-photo__point"
                    style={pointPosition(point)}
                    aria-label={point.name}
                    aria-haspopup="dialog"
                    onClick={() => setSelected(point)}
                  >
                    <span aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            <figcaption className="mt-2 text-sm text-muted-foreground sm:sr-only">
              Нажмите на точку, чтобы открыть деталь. На узком экране фото можно прокрутить вбок.
            </figcaption>

            {showAll && (
              <ul className="turnout-photo__parts mt-5 grid gap-2 sm:grid-cols-2 xl:hidden" aria-label="Детали стрелочного перевода">
                {turnoutPoints.map((point) => {
                  const entry = turnoutCatalog[point.name]
                  return (
                    <li key={point.name} className="min-w-0 rounded-lg border border-border bg-card p-3">
                      <p className="text-sm font-semibold">{point.name}</p>
                      {entry && <div className="mt-2"><ProductLinks entry={entry} /></div>}
                    </li>
                  )
                })}
              </ul>
            )}
          </figure>

          <Dialog
            open={selected !== null}
            onOpenChange={(open) => { if (!open) setSelected(null) }}
            title={selected?.name}
            description={selectedCatalog?.note}
          >
            {selectedCatalog && <ProductLinks entry={selectedCatalog} />}
          </Dialog>
        </div>
      </div>
    </section>
  )
}
