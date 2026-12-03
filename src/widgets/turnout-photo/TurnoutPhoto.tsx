import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react'
import { FiArrowUpRight, FiX } from 'react-icons/fi'
import { Link } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { photoHeight, photoWidth, turnoutCatalog, turnoutPoints, turnoutProducts, type TurnoutCatalogEntry, type TurnoutPoint } from './turnout-photo-data'
import { useTurnoutPlayback, type TurnoutSelection } from './use-turnout-playback'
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

type SelectPoint = (point: TurnoutPoint, event: MouseEvent<HTMLButtonElement>) => void

function PhotoCaptions({ onSelect }: { onSelect: SelectPoint }) {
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
          <button key={point.name} type="button" className="turnout-photo__caption turnout-photo__caption--linked" style={style} onClick={(event) => onSelect(point, event)}>
            {caption}
          </button>
        )
      })}
    </div>
  )
}

function TurnoutFlag({ selection, viewportRef, headerRef, id, onClose, onDismiss, onInteract }: {
  selection: TurnoutSelection
  viewportRef: RefObject<HTMLDivElement | null>
  headerRef: RefObject<HTMLDivElement | null>
  id: string
  onClose: () => void
  onDismiss: () => void
  onInteract: () => void
}) {
  const layerRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const nameId = useId()
  const { point, mode, focusOnOpen } = selection
  const manual = mode === 'manual'
  const entry = manual ? turnoutCatalog[point.name] : undefined

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const image = viewport?.firstElementChild
    const layer = layerRef.current
    if (!viewport || !image || !layer) return

    // Measure against the visible viewport because the photo can pan on narrow screens.
    const gutter = 12
    const stem = 24
    const updatePosition = () => {
      const { clientWidth, scrollLeft } = viewport
      const x = point.x / photoWidth * image.clientWidth - scrollLeft
      const y = point.y / photoHeight * image.clientHeight
      const above = y - (headerRef.current?.offsetHeight ?? 0) - stem - gutter
      const below = image.clientHeight - y - stem - gutter
      const openBelow = above < (entry ? 188 : 52) && below > above
      const width = Math.min(entry ? 336 : 238, clientWidth - 2 * gutter)
      const left = Math.min(Math.max(x - 10, gutter), clientWidth - width - gutter)
      layer.dataset.direction = openBelow ? 'down' : 'up'
      layer.style.visibility = x < 0 || x > clientWidth ? 'hidden' : 'visible'
      layer.style.setProperty('--flag-x', `${x}px`)
      layer.style.setProperty('--flag-y', `${y}px`)
      layer.style.setProperty('--flag-left', `${left}px`)
      layer.style.setProperty('--flag-width', `${width}px`)
      layer.style.setProperty('--flag-max-height', `${Math.max(52, openBelow ? below : above)}px`)
      layer.style.setProperty('--flag-stem', `${stem}px`)
    }

    const imageX = point.x / photoWidth * image.clientWidth
    const visibleX = imageX - viewport.scrollLeft
    if (!manual && (visibleX < 36 || visibleX > viewport.clientWidth - 36)) {
      viewport.scrollLeft = imageX - viewport.clientWidth / 2
    }
    updatePosition()

    const resize = new ResizeObserver(updatePosition)
    resize.observe(viewport)
    if (headerRef.current) resize.observe(headerRef.current)
    viewport.addEventListener('scroll', updatePosition, { passive: true })
    return () => {
      resize.disconnect()
      viewport.removeEventListener('scroll', updatePosition)
    }
  }, [entry, headerRef, manual, point, viewportRef])

  useEffect(() => {
    if (focusOnOpen) cardRef.current?.focus({ preventScroll: true })
  }, [focusOnOpen])

  useEffect(() => {
    if (!manual) return

    const dismissOutside = (event: Event) => {
      const target = event.target
      if (!(target instanceof Element) || cardRef.current?.contains(target)) return

      const trigger = target.closest('.turnout-photo__point, .turnout-photo__caption--linked')
      if (trigger && viewportRef.current?.contains(trigger)) return
      onDismiss()
    }

    document.addEventListener('click', dismissOutside, true)
    return () => document.removeEventListener('click', dismissOutside, true)
  }, [manual, onDismiss, viewportRef])

  return (
    <div ref={layerRef} className="turnout-photo__flag-layer" data-mode={mode} aria-hidden={!manual || undefined}>
      <span className="turnout-photo__flag-stem" aria-hidden="true" />
      <div className="turnout-photo__flag-position">
        <div
          id={id}
          ref={cardRef}
          className="turnout-photo__flag"
          tabIndex={manual ? -1 : undefined}
          role={manual ? 'region' : undefined}
          aria-labelledby={manual ? nameId : undefined}
          onPointerEnter={manual ? onInteract : undefined}
          onFocusCapture={manual ? (event) => { if (event.currentTarget !== event.target) onInteract() } : undefined}
        >
          <div className="turnout-photo__flag-title">
            <h3 id={nameId}>{point.name}</h3>
            {manual && (
              <button type="button" aria-label="Закрыть подпись" onClick={onClose} className="turnout-photo__flag-close">
                <FiX aria-hidden="true" />
              </button>
            )}
          </div>
          {entry && (
            <div className="turnout-photo__flag-products">
              {entry.note && <p className="mb-2 text-xs text-muted-foreground">{entry.note}</p>}
              <ProductLinks entry={entry} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function TurnoutPhoto() {
  const titleId = useId()
  const figureId = useId()
  const flagId = useId()
  const viewportRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<HTMLButtonElement>(null)
  const [showAll, setShowAll] = useState(false)
  const { selection, select, pause, clearSelection } = useTurnoutPlayback(viewportRef, showAll)

  const selectPoint: SelectPoint = (point, event) => {
    openerRef.current = event.currentTarget
    select(point, event.detail === 0)
  }

  const closeFlag = () => {
    const opener = openerRef.current
    clearSelection()
    opener?.focus({ preventScroll: true })
  }

  useEffect(() => {
    const viewport = viewportRef.current
    if (viewport) viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2
  }, [])

  return (
    <section id="turnout-details" className="turnout-photo bg-white" aria-labelledby={titleId}>
      <figure id={figureId}>
        <div
          className="turnout-photo__scene"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && selection?.mode === 'manual') {
              event.stopPropagation()
              closeFlag()
            }
          }}
        >
          <div ref={headerRef} className="turnout-photo__header">
            <h2 id={titleId} className="turnout-photo__title">Стрелочный перевод в деталях</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="turnout-photo__show-all"
              aria-controls={figureId}
              aria-pressed={showAll}
              onClick={() => {
                clearSelection()
                setShowAll((value) => !value)
              }}
            >
              {showAll ? 'Скрыть все' : 'Показать все'}
            </Button>
          </div>

          <div ref={viewportRef} className="turnout-photo__viewport overflow-x-auto" role="group" aria-label="Интерактивная фотография стрелочного перевода">
            <div className="turnout-photo__image relative min-w-[42rem] sm:min-w-0">
              <img
                src={photo}
                srcSet={`${photoSmall} 836w, ${photo} ${photoWidth}w`}
                sizes="(max-width: 639px) 672px, 100vw"
                width={photoWidth}
                height={photoHeight}
                loading="lazy"
                decoding="async"
                draggable={false}
                alt="Стрелочный перевод с рельсами, тягами и электроприводом на летнем железнодорожном пути"
                className="block h-auto w-full"
              />

              {showAll && <PhotoCaptions onSelect={selectPoint} />}

              {turnoutPoints.map((point) => {
                const active = selection?.point === point
                const expanded = active && selection?.mode === 'manual'
                return (
                  <button
                    key={point.name}
                    type="button"
                    className="turnout-photo__point"
                    style={pointPosition(point)}
                    aria-label={point.name}
                    aria-expanded={expanded}
                    aria-controls={expanded ? flagId : undefined}
                    data-active={active || undefined}
                    onClick={(event) => selectPoint(point, event)}
                  >
                    <span aria-hidden="true" />
                  </button>
                )
              })}
            </div>
          </div>

          {selection && (
            <TurnoutFlag
              key={`${selection.mode}-${selection.point.name}`}
              selection={selection}
              viewportRef={viewportRef}
              headerRef={headerRef}
              id={flagId}
              onClose={closeFlag}
              onDismiss={clearSelection}
              onInteract={pause}
            />
          )}
        </div>

        <figcaption className="px-4 py-2 text-sm text-muted-foreground sm:sr-only">
          Проведите по фото в сторону, чтобы увидеть крайние точки.
        </figcaption>

        {showAll && (
          <ul className="turnout-photo__parts container mx-auto grid gap-2 px-4 py-4 sm:grid-cols-2 xl:hidden" aria-label="Детали стрелочного перевода">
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
    </section>
  )
}
