import { useState } from 'react'
import { productSheets } from '@/entities/drawings/bindings'
import { filePath } from '@/entities/drawings/library'
import { SheetTabs, Viewer } from '@/entities/drawings/Viewer'
import type { Product } from '@/entities/product/model/types'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { ProductImage } from '@/shared/ui/ProductImage'

export function ProductGallery({ product }: { product: Product }) {
  const { images, title } = product
  const views = productSheets(product)
  const main = views[0]
  const tabs = views.map(v => v.label)
  if (images.length) tabs.unshift('Фотографии')
  const [photo, setPhoto] = useState(0)
  const [view, setView] = useState(0)
  const current = views[images.length ? view - 1 : view]

  return (
    <div className="flex flex-col" role="group" aria-label="Галерея товара">
      {current ? (
        <Viewer key={current.sheet.id} drawing={current.drawing} sheet={current.sheet} compact />
      ) : (
        <div className="mb-4 aspect-4/3 overflow-hidden rounded-xl border border-border bg-white">
          <ProductImage
            src={getImageUrl(images[photo] || images[0] || '')}
            alt={title}
            sizes="(min-width: 1024px) 600px, calc(100vw - 34px)"
            className="h-full w-full object-contain"
            fallbackClassName="h-full w-full"
            iconClassName="h-24 w-24"
          />
        </div>
      )}
      {tabs.length > 1 && <SheetTabs labels={tabs} index={view} select={setView} />}
      {(images.length > 1 || (main && images.length > 0)) && (
        <div role="group" aria-label="Миниатюры" className={main
          ? 'flex flex-wrap items-start gap-1 pb-1 sm:gap-2'
          : 'flex gap-2 overflow-x-auto pb-1'}>
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => { setPhoto(index); setView(0) }}
              aria-pressed={!current && photo === index}
              className={`${main ? 'aspect-square min-w-12 max-w-20 flex-1' : 'size-20 shrink-0'} overflow-hidden rounded-lg border-2 border-transparent bg-white transition-colors hover:border-primary aria-pressed:border-primary`}
            >
              <ProductImage
                src={getImageUrl(image)}
                alt={`${title}, фото ${index + 1}`}
                sizes="80px"
                className="h-full w-full object-contain"
                fallbackClassName="h-full w-full"
                iconClassName="h-8 w-8"
              />
            </button>
          ))}
          {main && (
            <button
              type="button"
              onClick={() => setView(1)}
              aria-pressed={!!current}
              aria-label={`Чертёж — ${main.drawing.heading}`}
              className="flex aspect-square min-w-14 max-w-20 flex-1 flex-col overflow-hidden rounded-lg border-2 border-border bg-white text-xs font-semibold text-primary transition-colors hover:border-primary aria-pressed:border-primary"
            >
              <img src={filePath(main.sheet.id)} alt={`${main.drawing.heading} · ${main.sheet.label}`} className="min-h-0 w-full flex-1 object-contain" />
              <span className="bg-muted py-0.5">Чертёж</span>
            </button>
          )}
        </div>
      )}
      {current?.hint && <p className="mt-2 text-sm text-muted-foreground">{current.hint}</p>}
    </div>
  )
}
