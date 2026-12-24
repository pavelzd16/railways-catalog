import { formatPrice } from '@/shared/lib/catalog-helpers'

export function VatNote() {
  return <span className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-muted-foreground">с НДС 22%</span>
}

export function ProductPrice({ price, unit }: { price: number; unit: string }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className="text-2xl font-bold text-primary sm:text-3xl">от {formatPrice(price)} ₽</span>
      <span className="inline-flex flex-wrap items-baseline gap-x-3 text-sm text-muted-foreground">
        <span>{unit}</span>
        <VatNote />
      </span>
    </span>
  )
}
