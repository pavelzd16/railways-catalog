import { useState, useSyncExternalStore } from 'react'
import { FiColumns, FiX } from 'react-icons/fi'
import { Link } from 'react-router'
import type { Product } from '@/entities/product/model/types'
import { productPath } from '@/shared/seo/route-data'
import { Dialog } from '@/shared/ui/Dialog'
import { formatPrice, getConditionLabel } from '@/shared/lib/catalog-helpers'
import { catalogMass } from '@/shared/lib/catalog-mass'
import { primaryRailPrice } from '@/shared/lib/price-convert'
import { priceUnitLabel } from '@/shared/lib/price-unit'
import { plainText } from '@/shared/lib/plain-text'

const empty: Product[] = []
let picked = empty
const listeners = new Set<() => void>()
function listen(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
function change(items: Product[]) {
  picked = items
  listeners.forEach((fn) => fn())
}
function useItems() {
  return useSyncExternalStore(
    listen,
    () => picked,
    () => empty,
  )
}
const remove = (p: Product) => change(picked.filter((item) => item.id !== p.id))
export function CompareButton({ product }: { product: Product }) {
  const items = useItems()
  const active = items.some((p) => p.id === product.id)
  const full = !active && items.length >= 4
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={full}
      onClick={() => (active ? remove(product) : change([...picked, product]))}
      className="mt-1 inline-flex min-h-8 items-center gap-1.5 rounded-md px-1 text-xs font-semibold text-muted-foreground hover:text-primary aria-pressed:bg-orange-50 aria-pressed:text-primary disabled:opacity-60"
    >
      <FiColumns aria-hidden />
      {active ? 'В сравнении' : full ? 'Выбрано 4 из 4' : 'Сравнить'}
    </button>
  )
}

function characteristics(product: Product) {
  const rail = primaryRailPrice(product)
  const price = rail?.price ?? product.price
  const result = new Map([
    ['Состояние', getConditionLabel(product.condition)],
    [
      'Цена',
      price
        ? (rail ? 'от ' : '') + formatPrice(price) + ' ₽ ' + (rail?.unit ?? priceUnitLabel(product.specs))
        : 'По запросу',
    ],
    ['Наличие', product.stock > 0 ? 'В наличии' : 'Под заказ'],
    ['Вес', catalogMass(product)],
    ['ГОСТ', product.gost || '—'],
  ])
  for (const s of product.specs ?? []) {
    const key = s.label.trim()
    const value = plainText(s.value) + (s.unit && !String(s.value).endsWith(s.unit) ? ' ' + s.unit : '')
    if (value && !result.has(key)) result.set(key, value)
  }
  return result
}
export function Comparison() {
  const items = useItems()
  const [open, setOpen] = useState(false)
  const [diff, only] = useState(false)
  if (!items.length) return null
  const columns = items.map(characteristics)
  const keys = [...new Set(columns.flatMap((col) => [...col.keys()]))].filter(
    (k) => items.length===1 || !diff || new Set(columns.map((col) => col.get(k))).size > 1,
  )
  return (
    <>
      <div className="sticky top-[74px] md:top-[123px] z-10 my-2 flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm text-white shadow-sm">
        <button
          type="button"
          className="flex min-h-9 items-center gap-2 font-semibold"
          onClick={() => setOpen(true)}
        >
          <FiColumns />
          Сравнение · {items.length} из 4
        </button>
        <button type="button" onClick={() => change([])} className="text-xs underline">
          Очистить
        </button>
      </div>
      <Dialog open={open} onOpenChange={setOpen} title="Сравнение товаров" className="max-w-6xl!">
        {items.length === 1 ? (
          <p className="mb-3 text-sm">Отметьте ещё один товар в каталоге.</p>
        ) : (
          <label className="mb-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={diff} onChange={(e) => only(e.target.checked)} />
            Только различия
          </label>
        )}
        {items.length>2 && <p className="mb-2 text-xs text-muted-foreground sm:hidden">Проведите по таблице влево, чтобы увидеть остальные товары.</p>}
        <div className="max-h-[62dvh] overflow-auto rounded-lg border border-border">
          <table className="compare-table w-full border-separate border-spacing-0 text-left text-sm" style={{'--columns':items.length} as React.CSSProperties}>
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-100 p-2 text-xs">Параметр</th>
                {items.map((p) => (
                  <th key={p.id} className="min-w-36 bg-slate-100 p-2 align-top sm:min-w-52">
                    <button
                      type="button"
                      aria-label={'Убрать ' + p.sku}
                      className="float-right p-2"
                      onClick={() => {
                        if (items.length === 1) setOpen(false)
                        remove(p)
                      }}
                    >
                      <FiX />
                    </button>
                    <span className="mb-1 block text-xs text-muted-foreground">{p.sku}</span>
                    <Link to={productPath(p)} className="text-primary hover:underline">
                      {p.title}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((key) => (
                <tr key={key}>
                  <th
                    className="sticky left-0 w-28 max-w-28 border-t border-border bg-white p-2 text-xs break-words sm:w-44 sm:max-w-44"
                    scope="row"
                  >
                    {key}
                  </th>
                  {columns.map((col, i) => (
                    <td key={items[i].id} className="border-t border-border p-3 break-words">
                      {col.get(key) || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {!keys.length && <p className="p-4">Указанные характеристики совпадают.</p>}
        </div>
      </Dialog>
    </>
  )
}
