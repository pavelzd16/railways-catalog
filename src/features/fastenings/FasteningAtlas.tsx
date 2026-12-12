import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import {
  FiArrowRight,
  FiArrowUpRight,
  FiBox,
  FiChevronLeft,
  FiChevronRight,
  FiMaximize2,
  FiX,
} from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { UploadImg } from '@/shared/ui/UploadImg'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { priceUnitLabel } from '@/shared/lib/price-unit'
import { formatPrice } from '@/shared/lib/catalog-helpers'
import { productApi, type ProductDetailed } from '@/entities/product/api/product.api'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
import { fastenings, fasteningAt, fasteningForSku, atlasPath, type Fastening } from './registry'
import { composition, totalPrice, type Detail } from './composition'
import { productLinks } from './products'
import { ModelViewer } from './ModelViewer'
import './fastenings.css'

// Фотография, единица отпуска и цена должны принадлежать выбранному артикулу.
function useProduct(sku?: string) {
  const [data, setData] = useState<ProductDetailed | null>(null)
  useEffect(() => {
    let live = true
    const slug = sku && productLinks[sku]?.split('/').pop()
    if (slug)
      productApi
        .getBySlug(slug)
        .then((p) => {
          if (live) setData(p?.sku === 'TM-' + sku ? p : null)
        })
        .catch(() => {
          if (live) setData(null)
        })
    return () => {
      live = false
    }
  }, [sku])
  return sku && data?.sku === 'TM-' + sku ? data : null
}
const standardNames: Record<string, string> = {
  'gost-r-51685-2022': 'ГОСТ Р 51685-2022',
  'gost-16277-2016': 'ГОСТ 16277-2016',
  'gost-16018-2014': 'ГОСТ 16018-2014',
  'gost-16016-2014': 'ГОСТ 16016-2014',
  'gost-16017-2014': 'ГОСТ 16017-2014',
  'gost-21797-2014': 'ГОСТ 21797-2014',
  'gost-22343-2014': 'ГОСТ 22343-2014',
  'tu-3185-001-01115863-2004': 'ТУ 3185-001-01115863-2004',
  'tu-3185-024-55239716-2006': 'ТУ 3185-024-55239716-2006',
}

function DetailCard({
  detail,
  item,
  move,
  index,
  length,
}: {
  detail: Detail
  item: Fastening
  move: (step: number) => void
  index: number
  length: number
}) {
  const product = useProduct(detail.sku)
  const dialog = useRef<HTMLDialogElement>(null)
  const [image, setImage] = useState(0)
  const images = product?.images ?? []
  const current = images[image] || images[0]
  const unit = priceUnitLabel(product?.specs)
  const [error, setError] = useState(false)
  const link = detail.sku ? productLinks[detail.sku] : null
  const rail = detail.key === 11
  return (
    <aside className="fa-panel fa-detail" aria-label="Выбранная деталь">
      <div className="fa-counter">
        <span>
          Деталь {index + 1} из {length}
        </span>
        <div>
          <button title="Назад" aria-label="Назад" onClick={() => move(-1)}>
            <FiChevronLeft />
          </button>
          <button title="Далее" aria-label="Далее" onClick={() => move(1)}>
            <FiChevronRight />
          </button>
        </div>
      </div>
      <h2 aria-live="polite">{detail.name}</h2>
      {current && !error && (
        <>
          <button
            className="fa-photo"
            aria-label="Увеличить изображение детали"
            onClick={() => dialog.current?.showModal()}
          >
            <UploadImg
              src={getImageUrl(current)}
              alt={detail.name}
              sizes="(max-width: 700px) 90vw, 360px"
              onFailed={() => setError(true)}
            />
            <FiMaximize2 />
          </button>
          {images.length > 1 && (
            <div className="fa-thumbs">
              {images.slice(0, 5).map((src, i) => (
                <button
                  key={src}
                  aria-label={'Изображение ' + (i + 1)}
                  aria-pressed={i === image}
                  onClick={() => setImage(i)}
                >
                  <UploadImg src={getImageUrl(src)} sizes="62px" alt={detail.name + ' · вид ' + (i + 1)} />
                </button>
              ))}
            </div>
          )}
          <dialog ref={dialog} className="fa-dialog" aria-label={detail.name}>
            <div>
              <strong>{detail.name}</strong>
              <button aria-label="Закрыть" onClick={() => dialog.current?.close()}>
                <FiX />
              </button>
            </div>
            <UploadImg src={getImageUrl(current)} sizes="(max-width:900px) 92vw, 900px" alt={detail.name} />
          </dialog>
        </>
      )}
      <p>{detail.note}</p>
      <dl>
        <div>
          <dt>
            {rail ? 'В составе' : item.family === 'АРС' && detail.key === 5 ? 'В шпале' : 'На один узел'}
          </dt>
          <dd>{rail ? 'Отдельно' : detail.count + ' шт.'}</dd>
        </div>
        {detail.standard && (
          <div>
            <dt>Документ</dt>
            <dd>
              <Link to={'/normativ/' + detail.standard}>{standardNames[detail.standard]} ↗</Link>
            </dd>
          </div>
        )}
        {detail.sku && (
          <div>
            <dt>Артикул</dt>
            <dd>TM-{detail.sku}</dd>
          </div>
        )}
      </dl>
      {rail && (
        <Link className="fa-text" to={'/chertezhi/rels-r' + item.rail.slice(1)}>
          Чертёж рельса <FiArrowRight />
        </Link>
      )}
      {link ? (
        <div className="fa-buy">
          {!!product?.price && unit ? (
            <div>
              <b>от {formatPrice(product.price)} ₽</b>
              <small>{unit}</small>
            </div>
          ) : (
            <span>Данные в каталоге</span>
          )}
          <Link to={link} className="fa-primary">
            К товару <FiArrowUpRight />
          </Link>
        </div>
      ) : (
        <div className="fa-buy">
          <Link className="fa-text" to={productLinks[item.target]}>
            {item.sale === 'подкладка' ? 'Подкладка в каталоге' : 'Комплект в каталоге'} <FiArrowRight />
          </Link>
        </div>
      )}
    </aside>
  )
}

function Order({ item }: { item: Fastening }) {
  const [pair, setPair] = useState(false)
  const [count, setCount] = useState('1')
  const sku = pair ? '0890' : item.target
  const product = useProduct(sku)
  const piece = item.sale === 'подкладка'
  const perSleeper = item.sale === 'шпала' || pair
  const unit = priceUnitLabel(product?.specs)
  const valid = Number.isInteger(+count) && +count >= 1 && +count <= 99999
  const sum = unit === 'за комплект' ? totalPrice(product?.price ?? null, +count) : null
  return (
    <section className="fa-panel fa-order">
      <div className="fa-heading">
        <h2>{piece ? 'Подкладка ' + item.name : 'Стоимость скрепления'}</h2>
        <small>TM-{sku}</small>
      </div>
      {piece ? (
        <p>Для {item.name} в каталоге представлена подкладка. Остальные детали подбирают по проекту пути.</p>
      ) : (
        <>
          {item.slug === 'kb-65' && (
            <div className="fa-packs">
              <button aria-pressed={!pair} onClick={() => setPair(false)}>
                На узел
              </button>
              <button aria-pressed={pair} onClick={() => setPair(true)}>
                На шпалу
              </button>
            </div>
          )}
          <p>
            {perSleeper
              ? 'Один комплект рассчитан на шпалу, то есть на два узла.'
              : 'Один комплект рассчитан на один узел.'}{' '}
            {item.family === 'АРС' ? 'Анкер поставляется со шпалой. ' : ''}Рельс, шпала и доставка отдельно.
          </p>
          {product?.price && unit === 'за комплект' ? (
            <>
              <label className="fa-quantity">
                {perSleeper ? 'Количество шпал' : 'Количество узлов'}
                <input
                  type="number"
                  step={1}
                  min={1}
                  max={99999}
                  value={count}
                  inputMode="numeric"
                  onChange={(e) => setCount(e.target.value)}
                />
              </label>
              <div className="fa-sum" aria-live="polite">
                {valid && sum ? (
                  <>
                    <span>
                      {formatPrice(+count)} × {formatPrice(product.price)} ₽
                    </span>
                    <strong>от {formatPrice(sum)} ₽</strong>
                  </>
                ) : (
                  'Введите целое число от 1 до 99 999'
                )}
              </div>
            </>
          ) : null}
        </>
      )}
      <Link className="fa-text" to={productLinks[sku]}>
        {piece ? 'Открыть подкладку' : 'Открыть комплект'} <FiArrowRight />
      </Link>
    </section>
  )
}

function Atlas({ item }: { item: Fastening }) {
  const [selected, setSelected] = useState({ slug: item.slug, key: item.focus })
  const parts = composition(item)
  const key = selected.slug === item.slug ? selected.key : item.focus
  const detail = parts.find((p) => p.key === key) ?? parts[0]
  const index = parts.indexOf(detail)
  const pick = (key: number) => setSelected({ slug: item.slug, key })
  const move = (step: number) => pick(parts[(index + step + parts.length) % parts.length].key)
  const navigate = useNavigate()
  const nav = useRef<HTMLElement>(null)
  const comparison = useRef<HTMLDialogElement>(null)
  if (selected.slug !== item.slug) setSelected({ slug: item.slug, key: item.focus })
  useEffect(() => {
    const list = nav.current
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!list || !active) return
    const center = () => {
      list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2
    }
    center()
    window.addEventListener('resize', center)
    return () => window.removeEventListener('resize', center)
  }, [item])
  return (
    <Layout>
      <div className="container mx-auto px-4 pt-7 pb-16 lg:px-8 fa-atlas">
        <Breadcrumbs
          items={[
            { label: 'Главная', href: '/' },
            { label: 'Атлас скреплений', href: '/atlas' },
            ...(item.slug === 'kb-65' ? [] : [{ label: item.name, href: atlasPath(item) }]),
          ]}
        />
        <div className="fa-heading">
          <h1 className="page-title">
            Атлас скреплений <span>3D</span>
          </h1>
          <button className="fa-secondary" onClick={() => comparison.current?.showModal()}>
            Сравнить
          </button>
        </div>
        <nav ref={nav} className="fa-nav" aria-label="Виды скреплений">
          {fastenings.map((f) => (
            <Link key={f.slug} to={atlasPath(f)} aria-current={f === item ? 'page' : undefined}>
              <img
                src={'/atlas/' + f.slug + '.webp'}
                width="100"
                height="59"
                alt={'Узел ' + f.name}
                aria-hidden="true"
              />
              {f.name}
            </Link>
          ))}
        </nav>
        <div className="fa-grid">
          <div className="fa-column">
            <ModelViewer item={item} detail={detail} pick={pick} move={move} />
            <section className="fa-panel fa-parts">
              <div className="fa-heading">
                <h2>Скрепление {item.name}</h2>
                <span>
                  {item.rail} · {item.support}
                </span>
              </div>
              <p>{item.description}</p>
              <div className="fa-choices">
                {parts.map((p, i) => (
                  <button key={p.key} onClick={() => pick(p.key)} aria-pressed={detail === p}>
                    <span>{i + 1}</span>
                    {p.name}
                  </button>
                ))}
              </div>
              <small>Учебная модель. Размеры и форма отдельных деталей упрощены. {item.reference}</small>
            </section>
          </div>
          <div className="fa-column">
            <DetailCard
              key={item.slug + detail.key}
              detail={detail}
              item={item}
              move={move}
              index={index}
              length={parts.length}
            />
            <Order key={item.slug} item={item} />
          </div>
        </div>
        <dialog ref={comparison} className="fa-dialog fa-compare" aria-label="Сравнить узлы">
          <div>
            <strong>Сравнение скреплений</strong>
            <button aria-label="Закрыть" onClick={() => comparison.current?.close()}>
              <FiX />
            </button>
          </div>
          {fastenings.map((f) => (
            <button
              key={f.slug}
              onClick={() => {
                comparison.current?.close()
                navigate(atlasPath(f))
              }}
            >
              <img alt={'Конструкция ' + f.name} src={'/atlas/' + f.slug + '.webp'} />
              <span>
                <b>
                  {f.name} · {f.rail}
                </b>
                <small>{f.support}</small>
                {f.description}
              </span>
              <FiArrowRight />
            </button>
          ))}
        </dialog>
      </div>
    </Layout>
  )
}
export function FasteningAtlas() {
  const item = fasteningAt(useLocation().pathname.replace(/\/$/, ''))
  return item ? <Atlas item={item} /> : <NotFoundPage />
}

export function AtlasLink({ sku }: { sku?: string }) {
  const item = fasteningForSku(sku)
  if (!item) return null
  return (
    <Link className="fa-entry" to={atlasPath(item)}>
      <img
        alt={'Скрепление ' + item.name}
        width="115"
        height="68"
        loading="lazy"
        src={'/atlas/' + item.slug + '.webp'}
      />
      <span>
        <b>
          <FiBox /> Скрепление {item.name} в 3D
        </b>
        <small>Поверните модель и рассмотрите каждую деталь отдельно</small>
      </span>
      <FiArrowRight />
    </Link>
  )
}
