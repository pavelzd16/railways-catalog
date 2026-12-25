import { FiTruck } from 'react-icons/fi'
import { Link } from 'react-router'
import { Input } from '@/shared/ui/Input'
import { tons } from '../../model/product-order'
import { numberRu, type railBatch } from '../../model/r65-selection'

interface Delivery {
  city: string
  cut: boolean
  fasteners: boolean
}

export function ProductDelivery({ rail, plate, batch, value, onChange }: {
  rail: boolean
  plate: boolean
  batch: ReturnType<typeof railBatch>
  value: Delivery
  onChange: (value: Delivery) => void
}) {
  return (
    <section id="delivery" aria-labelledby="delivery-title">
      <h2 id="delivery-title" className="product-section-title">
        <FiTruck aria-hidden /> Доставка и оплата
      </h2>
      {batch && (
        <p className="mb-3">
          Расчётная масса рельсов — {tons(batch.t)} т. В партии {numberRu(batch.pc)} шт.
          по {numberRu(batch.length)} м. Крепёж и упаковка в массу не входят.
        </p>
      )}
      <p className="mb-3 text-muted-foreground">
        Поставляем по России и в страны СНГ железнодорожным, автомобильным и смешанным
        транспортом. Возможен самовывоз со склада в Зеленодольске. Упаковку, консервацию
        груза и условия оплаты согласуем при заказе.
      </p>
      <Link to="/delivery" className="font-semibold text-primary hover:underline">
        Подробнее о доставке →
      </Link>
      <label htmlFor="city" className="mt-5 block font-semibold">Куда доставить</label>
      <Input id="city" maxLength={100} placeholder="Город или станция назначения"
        value={value.city} onChange={event => onChange({ ...value, city: event.target.value })}
        className="mt-2 mb-3 bg-card text-base" />
      {(rail || plate) && <p className="mb-2 text-sm text-muted-foreground">Доставку рассчитаем отдельно по городу выгрузки и объёму заказа.</p>}
      {rail && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
            <input id="cut" type="checkbox" className="size-5 shrink-0 accent-primary"
              checked={value.cut} onChange={event => onChange({ ...value, cut: event.target.checked })} />
            Нужна резка по размерам
          </label>
      )}
      {(rail || plate) && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
            <input id="fasteners" type="checkbox" className="size-5 shrink-0 accent-primary"
              checked={value.fasteners} onChange={event => onChange({ ...value, fasteners: event.target.checked })} />
            Подобрать крепёж и рассчитать отдельно
          </label>
      )}
    </section>
  )
}
