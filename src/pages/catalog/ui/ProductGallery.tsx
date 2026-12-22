import { lazy, Suspense, useState, useSyncExternalStore } from 'react'
import { FiBox, FiImage, FiPenTool } from 'react-icons/fi'
import { galleryImages, gallerySheets, type GallerySheet } from '@/entities/drawings/railReferences'
import { modelAvailable } from '@/shared/lib/catalog-selection'
import { SheetTabs, Viewer } from '@/entities/drawings/Viewer'
import type { Product } from '@/entities/product/model/types'
import { trackItem } from '@/entities/track3d/catalog'
import type { TrackItem } from '@/entities/track3d/types'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { rt62Profile } from '@/shared/lib/rail-covers'
import { PhotoViewer } from './product-media/PhotoViewer'

const ProductModel = lazy(() => import('./product-media/ProductModel').catch(() => ({
  default: () => <p role="status">Не удалось загрузить модель. Откройте чертёж или обновите страницу.</p>,
})))

const ProfileModel = lazy(() => import('./product-media/ProfileModel').catch(() => ({
  default: () => <p role="status">Не удалось загрузить модель. Вернитесь к фото или обновите страницу.</p>,
})))

const TrackModel = lazy(() => import('@/entities/track3d/TrackModel').catch(() => ({
  default: () => <p role="status">Не удалось загрузить 3D-модель. Обновите страницу.</p>,
})))

const loading = <p role="status" className="grid min-h-80 place-items-center">Загрузка модели…</p>
const subscribe = () => () => {}

function TrackPreview({ item }: { item: TrackItem }) {
  // Без фотографий 3D становится первым видом. SSR не должен запускать ленивый импорт.
  const ready = useSyncExternalStore(subscribe, () => true, () => false)
  return ready ? <TrackModel item={item} /> : loading
}

const modes = [
  { id: 'photo', label: 'Фото', Icon: FiImage },
  { id: 'drawing', label: 'Чертёж', Icon: FiPenTool },
  { id: 'model', label: '3D-модель', Icon: FiBox },
] as const

function Drawings({ views, index, select }: {
  views: GallerySheet[]
  index: number
  select: (next: number) => void
}) {
  const { drawing, sheet, hint, reference } = views[index]
  return (
    <div className="flex min-w-0 flex-col [&_.sheet-canvas]:mb-0!">
      {views.length > 1 && <SheetTabs labels={views.map(view => view.label)} index={index} select={select} />}
      <Viewer key={sheet.id} drawing={drawing} sheet={sheet} reference={reference} compact />
      {hint && <p className="mt-2 text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function ProductDrawingPreview({ product }: { product: Product }) {
  const views = gallerySheets(product)
  const [index, setIndex] = useState(0)
  if (!views.length) return null
  return (
    <div role="group" aria-label="Чертёж товара">
      <Drawings views={views} index={index} select={setIndex} />
    </div>
  )
}

export function ProductGallery({ product, startModel=false }: { product: Product; startModel?:boolean }) {
  const views = gallerySheets(product)
  const images = [...new Set(galleryImages(product, views[0]).map(getImageUrl).filter(Boolean))]
  const [photo, setPhoto] = useState(0)
  const [index, setIndex] = useState(0)
  const track = trackItem(product)
  const [mode, setMode] = useState<typeof modes[number]['id']>(
    startModel && modelAvailable(product) ? 'model' : images.length ? 'photo' : views.length ? 'drawing' : track ? 'model' : 'photo',
  )
  const view = views[index]
  const profile = rt62Profile(product)
  const available = modes.filter(({ id }) => {
    if (id === 'photo') return images.length > 0
    if (id === 'drawing') return !!view
    return modelAvailable(product, view)
  })

  return (
    <div className="flex min-w-0 flex-col min-[781px]:grow" role="group" aria-label="Галерея товара">
      {mode === 'photo' && <PhotoViewer product={product} images={images} index={photo} setIndex={setPhoto} />}
      {mode === 'drawing' && <Drawings views={views} index={index} select={setIndex} />}
      {mode === 'model' && (
        <Suspense fallback={loading}>
          {track ? <TrackPreview item={track} /> : profile ? <ProfileModel sku={profile} /> : <ProductModel view={view} />}
        </Suspense>
      )}
      {available.length > 1 && (
        <div className="max-[780px]:order-first max-[780px]:mb-2 flex gap-1.5 min-[781px]:mt-3.5 sm:gap-2.5 print:hidden" role="group" aria-label="Вид товара">
          {available.map(({ id, label, Icon }) => (
            <button type="button" key={id} onClick={() => setMode(id)} aria-label={label} aria-pressed={mode === id}
              className="flex min-h-11 flex-1 flex-row items-center justify-center gap-1 rounded-lg border border-border text-xs font-semibold hover:border-accent aria-pressed:border-accent aria-pressed:bg-orange-50/70 aria-pressed:text-primary min-[500px]:min-h-11 min-[500px]:flex-row min-[500px]:gap-2 min-[500px]:text-sm">
              <Icon aria-hidden size={17} />{label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
