import { railCover } from '@/shared/lib/rail-covers'
import { CompareButton } from './Compare'
import { modelAvailable } from '@/shared/lib/catalog-selection'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiBox, FiSearch } from 'react-icons/fi'
import type { Product } from '@/entities/product/model/types'
import { AddToCartButton } from '@/features/cart/ui/AddToCartButton'
import { formatPrice, getConditionLabel } from '@/shared/lib/catalog-helpers'
import { catalogMass } from '@/shared/lib/catalog-mass'
import { primaryRailPrice } from '@/shared/lib/price-convert'
import { catalogPriceUnit } from '@/shared/lib/catalog-sale'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { productPath } from '@/shared/seo/route-data'
import { craneFastenerNativeSlug } from '@/shared/seo/crane-fastener-draft'
import { Dialog } from '@/shared/ui/Dialog'
import { ProductImage } from '@/shared/ui/ProductImage'
import { ExtraPrices } from '@/shared/ui/ExtraPrices'
import { PriceNote } from '@/shared/ui/PriceNote'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import './catalog-list.css'

const Gallery=lazy(()=>import('@/pages/catalog/ui/ProductGallery').then(m=>({default:m.ProductGallery})))

export function CatalogList({ products, referenceOnly = false }: { products: Product[]; referenceOnly?: boolean }) {
  const [model, setModel] = useState<Product|null>(null)
  const [requestedProduct, setRequestedProduct] = useState<Product | null>(null)
  const [preview, setPreview] = useState<{ src: string; title: string; href: string } | null>(null)
  if (!products.length)
    return (
      <div className="rounded-lg border border-border bg-muted px-6 py-14 text-center">
        <FiSearch
          aria-hidden="true"
          className="mx-auto mb-4 h-8 w-8 text-muted-foreground"
        />
        <h2 className="mb-2 text-2xl font-bold">Ничего не найдено</h2>
        <p className="text-muted-foreground">
          Измените параметры поиска или сбросьте фильтры.
        </p>
      </div>
    )
  return (
    <>
      <table className="catalog-list" aria-label="Товары каталога">
        <thead>
          <tr>
            <th scope="col">Название</th>
            <th scope="col">{referenceOnly ? 'Марка' : 'ГОСТ'}</th>
            <th scope="col">Вес</th>
            <th scope="col">{referenceOnly ? 'Тип крепления' : 'Цена'}</th>
            <th scope="col">
              <span className="sr-only">{referenceOnly ? 'Карточка изделия' : 'Корзина'}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const href = productPath(product)
            if (product.categorySlug === craneFastenerNativeSlug) {
              const brand = product.specs?.find((spec) => spec.id === 'brand')?.value
              const type = product.specs?.find((spec) => spec.id === 'type')?.value
              return (
                <tr key={product.id}>
                  <td className="catalog-list-name">
                    <Link to={href} className="block text-sm font-bold leading-6 break-words transition-colors hover:text-primary xl:text-base">
                      {product.title}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">{product.sku}</p>
                  </td>
                  <td className="catalog-list-gost">
                    {referenceOnly ? <><span className="md:hidden">Марка: </span>{brand}</> : '—'}
                  </td>
                  <td className="catalog-list-weight">
                    <span className="md:hidden">Вес: </span>{catalogMass(product)}
                  </td>
                  <td className="catalog-list-price">
                    <span className="text-sm text-muted-foreground">{referenceOnly ? type : 'Справочная позиция'}</span>
                  </td>
                  <td className="catalog-list-cart">
                    <Link to={href} aria-label={`Открыть карточку: ${product.title}`} className="inline-flex size-10 items-center justify-center rounded-md border border-border text-primary transition-colors hover:border-primary">
                      <FiArrowRight aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              )
            }
            const imageSrc = railCover(product) ?? getImageUrl(product.images[0] ?? '')
            const thumbnail = (
              <ProductImage
                src={railCover(product, true) ?? imageSrc}
                alt={product.title}
                loading="lazy"
                sizes="(min-width: 48rem) 80px, 64px"
                width={88}
                height={88}
                className="h-full w-full object-contain"
                fallbackClassName="h-full w-full rounded-md"
                iconClassName="h-6 w-6"
              />
            )
            const weight = catalogMass(product)
            const railPrice = primaryRailPrice(product)
            const price = railPrice?.price ?? product.price
            const unit = railPrice?.unit ?? catalogPriceUnit(product)
            return (
              <tr key={product.id}>
                <td className="catalog-list-name">
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <div className="relative shrink-0">
                    {imageSrc ? (
                      <button
                        type="button"
                        aria-label={`Увеличить фото: ${product.title}`}
                        aria-haspopup="dialog"
                        onClick={() => setPreview({ src: imageSrc, title: product.title, href })}
                        className="catalog-list-image cursor-zoom-in hover:ring-1 hover:ring-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {thumbnail}
                      </button>
                    ) : (
                      <div className="catalog-list-image">{thumbnail}</div>
                    )}
                    {modelAvailable(product) && <button type="button" onClick={()=>setModel(product)}
                      aria-haspopup="dialog" aria-label={'Открыть 3D-модель '+product.sku}
                      className="absolute -bottom-3 left-1/2 flex w-max min-h-8 whitespace-nowrap -translate-x-1/2 items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2 text-xs font-bold text-orange-800 shadow-xs hover:bg-orange-100">
                      <FiBox aria-hidden className="text-orange-600" size={16}/>3D
                    </button>}
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={href}
                        className="block text-sm font-bold leading-6 break-words transition-colors hover:text-primary xl:text-base"
                      >
                        {product.title}
                      </Link>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span>{product.sku}</span>
                        <span aria-hidden="true">·</span>
                        <span className={product.condition === 'new' ? 'font-medium text-success' : undefined}>
                          {getConditionLabel(product.condition)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${product.stock > 0 ? 'bg-success' : 'bg-muted-foreground'}`}
                          />
                          {product.stock > 0 ? 'В наличии' : 'Под заказ'}
                        </span>
                      </div>
                      <CompareButton product={product}/>
                    </div>
                  </div>
                </td>
                <td className="catalog-list-gost">
                  <span className="md:hidden">ГОСТ: </span>
                  {product.gost || '—'}
                </td>
                <td className="catalog-list-weight">
                  <span className="md:hidden">Вес: </span>
                  {weight}
                </td>
                <td className="catalog-list-price">
                  {price != null && price > 0 && <strong className="block">
                    {railPrice ? 'от ' : ''}{formatPrice(price)} ₽
                  </strong>}
                  {price != null && price > 0 && unit && (
                    <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                      {unit}
                    </span>
                  )}
                  <ExtraPrices product={product} />
                  <PriceNote className="mt-0.5" />
                  <button type="button" onClick={() => setRequestedProduct(product)}
                    aria-label={`Запросить цену и спецификацию: ${product.title}`} aria-haspopup="dialog"
                    className="mt-2 inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-3 py-2 text-sm font-bold text-accent-foreground hover:bg-[#E85E14] md:w-full md:px-1">
                    Запросить цену
                  </button>
                </td>
                <td className="catalog-list-cart">
                  <AddToCartButton product={product} variant="accent" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <Dialog open={!!model} onOpenChange={open=>{if(!open)setModel(null)}} className="max-w-4xl!"
        title={model?.title} footer={model && <Link to={productPath(model)} className="font-bold text-primary">Открыть товар →</Link>}>
        {model && <Suspense fallback={<p>Загрузка модели…</p>}><Gallery product={model} startModel/></Suspense>}
      </Dialog>
      <Dialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null)
        }}
        title={preview?.title}
        className="sm:max-w-4xl"
        footer={preview && (
          <div className="flex justify-end">
            <Link
              to={preview.href}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-accent px-4 py-2 font-semibold text-accent-foreground transition-colors hover:bg-[#E85E14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto"
            >
              Открыть товар
            </Link>
          </div>
        )}
      >
        {preview && (
          <ProductImage
            src={preview.src}
            alt={preview.title}
            sizes="(min-width: 58rem) 53rem, (min-width: 40rem) calc(100vw - 5rem), calc(100vw - 4rem)"
            className="mx-auto block max-h-[60dvh] w-full object-contain"
            fallbackClassName="h-40 rounded-md"
          />
        )}
      </Dialog>
      <RequestFormModal
        key={requestedProduct?.id}
        open={!!requestedProduct}
        onOpenChange={(open) => {
          if (!open) setRequestedProduct(null)
        }}
        productId={requestedProduct?.id}
        title="Запросить цену и спецификацию"
        description={requestedProduct?.title}
      />
    </>
  )
}
