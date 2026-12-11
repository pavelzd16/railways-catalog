import { useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiSearch } from 'react-icons/fi'
import type { Product } from '@/entities/product/model/types'
import { AddToCartButton } from '@/features/cart/ui/AddToCartButton'
import { formatPrice, getConditionLabel } from '@/shared/lib/catalog-helpers'
import { formatSpec, plainText } from '@/shared/lib/plain-text'
import { primaryRailPrice } from '@/shared/lib/price-convert'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { productPath } from '@/shared/seo/route-data'
import { craneFastenerNativeSlug } from '@/shared/seo/crane-fastener-draft'
import { Dialog } from '@/shared/ui/Dialog'
import { ProductImage } from '@/shared/ui/ProductImage'
import { PriceNote } from '@/shared/ui/PriceNote'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import './catalog-list.css'

export function CatalogList({ products, referenceOnly = false }: { products: Product[]; referenceOnly?: boolean }) {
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
              const weight = product.specs?.find((spec) => spec.id === 'weight')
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
                    <span className="md:hidden">Вес: </span>{weight ? formatSpec(weight.value, weight.unit) : '—'}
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
            const imageSrc = getImageUrl(product.images[0] ?? '')
            const thumbnail = (
              <ProductImage
                src={imageSrc}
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
            const weightSpec = product.specs?.find((spec) =>
              /масса|вес|weight/i.test(spec.label),
            )
            const weight = weightSpec
              ? formatSpec(weightSpec.value, weightSpec.unit).replace(
                  /[;.]$/,
                  '',
                )
              : '—'
            const unitSpec = product.specs?.find((spec) =>
              spec.label.toLowerCase().includes('единица'),
            )
            const railPrice = primaryRailPrice(product)
            const price = railPrice?.price ?? product.price
            const unit = railPrice?.unit ?? (unitSpec
              ? `/ ${plainText(unitSpec.value).replace(/[;.]$/, '')}`
              : ''
            )
            return (
              <tr key={product.id}>
                <td className="catalog-list-name">
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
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
                  <button
                    type="button"
                    onClick={() => setRequestedProduct(product)}
                    aria-label={`Запросить цену и спецификацию: ${product.title}`}
                    className="text-left font-bold text-primary hover:underline"
                  >
                    {price
                      ? `${railPrice ? 'от ' : ''}${formatPrice(price)} ₽`
                      : 'По запросу'}
                  </button>
                  {price != null && price > 0 && unit && (
                    <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                      {unit}
                    </span>
                  )}
                  <PriceNote className="mt-0.5" />
                </td>
                <td className="catalog-list-cart">
                  <AddToCartButton product={product} variant="accent" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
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
