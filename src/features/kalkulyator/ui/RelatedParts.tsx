import { useState } from 'react'
import { Link } from 'react-router'
import { FiArrowUpRight } from 'react-icons/fi'
import { productPath } from '@/shared/seo/route-data'
import type { Product } from '@/entities/product/model/types'
import { combinations, part } from '../model/sets'

export function RelatedParts({ product }: { product: Product }) {
  const options = combinations(product)
  const [index, select] = useState(0)
  const current = options[index]
  if (!current) return null
  return (
    <section className="my-8 rounded-2xl border border-border p-4 sm:p-6 print:hidden">
      <h2 className="section-title">С этим товаром применяют</h2>
      <div className="my-4 flex flex-wrap gap-2">
        {options.map((set, i) => (
          <button
            type="button"
            className="min-h-11 rounded-lg border border-border px-3 text-sm font-bold aria-pressed:border-accent aria-pressed:bg-orange-50 aria-pressed:text-primary"
            key={i}
            aria-pressed={i === index}
            onClick={() => select(i)}
          >
            {set.rail.replace('R', 'Р')} · {set.wood ? 'Деревянные шпалы' : 'Шпалы Ш1-1 и КБ'}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {current.items.map((id) => (
          <Link
            className="flex items-center justify-between gap-2 rounded-lg bg-muted p-4 text-sm font-bold hover:text-primary"
            key={id}
            to={productPath(part(id))}
          >
            <span>
              <span className="mb-1 block text-xs font-normal text-muted-foreground">{id}</span>
              {part(id).title}
            </span>
            <FiArrowUpRight className="shrink-0 text-primary" />
          </Link>
        ))}
        <Link
          to={
            '/calculator?rail=' +
            current.rail +
            '&base=' +
            (current.wood ? 'wood' : 'concrete') +
            (product.sku === 'TM-0083' ? '&joint=2' : '')
          }
          className="flex items-center justify-between rounded-lg bg-slate-900 p-4 text-sm font-bold text-white"
        >
          Рассчитать этот вариант <FiArrowUpRight />
        </Link>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Пример для болтового стыка. Исполнение деталей и комплектность уточняйте по проекту.
      </p>
    </section>
  )
}
