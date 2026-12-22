import { FiMessageSquare, FiPrinter } from 'react-icons/fi'
import { Link } from 'react-router'
import type { ProductDetailed } from '@/entities/product/api/product.api'
import { getProductBreadcrumbs } from '@/shared/lib/catalog-helpers'
import { isR65Offer, isR65Rail, R65_OFFERS, R65_PATH } from '@/shared/lib/r65-offers'
import { productPath } from '@/shared/seo/route-data'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'

export function ProductHeading({ product, reference }: { product: ProductDetailed; reference: boolean }) {
  const breadcrumbs = getProductBreadcrumbs(product, product.category?.name || 'Все', product.subcategory?.name)
  return (
    <>
      <div className="product-breadcrumbs print:hidden">
        <Breadcrumbs items={breadcrumbs} />
        <p className="max-[780px]:hidden">Информация, представленная на сайте, не является публичной офертой</p>
      </div>
      <div className="product-heading">
        <h1>{product.title}</h1>
        {!reference && product.sku && <span>Арт. {product.sku}</span>}
        <div className="flex flex-wrap items-center gap-x-5 text-sm sm:ml-auto print:hidden">
          <a href="#comments" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline">
            <FiMessageSquare aria-hidden /><span className="max-[780px]:sr-only">Оставить комментарий</span>
          </a>
          <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 hover:text-primary">
            <FiPrinter aria-hidden /><span className="max-[780px]:sr-only">Распечатать</span>
          </button>
        </div>
      </div>
    </>
  )
}

export function R65Variants({ product }: { product: ProductDetailed }) {
  if (!isR65Rail(product)) return null
  return (
    <div className="mt-4">
      {isR65Offer(product.slug) && (
        <nav aria-label="Состояние рельса Р65">
          <p className="mb-3 text-sm font-semibold">Выберите состояние</p>
          <div className="flex flex-wrap gap-2">
            {R65_OFFERS.map(offer => (
              <Link key={offer.slug} to={productPath(offer)} aria-current={offer.slug === product.slug ? 'page' : undefined}
                className="rounded-lg border border-border px-4 py-3 text-sm font-semibold hover:border-primary aria-[current=page]:border-accent aria-[current=page]:bg-accent/5">
                {offer.label}
              </Link>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">У каждого варианта своя цена и наличие. Выбранное состояние будет указано в заявке.</p>
        </nav>
      )}
      <Link to={R65_PATH + '?sku=' + encodeURIComponent(product.sku)}
        className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
        Сравнить все Р65 и рассчитать партию →
      </Link>
    </div>
  )
}
