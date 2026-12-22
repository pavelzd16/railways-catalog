import { useRef, useState, type KeyboardEvent } from 'react'
import { FiChevronLeft, FiChevronRight, FiMaximize2 } from 'react-icons/fi'
import { rt62Profile } from '@/shared/lib/rail-covers'
import { getConditionLabel } from '@/shared/lib/catalog-helpers'
import { Dialog } from '@/shared/ui/Dialog'
import { ProductImage } from '@/shared/ui/ProductImage'
import { UploadImg } from '@/shared/ui/UploadImg'
import type { Product } from '@/entities/product/model/types'

const circle = 'absolute flex size-9 items-center justify-center rounded-full bg-white shadow-sm hover:text-primary sm:size-10 print:hidden'
const regular = 'aspect-[1.48] rounded-[12px] border border-border sm:aspect-[1.63] sm:rounded-[16px] min-[781px]:aspect-[1.73] min-[781px]:min-h-[280px] min-[781px]:grow'
const enlarged = 'h-[min(74dvh,840px)]'

type FrameProps = {
  images: string[]
  index: number
  setIndex: (next: number) => void
  product: Product
}

function Frame({ images, index, setIndex, product, expand }: FrameProps & { expand?: () => void }) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const [failed, setFailed] = useState('')
  const src = images[index]
  const profileView = (product.sku === 'TM-0746' || product.sku === 'TM-0933' || rt62Profile(product)) && src?.startsWith('/rail-covers/')
  const available = !!src && failed !== src
  const multiple = images.length > 1
  const move = (step: number) => setIndex((index + step + images.length) % images.length)

  return (
    <div
      className={'relative w-full touch-pan-y touch-pinch-zoom overflow-hidden bg-[#f6f5f3] select-none ' + (expand ? regular : enlarged)}
      onTouchStart={event => {
        swiped.current = false
        const touch = event.touches[0]
        start.current = multiple && event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
      }}
      onTouchCancel={() => { start.current = null }}
      onTouchEnd={event => {
        const point = start.current
        start.current = null
        if (!point || event.touches.length) return
        const touch = event.changedTouches[0]
        const dx = touch.clientX - point.x
        if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(touch.clientY - point.y)) return
        swiped.current = true
        move(dx < 0 ? 1 : -1)
      }}
      onClickCapture={event => {
        if (swiped.current && event.detail) event.stopPropagation()
        swiped.current = false
      }}
      onPointerDown={() => { swiped.current = false }}
    >
      {available ? (
        <UploadImg
          key={src}
          src={src}
          alt={product.title + (multiple ? ', фото ' + (index + 1) : '')}
          draggable={false}
          sizes={expand ? '(min-width: 1500px) 610px, (min-width: 781px) 41vw, (min-width: 650px) 610px, 94vw' : '(min-width: 1232px) 1200px, calc(100vw - 32px)'}
          onFailed={() => setFailed(src)}
          className={'absolute inset-0 h-full w-full object-contain' + (profileView ? ' bg-white pb-7 sm:pb-8' : '')}
        />
      ) : (
        <div className="absolute inset-0" role="img" aria-label="Фото недоступно">
          <ProductImage src={undefined} sizes="100vw" fallbackClassName="h-full w-full" iconClassName="size-20" />
        </div>
      )}
      {expand && <>
        <span className="absolute top-2.5 left-2.5 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold shadow-xs sm:top-4 sm:left-4 sm:text-[13px]">
          {getConditionLabel(product.condition)}
        </span>
        {available && (
          <button type="button" aria-label="Увеличить изображение" aria-haspopup="dialog" className="absolute inset-0 cursor-zoom-in" onClick={expand}>
            <span className={circle + ' top-2 right-2 sm:top-4 sm:right-4'}><FiMaximize2 aria-hidden size={18} /></span>
          </button>
        )}
      </>}
      {multiple && (
        <div role="group" aria-label="Перелистывание фотографий" className="print:hidden">
          <button type="button" aria-label="Предыдущее фото" onClick={() => move(-1)} className={circle + ' top-1/2 left-2 -translate-y-1/2 sm:left-4'}>
            <FiChevronLeft aria-hidden size={20} />
          </button>
          <button type="button" aria-label="Следующее фото" onClick={() => move(1)} className={circle + ' top-1/2 right-2 -translate-y-1/2 sm:right-4'}>
            <FiChevronRight aria-hidden size={20} />
          </button>
          <div className="absolute bottom-1.5 left-1/2 flex max-w-[95%] -translate-x-1/2 overflow-x-auto rounded-full bg-white px-1 shadow-sm sm:bottom-3">
            {images.map((image, i) => (
              <button type="button" key={image} aria-label={'Фото ' + (i + 1)} aria-pressed={i === index}
                className="group grid size-6 shrink-0 place-items-center" onClick={() => setIndex(i)}>
                <span className="size-[7px] rounded-full bg-slate-400 group-hover:bg-primary group-aria-pressed:w-[18px] group-aria-pressed:bg-accent" />
              </button>
            ))}
          </div>
          <span role="status" className="sr-only">Фото {index + 1} из {images.length}</span>
        </div>
      )}
    </div>
  )
}

export function PhotoViewer(props: FrameProps) {
  const [large, setLarge] = useState(false)
  const count = props.images.length
  function navigate(event: KeyboardEvent) {
    if (count < 2 || event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    props.setIndex((props.index + (event.key === 'ArrowLeft' ? -1 : 1) + count) % count)
  }

  // События клавиатуры из портала Dialog тоже проходят через этот контейнер.
  return (
    <div className="flex flex-col min-[781px]:grow" onKeyDown={navigate}>
      <Frame {...props} expand={() => setLarge(true)} />
      <Dialog open={large} onOpenChange={setLarge} title={props.product.title}
        className="max-w-[1200px] rounded-[16px] [&>div:last-child]:p-0">
        <Frame {...props} />
      </Dialog>
    </div>
  )
}
