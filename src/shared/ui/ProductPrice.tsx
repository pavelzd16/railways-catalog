import { formatPrice } from '@/shared/lib/catalog-helpers'

export function PriceWithVat({ amount, className }: { amount: string; className: string }) {
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-1">
      <span className={className}>{amount}</span>
      <span className="whitespace-nowrap text-sm font-medium text-emerald-700">с НДС 22%</span>
    </span>
  )
}

export function ProductPrice({ price, unit }: { price: number; unit: string }) {
  return (
    <>
      <PriceWithVat amount={`от ${formatPrice(price)} ₽`} className="text-2xl font-bold text-primary sm:text-3xl" />
      <span className="text-sm text-muted-foreground">{unit}</span>
    </>
  )
}
