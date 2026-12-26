import { useState } from 'react'
import type { Product } from '@/entities/product/model/types'
import { formatSpec } from '@/shared/lib/plain-text'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import { Button } from '@/shared/ui/Button'
import { calculateOrder, orderOptions, tons, totalPrice, unitLabels, type Need } from '../model/product-order'
import { numberRu } from '../model/r65-selection'

const control = 'mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-border bg-white px-2 text-base font-normal'
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' })

export function UsedRailCalculator({ products }: { products: Product[] }) {
  const [selected, select] = useState('')
  const [length, setLength] = useState<number>()
  const [need, setNeed] = useState<Need>({ raw: '100', unit: 'm' })
  const [open, setOpen] = useState(false)
  const product = products.find(p => p.id === selected) ?? products[0]
  if (!product) return null
  const options = orderOptions(product)
  const size = options.sizes.find(s => s.m === length) ?? options.sizes[0]
  const result = calculateOrder(options, need, size?.m)
  const minimum = product.specs?.find(s => /^минимальная партия( отгрузки)?$/i.test(s.label.trim()))
  const minLabel = minimum ? formatSpec(minimum.value, minimum.unit) : ''
  const rates = options.conversion?.options.filter(rate => ['m', 't'].includes(rate.key)) ?? []
  const price = totalPrice(result.cost)
  const batch = result.batch
  const canCalculate = !!size || options.byMeter
  const message = [product.title + ' · ' + product.sku,
    ...(canCalculate ? [...result.lines, 'Стоимость по расчёту — ' + price] : []),
    'Прошу уточнить минимальную партию, фактическую длину, износ и сроки отгрузки.'].join('\n')

  return (
    <section className="mb-6 rounded-xl border border-border bg-muted/40 p-4 sm:p-6" aria-labelledby="used-price">
      <h2 className="text-xl font-bold tracking-tight" id="used-price">Расчёт партии б/у рельсов</h2>
      <div className="mt-4 grid gap-3 text-sm font-semibold sm:grid-cols-2">
        <label className="min-w-0">Марка и исполнение
          <select className={control} value={product.id} onChange={event => {
            select(event.target.value)
            setLength(undefined)
            setNeed({ ...need, unit: 'm' })
          }}>
            {products.map(p => <option key={p.id} value={p.id}>{p.title} · {p.sku}</option>)}
          </select>
        </label>
        {size && <label>Длина одного рельса
          <select className={control} value={size.m} onChange={event => setLength(Number(event.target.value))}>
            {options.sizes.map(s => <option key={s.m} value={s.m}>{numberRu(s.m)} м{s.estimated ? ' (для расчёта)' : ''}</option>)}
          </select>
        </label>}
        {canCalculate && <div className="flex items-end gap-2">
          <label className="min-w-0 flex-1">Требуемое количество
            <input className={control} inputMode="decimal" maxLength={16} value={need.raw} aria-invalid={!result.valid}
              onChange={event => setNeed({ ...need, raw: event.target.value })} />
          </label>
          <select aria-label="Единица расчёта" className={control + ' w-24!'} value={need.unit}
            onChange={event => setNeed({ ...need, unit: event.target.value as Need['unit'] })}>
            <option value="m">м</option><option value="t">т</option>{size && <option value="pc">{unitLabels.pc}</option>}
          </select>
        </div>}
        <div className="self-end">
          {rates.map(rate => <p key={rate.key}>{money.format(rate.price)} {rate.unit}</p>)}
          {!rates.length && <p>Цену уточнит менеджер</p>}
        </div>
      </div>
      <div className="my-4 border-y border-border py-3" aria-live="polite">
        {!canCalculate ? 'Длину и массу уточнит менеджер' : !result.valid ? result.summary : <>
          {batch && <p>{numberRu(batch.pc)} шт. × {numberRu(batch.length)} м = {numberRu(batch.m)} м · ≈ {tons(batch.t)} т</p>}
          {result.measured && <p>≈ {numberRu(result.measured.m)} м · {tons(result.measured.t)} т</p>}
          <p className="mt-1 text-xl font-bold">Партия — {price}</p>
          {result.missing > 0 && <p className="text-sm">Для этого объёма нужно уточнить срок поставки.</p>}
        </>}
      </div>
      <p className="text-sm font-semibold">Минимальная партия — {minLabel || 'по согласованию'}</p>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">Расчёт по теоретической массе без учёта износа. Количество округляем вверх до целых рельсов известной длины. Менеджер подтвердит длины, вес и итоговую стоимость.</p>
      <Button disabled={canCalculate && !result.valid} onClick={() => setOpen(true)}>Запросить расчёт партии</Button>
      {open && <RequestFormModal open onOpenChange={setOpen} title="Расчёт партии б/у рельсов"
        productId={product.id} description={product.title} comment={message} />}
    </section>
  )
}
