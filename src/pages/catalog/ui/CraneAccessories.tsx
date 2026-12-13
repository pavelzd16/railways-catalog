import { FiArrowUp, FiArrowUpRight } from 'react-icons/fi'
import { Link } from 'react-router'
import type { ProductDetailed } from '@/entities/product/api/product.api'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { ProductImage } from '@/shared/ui/ProductImage'
import { craneAccessories } from '../model/crane-accessories'
import { ElasticPicker } from './crane-accessories/ElasticPicker'
import { SelectionButton } from './crane-accessories/SelectionButton'

type ProductProps = { product: ProductDetailed }
type SelectionProps = ProductProps & { selected: string[]; onChange: (next: string[]) => void }

function toggle(selected: string[], line: string) {
  return selected.includes(line) ? selected.filter(value => value !== line) : [...selected, line]
}

export function CraneVariants({ product }: ProductProps) {
  const offer = craneAccessories(product)
  if (!offer) return null
  return (
    <div id="variants" role="group" aria-label="Позиция в каталоге" className="mt-4.5 scroll-mt-24">
      <div className="grid grid-cols-[1fr_1.15fr] gap-2.5">
        {offer.variants.map(item => (
          <Link key={item.sku} to={item.href} aria-current={item.sku === product.sku ? 'page' : undefined}
            className="group relative rounded-[9px] border border-border p-2 text-[13px] hover:border-accent aria-[current=page]:border-accent aria-[current=page]:bg-orange-50/70 sm:px-3 sm:py-2 sm:pr-9 sm:text-[15px] print:aria-[current=page]:block print:hidden">
            <span className="block font-semibold">{item.name}</span>
            <span className="block text-[13px] text-muted-foreground">{item.sku}</span>
            <span aria-hidden className="absolute right-2 bottom-3 size-3 rounded-full border border-slate-300 bg-white group-aria-[current=page]:border-4 group-aria-[current=page]:border-accent sm:top-1/2 sm:right-3 sm:size-3.5 sm:-translate-y-1/2" />
          </Link>
        ))}
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {offer.variants[1].sku === product.sku
          ? 'Длину рельса и схему отверстий согласуем при заказе.'
          : 'Длину рельса и наличие отверстий уточним при заказе.'}
      </p>
    </div>
  )
}

const tile = 'flex min-w-0 items-center justify-between gap-1 border-border px-2 py-1 has-[[aria-pressed=true]]:bg-emerald-50 @min-[430px]:flex-col @min-[430px]:items-start @min-[430px]:rounded-[10px] @min-[430px]:border @min-[430px]:bg-muted @min-[430px]:px-2.5 @min-[430px]:pt-2.5 @min-[430px]:pb-1.5 @min-[430px]:has-[[aria-pressed=true]]:border-emerald-300 @min-[430px]:has-[[aria-pressed=true]]:bg-emerald-50'

export function CraneClamps({ product, selected, onChange }: SelectionProps) {
  const offer = craneAccessories(product)
  if (!offer) return null
  return (
    <section id="clamps" aria-labelledby="clamp-title" className="@container mt-5 scroll-mt-24 border-t border-border pt-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
        <h2 id="clamp-title" className="font-bold tracking-tight @min-[430px]:text-[19px]">Прижимы для {offer.code}</h2>
        <a href={offer.weldedPath} target="_blank" rel="noopener" className="inline-flex min-h-8 items-center gap-1 text-[13px] font-medium text-primary hover:underline">
          Все приварные <FiArrowUpRight aria-hidden />
        </a>
      </div>
      <div className="grid divide-y divide-border rounded-[10px] border border-border @min-[430px]:grid-cols-3 @min-[430px]:gap-2.5 @min-[430px]:divide-y-0 @min-[430px]:border-0">
        {offer.clamps.map(item => {
          const line = item.title + ' (' + item.sku + ')'
          return (
            <div key={item.sku} className={tile}>
              <a href={item.href} target="_blank" rel="noopener" aria-label={item.title + ', ' + item.sku}
                className="flex min-h-11 flex-1 flex-col justify-center hover:underline @min-[430px]:flex-auto">
                <span className="flex items-center gap-1 text-sm font-semibold">{item.name}<FiArrowUpRight aria-hidden className="shrink-0 text-primary" /></span>
                <span className="mt-0.5 text-xs text-muted-foreground">{item.hint}</span>
              </a>
              <SelectionButton compact label={item.name + ' в заявке'} active={selected.includes(line)} onClick={() => onChange(toggle(selected, line))} />
            </div>
          )
        })}
        <div className={tile}>
          <ElasticPicker code={offer.code} selected={selected} onChange={onChange} />
        </div>
      </div>
    </section>
  )
}

export { hasCraneJoints } from '../model/crane-accessories'

export function CraneJoints({ product, selected, onChange }: SelectionProps) {
  const offer = craneAccessories(product)
  if (!offer?.joints.length) return null
  return <>
    <h2 className="text-xl font-bold sm:text-2xl">Стыки и накладки для {offer.code}</h2>
    <p className="mt-2 text-sm text-muted-foreground sm:text-base">Отметьте нужные позиции. Проверим их по проекту и рассчитаем отдельно.</p>
    <div className="mt-5 grid gap-4 md:grid-cols-2 md:gap-6">
      {offer.joints.map(item => {
        const line = item.name + ' (' + item.sku + ')'
        return (
          <article key={item.sku} className="grid grid-cols-[30%_1fr] items-center gap-x-3 rounded-xl border border-border p-3 sm:px-5 md:gap-x-5 md:py-5">
            <ProductImage src={getImageUrl(item.image)} sizes="(min-width: 1440px) 190px, (min-width: 768px) 14vw, 26vw"
              loading="lazy" alt={item.name} className="row-span-3 aspect-square w-full object-contain" fallbackClassName="row-span-3 aspect-square w-full" />
            <span className="text-[13px] text-muted-foreground">{item.sku}</span>
            <h3 className="mt-1 mb-3 font-semibold sm:text-lg">
              <a href={item.href} target="_blank" rel="noopener" className="hover:underline">
                {item.name} <FiArrowUpRight aria-hidden className="inline text-primary" />
              </a>
            </h3>
            <div>
              <SelectionButton label={item.name + ' в заявке'} active={selected.includes(line)} onClick={() => onChange(toggle(selected, line))} />
            </div>
          </article>
        )
      })}
    </div>
    <a href="#clamps" className="mt-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline print:hidden">
      К выбору прижимов <FiArrowUp aria-hidden />
    </a>
  </>
}
