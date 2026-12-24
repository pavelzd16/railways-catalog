import type { Product } from '@/entities/product/model/types'
import { extraPrices, showSaleTerms } from '@/shared/lib/catalog-sale'
import { formatPrice } from '@/shared/lib/catalog-helpers'
import { VatNote } from './ProductPrice'

export function ExtraPrices({ product }: { product: Product }) {
  if (!product.price || !showSaleTerms(product)) return null
  return (
    <>
      <span className="block"><VatNote /></span>
      {extraPrices(product).map(option => (
        <span key={option.key} className="mt-1 block text-xs font-medium text-muted-foreground">
          {formatPrice(option.price)} ₽ {option.unit}
        </span>
      ))}
    </>
  )
}
