import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FiX, FiArrowRight, FiDownload } from 'react-icons/fi'
import { Link } from 'react-router'
import { formatPrice } from '@/shared/lib/catalog-helpers'
import { atlasPath, fastenings, type Fastening } from './registry'
import { billCsv, billRows, validCount, pack, kitPrice, type Basis } from './estimate'
import { useProduct } from './useProduct'
import { productLinks } from './products'

export function Popup({
  title,
  kind,
  close,
  children,
}: {
  title: string
  kind: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} className={'fa-' + kind} onCancel={close}>
      <div className="fa-dlgtitle">
        <h2>{title}</h2>
        <button className="fa-ico" aria-label="Закрыть" onClick={close}>
          <FiX />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function Bill({ item, close }: { item: Fastening; close: () => void }) {
  const [basis, setBasis] = useState<Basis>('шпала')
  const [input, setInput] = useState('100')
  const count = Number(input)
  const target = pack(item, basis)
  const product = useProduct(target.sku)
  const price = kitPrice(target, product, count)
  const nodes = count * target.nodes
  const valid = validCount(count)
  function download() {
    const url = URL.createObjectURL(
      new Blob([billCsv(item, basis, count)], { type: 'text/csv;charset=utf-8' }),
    )
    const link = document.createElement('a')
    link.download = 'Ведомость ' + item.name + '.csv'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  }
  return (
    <Popup title={'Ведомость · ' + item.name} kind="bill" close={close}>
      <div className="fa-form">
        <label>
          Количество{' '}
          <input
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            max="99999"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <div className="fa-pair">
          <button
            aria-pressed={basis === 'шпала'}
            className={basis === 'шпала' ? 'fa-on' : ''}
            onClick={() => setBasis('шпала')}
          >
            Шпалы
          </button>
          {item.sale !== 'шпала' && (
            <button
              aria-pressed={basis === 'узел'}
              className={basis === 'узел' ? 'fa-on' : ''}
              onClick={() => setBasis('узел')}
            >
              Узлы
            </button>
          )}
        </div>
      </div>
      {valid ? (
        <>
          <div className="fa-total" aria-live="polite">
            <div>
              <small>Узлов скрепления</small>
              <b>{formatPrice(nodes)}</b>
            </div>
            <div>
              <small>
                {target.packs ? (
                  <Link to={productLinks[target.sku]}>
                    TM-{target.sku} · {formatPrice(count * target.packs)}&nbsp;компл.
                    {price && product?.price ? ' × ' + formatPrice(product.price) + '\u00a0₽' : ''}
                  </Link>
                ) : (
                  'Полный комплект'
                )}
              </small>
              <b>{price ? 'от ' + formatPrice(price) + ' ₽' : 'Цена по запросу'}</b>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Деталь</th>
                <th>На узел</th>
                <th>Всего</th>
              </tr>
            </thead>
            <tbody>
              {billRows(item, nodes).map(({ part, quantity }) => (
                <tr key={part.key}>
                  <td>{part.name}</td>
                  <td>{quantity === null ? 'В шпале' : part.count + ' шт.'}</td>
                  <td>{quantity === null ? 'В шпале' : formatPrice(quantity) + ' шт.'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Рельсы и шпалы в расчёт не входят.{item.family === 'АРС' ? ' Анкер поставляется со шпалой.' : ''}
          </p>
        </>
      ) : (
        <p role="alert">Введите целое число от 1 до 99 999.</p>
      )}
      <div className="fa-download">
        <button className="fa-night" disabled={!valid} onClick={download}>
          <FiDownload />
          Скачать CSV
        </button>
        <small>По учебной модели, без запаса и доставки.</small>
      </div>
    </Popup>
  )
}

function ComparisonPrice({ item }: { item: Fastening }) {
  const target = pack(item, 'шпала')
  const value = kitPrice(target, useProduct(target.packs ? target.sku : undefined))
  return <>{value ? 'от ' + formatPrice(value) + ' ₽' : 'По запросу'}</>
}

function fasteningType(m: Fastening) {
  if (m.family === 'АРС') return 'Анкер и монорегулятор'
  if (m.family === 'КД' || m.slug.includes('sh')) return 'Путевой шуруп'
  return 'Закладной болт'
}

export function Compare({ item, close }: { item: Fastening; close: () => void }) {
  const [pair, setPair] = useState([item, item.family === 'АРС' ? fastenings[0] : fastenings[2]])
  function row(label: string, render: (f: Fastening) => ReactNode) {
    return (
      <div className="fa-crow">
        <small>{label}</small>
        <span>{render(pair[0])}</span>
        <span>{render(pair[1])}</span>
      </div>
    )
  }
  return (
    <Popup title="Сравнение скреплений" kind="compare" close={close}>
      <div className="fa-cols">
        {pair.map((m, k) => (
          <div className="fa-col" key={k}>
            <select
              aria-label={'Скрепление ' + (k + 1)}
              value={m.slug}
              onChange={(e) => {
                const f = fastenings.find((x) => x.slug === e.target.value)
                if (f) setPair(k ? [pair[0], f] : [f, pair[1]])
              }}
            >
              {fastenings.map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.name}
                </option>
              ))}
            </select>
            <img alt={'Узел ' + m.name} src={'/atlas/' + m.slug + '.webp'} />
          </div>
        ))}
      </div>
      {row('Рельс', (m) => m.rail)}
      {row('Шпала', (m) => m.support.split(' ')[0])}
      {row('Крепление к шпале', fasteningType)}
      {row('Клемма', (m) =>
        m.family === 'АРС' ? 'Клемма АРС-4' : m.family === 'ЖБР' ? 'Клемма ЦП 369.102' : 'Клемма ПК',
      )}
      {row('На одну шпалу · два узла', (m) => (
        <ComparisonPrice item={m} />
      ))}
      <div className="fa-cols">
        {pair.map((m, k) => (
          <Link onClick={close} key={k} className="fa-night" to={atlasPath(m)}>
            Открыть в 3D <FiArrowRight />
          </Link>
        ))}
      </div>
      <p>
        Цена крепежа без рельсов, шпал и доставки.
        {pair.some((m) => m.family === 'АРС') ? ' В цену АРС-4 входят только съёмные детали.' : ''}{' '}
        Совместимость определяет проект пути.
      </p>
    </Popup>
  )
}
