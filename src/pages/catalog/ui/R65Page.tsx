import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FiArrowRight, FiArrowUpRight, FiChevronDown } from 'react-icons/fi'
import { productApi } from '@/entities/product/api/product.api'
import { Layout } from '@/widgets/Layout'
import { R65_PATH } from '@/shared/lib/r65-offers'
import { usePageData } from '@/shared/seo/page-context'
import { productPath } from '@/shared/seo/route-data'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import {
  loadR65Offers, nominalMass, numberRu, parseQuantity, railBatch, railRequest,
  type RailOffer, type Unit,
} from '../model/r65-selection'
import './r65.css'

const mainline = '/catalog/zheleznodorozhnye-relsy/magistralnye-relsy'
const drawing = '/chertezhi/rels-r65'
const documents = [
  [drawing, 'Профиль Р65', 'Чертёж с размерами и 3D-модель'],
  ['/normativ/gost-r-51685-2022', 'ГОСТ Р 51685-2022', 'Действующий стандарт'],
  ['/normativ/gost-r-51685-2013', 'ГОСТ Р 51685-2013', 'Заменён редакцией 2022 года'],
  ['/delivery', 'Условия доставки', 'Перевозка и оплата'],
]
const conditions = ['Все', 'Новые', 'Б/у'] as const
const units = { pc: 'Штуки', m: 'Метры', t: 'Тонны' }
const suffix = { pc: 'шт.', m: 'м', t: 'т' }
const money = (amount: number | null) => amount === null ? 'По запросу'
  : amount.toLocaleString('ru-RU', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }) + ' ₽'
const lengths = (rows: RailOffer[]) =>
  [...new Set(rows.flatMap(r => r.sizes.map(size => size.m)))].sort((a, b) => a - b)
const lengthText = (values: number[]) => values.map(numberRu).join(' / ') + ' м'

function Hero({ offers }: { offers: RailOffer[] }) {
  const available = lengths(offers)
  return (
    <div className="r65-hero">
      <div>
        <h1>Рельсы <span>Р65</span></h1>
        <dl>
          <div><dt>Масса 1 метра</dt><dd>{numberRu(nominalMass)} кг</dd></div>
          {available.length > 0 && <div><dt>Длина рельса</dt><dd>{lengthText(available)}</dd></div>}
          <div className="r65-height"><dt>Высота профиля</dt><dd>180 мм</dd></div>
        </dl>
      </div>
      <Link to={drawing} className="r65-profile" aria-label="Открыть чертёж профиля Р65">
        <svg viewBox="0 0 186 184" aria-hidden="true">
          <defs><pattern id="r65-grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="#688196" strokeWidth=".6" opacity=".39"/></pattern></defs>
          <rect width="186" height="184" fill="url(#r65-grid)"/>
          <image href="/drawings/rels-r65-kontur.svg" x="21" y="12" width="116" height="139"/>
          <path d="M79 3V157" stroke="#8699ac" strokeWidth=".8" strokeDasharray="6 3 2 3"/>
          <path stroke="#b3c3cf" strokeWidth=".8" d="M110 13H161M141 150H161M155 13V65M155 97V150M22 154V174M136 154V174M22 168H61M97 168H136"/>
          <path fill="#ff8039" d="M155 13l-2.6 8h5.2ZM155 150l-2.6-8h5.2ZM22 168l8-2.6v5.2ZM136 168l-8-2.6v5.2Z"/>
          <g fill="#eaf1f6" fontSize="13" textAnchor="middle"><text x="155" y="86">180</text><text x="79" y="173">150</text></g>
        </svg>
        <div><b>Чертёж Р65 <FiArrowUpRight /></b><small>Размеры в мм</small></div>
      </Link>
    </div>
  )
}

function OfferRow({ offer, filter, chosen, onSelect }: {
  offer: RailOffer; filter: number; chosen: boolean; onSelect: () => void
}) {
  const sizes = offer.sizes.filter(s => !filter || s.m === filter)
  const price = sizes[0]?.price ?? null
  return (
    <button className="r65-row" aria-pressed={chosen} onClick={onSelect}>
      <span className="r65-dot" aria-hidden />
      <span className="r65-name">{offer.name}<small>{offer.label}</small></span>
      <span className="r65-length">
        {sizes.length ? lengthText(sizes.map(s => s.m)) : 'Уточнить'}
        <small className={offer.stock > 0 ? 'ready' : 'order'}>{offer.stock > 0 ? 'В наличии' : 'Под заказ'}</small>
      </span>
      <span className="r65-money">{money(offer.pricePerTon)}<small> / т</small></span>
      <span className="r65-money">{sizes.length > 1 && price !== null && 'от '}{money(price)}<small> / шт.</small></span>
    </button>
  )
}

function Selector({ offers, initialSku }: { offers: RailOffer[]; initialSku: string | null }) {
  const [condition, setCondition] = useState<typeof conditions[number]>('Все')
  const [filter, setFilter] = useState(0)
  const [sku, setSku] = useState(initialSku)
  const [length, setLength] = useState<number>()
  const [unit, setUnit] = useState<Unit>('pc')
  const [input, setInput] = useState('10')
  const [city, setCity] = useState('')
  const [open, setOpen] = useState(false)
  const groups = { Все: offers, Новые: offers.filter(r => !r.used), 'Б/у': offers.filter(r => r.used) }
  const sizes = lengths(groups[condition])
  const rows = groups[condition].filter(r => !filter || r.sizes.some(s => s.m === filter))
  const selected = rows.find(r => r.sku === sku) ?? rows[0]
  const size = selected.sizes.find(s => s.m === (filter || length)) ?? selected.sizes[0]
  const batch = size && railBatch(size, selected.kgPerM, unit, input)
  const current = parseQuantity(input, unit)
  const title = selected.name + (size ? ' · ' + numberRu(size.m) + ' м' : '')
  const write = (value: number) => setInput(value.toFixed(6).replace(/\.?0+$/, '').replace('.', ','))
  const changeUnit = (next: Unit) => {
    if (unit === next) return
    if (batch) write(batch[next])
    setUnit(next)
  }

  return (
    <div className="r65-layout">
      <section className="r65-panel">
        <div className="r65-top">
          <div className="r65-line">
            <h2>Выберите рельс</h2>
            <small role="status">Показано {rows.length} из {offers.length}</small>
          </div>
          <div className="r65-line">
            <div className="r65-tabs" role="group" aria-label="Состояние рельса">
              {conditions.map(key => (
                <button key={key} aria-pressed={key === condition} disabled={!groups[key].length}
                  onClick={() => {
                    setCondition(key)
                    if (!lengths(groups[key]).includes(filter)) setFilter(0)
                  }}>{key} <small>{groups[key].length}</small></button>
              ))}
            </div>
            <label className="r65-select">
              <select aria-label="Длина рельса" value={filter} onChange={event => {
                const value = Number(event.target.value)
                setFilter(value)
                if (value) setLength(value)
              }}>
                <option value="0">Все длины</option>
                {sizes.map(m => <option key={m} value={m}>Длина {numberRu(m)} м</option>)}
              </select>
              <FiChevronDown aria-hidden />
            </label>
          </div>
        </div>
        <div className="r65-row r65-headings" aria-hidden>
          <span/><span>Исполнение</span><span>Длина</span><span>Цена за тонну</span><span>Цена за рельс</span>
        </div>
        {rows.map(offer => (
          <OfferRow key={offer.id} offer={offer} filter={filter} chosen={selected === offer}
            onSelect={() => setSku(offer.sku)} />
        ))}
        <p className="r65-foot">Цены без доставки. Итоговую стоимость и срок отгрузки подтвердим по объёму партии и месту доставки.</p>
        <div className="r65-jump">
          <div><small>{title}</small>{batch && <b>{numberRu(batch.pc)} шт. · {numberRu(batch.t)} т</b>}</div>
          <a href="#r65-quote">К расчёту ↓</a>
        </div>
      </section>
      <aside className="r65-panel r65-quote" id="r65-quote">
        <h2>Расчёт партии</h2>
        <div className="r65-line">
          <h3>{title}</h3>
          <Link to={productPath(selected)}>Карточка <FiArrowUpRight /></Link>
        </div>
        <p className={selected.used ? 'r65-caution' : ''}>{selected.detail}</p>
        {!filter && selected.sizes.length > 1 && (
          <div className="r65-tabs r65-stretch" role="group" aria-label="Длина для расчёта">
            {selected.sizes.map(s => (
              <button key={s.m} aria-pressed={size === s} onClick={() => setLength(s.m)}>{numberRu(s.m)} м</button>
            ))}
          </div>
        )}
        {size ? <>
          <div className="r65-tabs r65-stretch" role="group" aria-label="Единица расчёта">
            {(Object.keys(units) as Unit[]).map(key =>
              <button key={key} aria-pressed={key === unit} onClick={() => changeUnit(key)}>{units[key]}</button>
            )}
          </div>
          <div className="r65-step">
            <button aria-label="Уменьшить количество" disabled={!current || current <= 1} onClick={() => write((current ?? 1) - 1)}>−</button>
            <input aria-label={units[unit]} aria-invalid={!batch} aria-describedby="r65-hint" value={input} maxLength={16}
              inputMode={unit === 'pc' ? 'numeric' : 'decimal'} onFocus={event => event.target.select()} onChange={event => setInput(event.target.value)} />
            <span>{suffix[unit]}</span>
            <button aria-label="Увеличить количество" onClick={() => write((current ?? 0) + 1)}>+</button>
          </div>
          <p id="r65-hint" className={!batch ? 'r65-error' : ''}>
            {!batch ? (unit === 'pc' ? 'Введите целое положительное количество рельсов.' : 'Проверьте объём. Нужно положительное число, до 6 знаков после запятой.')
              : batch.extra > 0 ? 'Округлили до целых рельсов. Запас ' + numberRu(batch.extra) + ' ' + suffix[unit] + '.'
              : numberRu(size.m) + ' м × ' + numberRu(selected.kgPerM) + ' кг/м = ' + numberRu(size.m * selected.kgPerM) + ' кг на рельс.'}
            {unit === 'm' && ' Считаем суммарную длину всех рельсов.'}
          </p>
          <div aria-live="polite">
            <dl>
              <div><dt>Целых рельсов</dt><dd>{batch ? numberRu(batch.pc) + ' шт. по ' + numberRu(size.m) + ' м' : '—'}</dd></div>
              <div><dt>Общая длина рельсов</dt><dd>{batch ? numberRu(batch.m) + ' м' : '—'}</dd></div>
              <div><dt>Расчётная масса</dt><dd>{batch ? numberRu(batch.t) + ' т' : '—'}</dd></div>
            </dl>
            <div className="r65-sum">
              <small>Ориентировочно без доставки</small>
              <strong>{!batch ? '—' : batch.cost === null ? 'По запросу' : 'от ' + money(batch.cost)}</strong>
            </div>
          </div>
        </> : <p>Мерную длину и стоимость уточнит менеджер.</p>}
        <label className="r65-city">Куда доставить <small>необязательно</small>
          <input value={city} placeholder="Город или станция" maxLength={120} onChange={e => setCity(e.target.value)} />
        </label>
        <button className="r65-action" disabled={!!size && !batch} onClick={() => setOpen(true)}>
          Подготовить заявку <FiArrowRight aria-hidden />
        </button>
      </aside>
      {open && <RequestFormModal
        open onOpenChange={setOpen} title="Заявка на Р65"
        description={title + (batch ? ' · ' + numberRu(batch.pc) + ' шт. · ' + numberRu(batch.t) + ' т' : '')}
        productId={selected.id} comment={railRequest(selected, batch ?? null, city)}
      />}
    </div>
  )
}

export function R65Page() {
  const { r65Offers, status } = usePageData()
  const [offers, setOffers] = useState(r65Offers)
  const [failed, setFailed] = useState(status >= 400)
  const [params] = useSearchParams()
  const sku = params.get('sku')
  useEffect(() => {
    if (offers || failed) return
    let active = true
    loadR65Offers(productApi.getAll).then(rows => {
      if (active) setOffers(rows)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [offers, failed])

  return (
    <Layout>
      <div className="r65-page container mx-auto px-4 sm:px-6 xl:px-8">
        <Breadcrumbs items={[
          { label: 'Каталог', href: '/catalog' },
          { label: 'Магистральные рельсы', href: mainline },
          { label: 'Рельсы Р65' },
        ]} />
        <Hero offers={offers ?? []} />
        {failed ? <p role="alert">Не удалось загрузить рельсы. <a href={R65_PATH}>Попробовать ещё раз</a></p>
          : !offers ? <p role="status">Загружаем исполнения Р65…</p>
          : !offers.length ? <p role="status">Пока нет предложений Р65. <Link to={mainline}>Все магистральные рельсы</Link></p>
          : <Selector key={sku} offers={offers} initialSku={sku} />}
        <section className="r65-panel r65-docs">
          <h2>Чертёж и документы</h2>
          <div>{documents.map(([to, label, note]) => (
            <Link to={to} key={to}>{label} <FiArrowUpRight aria-hidden /><small>{note}</small></Link>
          ))}</div>
        </section>
      </div>
    </Layout>
  )
}
