import { orderGroup } from '@/shared/lib/product-groups'
import { isPlate, saleTerms, showSaleTerms } from '@/shared/lib/catalog-sale'
import { SaleTerms } from './SaleTerms'
import { useCart } from '@/entities/cart/model/use-cart'
import { useMemo, useState, type ReactNode } from 'react'
import { FiArrowRight, FiMinus, FiPlus } from 'react-icons/fi'
import { GostLinks } from '@/entities/normativ/ui/GostLinks'
import type { ProductDetailed } from '@/entities/product/api/product.api'
import { Button } from '@/shared/ui/Button'
import { PriceNote } from '@/shared/ui/PriceNote'
import { ProductPrice, VatNote } from '@/shared/ui/ProductPrice'
import { PriceSwitch } from '@/widgets/price-switch/PriceSwitch'
import { VolumeTiers } from '@/widgets/volume-tiers/VolumeTiers'
import {
  calculateOrder, displayedQuantity, orderOptions, steppedQuantity, tons, totalPrice, unitLabels, wholeUnits,
  type Need, type OrderUnit,
} from '../model/product-order'
import { numberRu } from '../model/r65-selection'

export function useProductOrder(product: ProductDetailed, reference: boolean) {
  const options = useMemo(() => orderOptions(product, reference), [product, reference])
  const [length, selectLength] = useState(options.sizes[0]?.m)
  const [unit, setUnit] = useState<OrderUnit>(options.unit)
  const [need, setNeed] = useState<Need>({ unit, raw: options.sizes.length && unit === 'm' ? '111' : '1' })
  const [stepStart, setStepStart] = useState<{ need: Need; unit: OrderUnit; value: string }>()
  const result = calculateOrder(options, need, length)
  const value = displayedQuantity(need, unit, result.batch, result.pieces, result.measured)

  function changeUnit(next: OrderUnit) {
    if (unit === next) return
    if (!result.valid) {
      setStepStart(undefined)
      setNeed({ unit: next, raw: value })
    }
    setUnit(next)
  }
  function setLength(next: number) {
    setStepStart(undefined)
    selectLength(next)
  }
  function selectPrice(key: string) {
    const size = options.sizes.find(s => key === 'pc-' + s.m)
    if (size) {
      setLength(size.m)
      changeUnit('pc')
    } else if (key === 'm' || key === 'pc' || key === 't' || key === 'kg') {
      changeUnit(key)
    }
  }
  function changeValue(raw: string) {
    setStepStart(undefined)
    setNeed({ unit, raw })
  }
  function step(direction: 1 | -1) {
    const next = steppedQuantity(value, unit, direction)
    if (next === value) return
    // У Р43 один рельс весит 0,5593125 т. Возврат к показанным 0,559313 т
    // восстанавливает исходную потребность, а явный ввод такой массы требует двух рельсов.
    if (stepStart?.unit === unit && stepStart.value === next) {
      setNeed(stepStart.need)
      setStepStart(undefined)
      return
    }
    if (unit !== need.unit) setStepStart({ need, unit, value })
    setNeed({ unit, raw: next })
  }
  const priceKey = unit === 'pc' && length ? 'pc-' + length : unit
  const linked = !!(options.piece || options.sizes.length || options.byMeter)
  return { ...result, options, length, setLength, unit, need, value, changeUnit, changeValue, step,
    priceSelection: linked ? { selectedKey: priceKey, onSelect: selectPrice } : {} }
}

type Order = ReturnType<typeof useProductOrder>

const railLabels = {
  m: 'Общая длина рельсов, м',
  pc: 'Количество целых рельсов, шт.',
  t: 'Минимальная масса партии, т',
  kg: 'Минимальная масса партии, кг',
}

function Quantity({ order }: { order: Order }) {
  const { storageReady } = useCart()
  const { unit, options, length, valid } = order
  const byRail = options.sizes.length > 0
  const units: OrderUnit[] = byRail ? ['m', 'pc', 't', 'kg']
    : options.piece ? ['t', 'kg', 'pc'] : options.byMeter ? ['t', 'kg', 'm'] : []
  const label = byRail && unit in railLabels ? railLabels[unit as keyof typeof railLabels]
    : 'Количество для заявки' + (unitLabels[unit] ? ', ' + unitLabels[unit] : '')
  return (
    <fieldset className="min-w-0" disabled={!storageReady}>
      {options.sizes.length > 1 && (
        <label className="mb-4 flex flex-wrap items-center gap-3 text-sm font-semibold">
          Длина рельса
          <select className="min-h-11 rounded-lg border border-border bg-card px-3" value={length}
            onChange={event => order.setLength(Number(event.target.value))}>
            {options.sizes.map(size => (
              <option key={size.m} value={size.m}>{numberRu(size.m)} м{size.estimated && ' (расчётная)'}</option>
            ))}
          </select>
        </label>
      )}
      <label htmlFor="quantity" className="mb-2.5 block font-semibold">
        {byRail ? 'Сколько рельсов нужно?' : 'Количество для заявки'}
      </label>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 xl:gap-x-12">
        <div className="flex min-w-0 max-w-full items-center rounded-lg border border-border focus-within:ring-2 focus-within:ring-primary/50">
          <button type="button" aria-label="Уменьшить количество" onClick={() => order.step(-1)}
            className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted"><FiMinus aria-hidden /></button>
          <input id="quantity" autoComplete="off" type="text" inputMode={wholeUnits(unit) ? 'numeric' : 'decimal'}
            className="min-w-0 w-30 scroll-my-48 py-2 text-center text-lg font-bold tabular-nums focus-visible:outline-none"
            aria-label={label} aria-invalid={!valid} aria-describedby="order-result"
            value={order.value} onChange={event => order.changeValue(event.target.value)} />
          <button type="button" aria-label="Увеличить количество" onClick={() => order.step(1)}
            className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted"><FiPlus aria-hidden /></button>
        </div>
        {units.length ? (
          <div className="grid w-full max-w-64 auto-cols-fr grid-flow-col gap-1.5" role="group" aria-label="Единица ввода">
            {units.map(key => (
              <button type="button" key={key} aria-pressed={unit === key} onClick={() => order.changeUnit(key)}
                className="min-h-11 rounded-lg bg-muted text-sm font-bold hover:bg-foreground/10 aria-pressed:bg-foreground aria-pressed:text-background">
                {unitLabels[key]}
              </button>
            ))}
          </div>
        ) : <span className="text-sm font-bold">{unitLabels[unit]}</span>}
      </div>
    </fieldset>
  )
}

function OrderResult({ order, plate }: { order: Order; plate: boolean }) {
  const { options, batch, pieces, measured, need, missing, cost, valid } = order
  if (!valid) return <p className="text-sm text-primary">{order.summary}</p>
  const amount = numberRu(Number(need.raw.replace(',', '.')))
  return (
    <>
      {batch && (
        <div className="mb-4 space-y-1">
          <p className="flex flex-wrap gap-x-2.5 text-sm font-bold tabular-nums">
            <span>{numberRu(batch.pc)} шт. × {numberRu(batch.length)} м</span>
            <span className="text-muted-foreground">·</span><span>{numberRu(batch.m)} м</span>
            <span className="text-muted-foreground">·</span><span>≈ {tons(batch.t)} т</span>
          </p>
          <p className="text-[13px] text-muted-foreground">
            {need.unit === 'm' && batch.extra > 0
              ? `На ${amount} м нужно ${numberRu(batch.pc)} шт. Запас по длине ${numberRu(batch.extra)} м.`
              : need.unit === 't' || need.unit === 'kg' ? `Округляем до целых рельсов для партии от ${amount} ${unitLabels[need.unit]}.`
                : `Расчёт для целых рельсов длиной ${numberRu(batch.length)} м.`}
          </p>
          {options.sizes.some(s => s.m === batch.length && s.estimated) && (
            <p className="text-sm text-primary">Длина расчётная. Фактическую длину уточним при заказе.</p>
          )}
        </div>
      )}
      {pieces && options.piece && (
        <div className="mb-3 space-y-1">
          <p className="font-semibold tabular-nums">
            {numberRu(pieces.pc)} шт. × {numberRu(options.piece.grams / 1000)} кг = {numberRu(pieces.kg)} кг
          </p>
          {(need.unit === 't' || need.unit === 'kg') && pieces[need.unit] > Number(need.raw.replace(',', '.')) && (
            <p className="text-sm text-muted-foreground">Для {amount} {unitLabels[need.unit]} округляем количество до целых штук. Стоимость рассчитана по массе отгрузки.</p>
          )}
        </div>
      )}
      {measured && <p className="mb-3 text-sm font-semibold">≈ {numberRu(measured.m)} м · {numberRu(measured.kg)} кг. Длины уточним при заказе.</p>}
      {missing > 0 && (
        <p className="mb-4 text-sm text-primary">
          Срок поставки ещё {numberRu(missing)} {need.unit === 'kit' ? 'компл.' : 'шт.'} уточним в заявке.
        </p>
      )}
      <div className="@container flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-4 font-semibold">
        <span className="flex grow flex-col @[26rem]:flex-row @[26rem]:items-center @[26rem]:justify-between">
          <span>За партию</span>
          {cost !== null && <VatNote />}
        </span>
        <span className="text-2xl font-bold tracking-tight tabular-nums sm:text-[27px]">{totalPrice(cost)}</span>
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {options.unit === 'quantity' ? 'Укажите единицу измерения в тексте заявки.'
          : options.rail || plate ? 'Крепёж и доставка в сумму не входят. Доставку рассчитаем по городу выгрузки и объёму партии.' : 'Доставку и услуги рассчитаем отдельно.'}
      </p>
    </>
  )
}

interface Props {
  product: ProductDetailed
  reference: boolean
  order: Order
  onRequest: (kind: 'price' | 'specification', text?: string) => void
  selector?: ReactNode
  children?: ReactNode
}

export function ProductOrder({ product, reference, order, onRequest, selector, children }: Props) {
  const { stock, conversion, price, priceUnit, saleUnit, rail } = order.options
  const stockUnit = rail || saleUnit === 'pc' ? 'шт.' : saleUnit === 'kit' ? 'компл.' : ''
  const terms = !reference && showSaleTerms(product)
  const askPrice = terms && !price
  return (
    <section id="order" aria-label="Расчёт партии"
      className="min-w-0 scroll-mt-24 space-y-4 rounded-[16px] border border-border bg-card p-4 shadow-sm [overflow-wrap:anywhere] sm:p-5">
      {selector}
      {stock !== null && (
        <p className={stock > 0 ? 'flex items-center gap-2 text-sm font-semibold text-emerald-700' : 'text-sm font-semibold'}>
          {stock > 0 ? <>
            <span aria-hidden className="size-2 rounded-full bg-emerald-600" />
            {rail && product.condition === 'used' && !saleTerms(product).lot ? 'Всего в наличии' : 'В наличии'}{stockUnit && ` ${numberRu(stock)} ${stockUnit}`}
          </> : 'Под заказ'}
        </p>
      )}
      {product.gost && (
        <p className="text-sm text-muted-foreground"><GostLinks gost={product.gost} normDocs={product.normDocs} /></p>
      )}
      {conversion ? (
        <PriceSwitch conversion={conversion} {...order.priceSelection} badge={<PriceNote variant="chip" />} />
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {price ? (
            <ProductPrice price={price} unit={priceUnit || 'Единицу цены уточним при заказе'} />
          ) : (
            <span className="text-2xl font-bold text-primary sm:text-3xl">По запросу</span>
          )}
          {!reference && <PriceNote variant="chip" />}
        </div>
      )}
      {terms && <SaleTerms product={product} request={text => onRequest('specification', text)} />}
      {!reference && (
        <VolumeTiers group={orderGroup(product)}
          className="max-sm:p-3 max-sm:[&_ol]:grid-cols-2" onRequest={() => onRequest('price')} />
      )}
      <Quantity order={order} />
      <div id="order-result" role="status" aria-atomic="true"><OrderResult order={order} plate={isPlate(product)} /></div>
      <Button type="button" className="w-full" disabled={!order.valid} onClick={() => onRequest(askPrice ? 'price' : 'specification')}>
        {reference ? 'Запросить или подобрать крепление' : askPrice ? 'Запросить цену' : 'Сформировать заявку'} <FiArrowRight aria-hidden />
      </Button>
      {children}
    </section>
  )
}
