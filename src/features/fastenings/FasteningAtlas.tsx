import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import {
  FiArrowRight,
  FiArrowUpRight,
  FiBox,
  FiChevronLeft,
  FiChevronRight,
  FiFileText,
  FiSidebar,
  FiZoomIn,
} from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { setProductChatTarget } from '@/shared/lib/site-overlays'
import { UploadImg } from '@/shared/ui/UploadImg'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { priceUnitLabel } from '@/shared/lib/price-unit'
import { formatPrice } from '@/shared/lib/catalog-helpers'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
import { fastenings, fasteningAt, fasteningForSku, atlasPath, type Fastening } from './registry'
import { composition, type Detail } from './composition'
import { productLinks } from './products'
import { ModelViewer } from './ModelViewer'
import './fastenings.css'

import { useProduct } from './useProduct'
import { embedded, kitPrice, pack } from './estimate'
import { Popup, Bill, Compare } from './AtlasDialogs'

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
  item,
  detail,
  move,
  solo,
  toggle,
  available,
}: {
  item: Fastening
  detail: Detail
  move: (step: number) => void
  solo: boolean
  toggle: () => void
  available: boolean
}) {
  const product = useProduct(detail.sku)
  const [image, setImage] = useState(0)
  const [zoom, setZoom] = useState(false)
  const images = product?.images ?? []
  const current = images[image] || images[0]
  const unit = priceUnitLabel(product?.specs)
  const [failed, setFailed] = useState('')
  const rail = detail.key === 11
  return (
    <>
      <div className="fa-heading">
        <div>
          <h2 aria-live="polite">{detail.name}</h2>
          <div className="fa-id">
            {detail.sku && (
              <>
                TM-{detail.sku}
                <u />
              </>
            )}
            <span>
              {rail
                ? 'Вне комплекта'
                : embedded(item, detail)
                  ? 'В составе шпалы'
                  : detail.count + ' шт. на узел'}
            </span>
          </div>
        </div>
        <div className="fa-more">
          <button className="fa-ico" aria-label="Предыдущая деталь" onClick={() => move(-1)}>
            <FiChevronLeft />
          </button>
          <button className="fa-ico" aria-label="Следующая деталь" onClick={() => move(1)}>
            <FiChevronRight />
          </button>
        </div>
      </div>
      {current && failed !== current && (
        <div className="fa-photo">
          <button
            className="fa-bigpic"
            onClick={() => setZoom(true)}
            aria-label="Увеличить изображение детали"
          >
            <UploadImg
              src={getImageUrl(current)}
              alt={detail.name}
              sizes="(max-width: 700px) 74vw, 360px"
              onFailed={() => setFailed(current)}
            />
            <FiZoomIn />
          </button>
          {images.length > 1 && (
            <div className="fa-pics">
              {images.slice(0, 5).map((src, i) => (
                <button
                  key={src}
                  className={i === image ? 'fa-chosen' : ''}
                  aria-label={'Изображение ' + (i + 1)}
                  aria-pressed={i === image}
                  onClick={() => setImage(i)}
                >
                  <UploadImg src={getImageUrl(src)} sizes="62px" alt={detail.name + ' · вид ' + (i + 1)} />
                </button>
              ))}
            </div>
          )}
          {zoom && (
            <Popup title={detail.name} kind="lightbox" close={() => setZoom(false)}>
              <UploadImg
                className="fa-zoom"
                src={getImageUrl(current)}
                alt={detail.name}
                sizes="(max-width:900px) 92vw, 900px"
              />
            </Popup>
          )}
        </div>
      )}
      <div className="fa-note">{detail.note}</div>
      <div className="fa-links">
        {detail.standard && (
          <Link className="fa-doc" to={'/normativ/' + detail.standard}>
            <FiFileText />
            {standardNames[detail.standard]}
            <FiArrowUpRight />
          </Link>
        )}
        {rail && (
          <Link to={'/chertezhi/rels-r' + item.rail.slice(1)}>
            Чертёж рельса <FiArrowRight />
          </Link>
        )}
        {available && (
          <button onClick={toggle}>
            <FiBox />
            {solo ? 'К узлу' : 'Деталь в 3D'}
          </button>
        )}
      </div>
      {detail.sku && (
        <div className="fa-line">
          <strong>
            {product?.price && unit ? (
              <>
                от {formatPrice(product.price)} ₽ <small>{unit}</small>
              </>
            ) : null}
          </strong>
          <Link to={productLinks[detail.sku]}>
            К товару <FiArrowUpRight />
          </Link>
        </div>
      )}
    </>
  )
}

function Order({ item, open }: { item: Fastening; open: () => void }) {
  const piece = item.sale === 'подкладка'
  const target = pack(item, item.sale === 'шпала' ? 'шпала' : 'узел')
  const price = kitPrice(target, useProduct(piece ? undefined : target.sku))
  return (
    <div className="fa-order">
      <div>
        <Link to={productLinks[target.sku]}>
          <small>
            {piece
              ? 'Подкладка ' + item.name
              : 'Комплект ' + item.name + ' на ' + (target.nodes === 2 ? 'шпалу' : 'узел')}{' '}
            <FiArrowUpRight />
          </small>
        </Link>
        <strong>
          {piece ? 'Цена узла по запросу' : price ? 'от ' + formatPrice(price) + ' ₽' : 'Цена по запросу'}
        </strong>
      </div>
      <button className="fa-orange" onClick={open}>
        <FiFileText />
        {piece ? 'Состав' : 'Рассчитать'}
      </button>
    </div>
  )
}

function Atlas({ item }: { item: Fastening }) {
  const [selected, setSelected] = useState({ slug: item.slug, key: item.focus })
  const [list, setList] = useState(false)
  const [modal, setModal] = useState<'bill' | 'compare' | null>(null)
  const [solo, setSolo] = useState(false)
  const [available, setAvailable] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const parts = composition(item),
    included = parts.filter((d) => d.key !== 11)
  if (selected.slug !== item.slug) {
    setSelected({ slug: item.slug, key: item.focus })
    setList(false)
    setModal(null)
    setSolo(false)
  }
  const detail = parts.find((d) => d.key === selected.key) ?? parts[0]
  const pick = (key: number) => {
    setSelected({ slug: item.slug, key })
    setList(false)
  }
  const move = (step: number) => pick(parts[(parts.indexOf(detail) + step + parts.length) % parts.length].key)
  const close = () => setModal(null)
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
      <div className="fa-atlas">
        <div className="fa-header">
          <img alt="ПроРельс" width="157" height="35" src="/logo-prorels-light.svg" />
          <h1>
            Атлас скреплений <em>3D</em>
          </h1>
          <div className="fa-headact">
            <button
              className="fa-ghost"
              aria-label="Сравнить"
              title="Сравнить"
              onClick={() => setModal('compare')}
            >
              <FiSidebar />
              Сравнить
            </button>
            <button
              className="fa-ghost"
              aria-label="Ведомость"
              title="Ведомость"
              onClick={() => setModal('bill')}
            >
              <FiFileText />
              Ведомость
            </button>
          </div>
        </div>
        <nav ref={nav} className="fa-nav" aria-label="Виды скреплений">
          {fastenings.map((m) => (
            <Link
              className={m === item ? 'fa-active' : ''}
              key={m.slug}
              to={atlasPath(m)}
              aria-current={m === item ? 'page' : undefined}
            >
              <img
                src={'/atlas/' + m.slug + '.webp'}
                width="100"
                height="59"
                alt={'Узел ' + m.name}
                aria-hidden="true"
              />
              <span>{m.name}</span>
            </Link>
          ))}
        </nav>
        <div className="fa-grid">
          <ModelViewer
            item={item}
            detail={detail}
            pick={pick}
            solo={solo}
            setSolo={setSolo}
            setAvailable={setAvailable}
          />
          <aside aria-label="Детали скрепления">
            <section className="fa-panel">
              <div className="fa-tabs">
                <button className={list ? '' : 'fa-sel'} aria-pressed={!list} onClick={() => setList(false)}>
                  Деталь
                </button>
                <button className={list ? 'fa-sel' : ''} aria-pressed={list} onClick={() => setList(true)}>
                  Состав узла <span>{included.length}</span>
                </button>
              </div>
              <div className="fa-card">
                <div className="fa-parts" hidden={!list}>
                  {included.map((d) => (
                    <button key={d.key} className={detail === d ? 'fa-sel' : ''} onClick={() => pick(d.key)}>
                      <span>{d.name}</span>
                      <b>{embedded(item, d) ? 'В шпале' : d.count + ' шт.'}</b>
                      <FiChevronRight />
                    </button>
                  ))}
                </div>
                {!list && (
                  <DetailCard
                    key={item.slug + detail.key}
                    detail={detail}
                    item={item}
                    available={available}
                    move={move}
                    solo={solo}
                    toggle={() => setSolo(!solo)}
                  />
                )}
              </div>
            </section>
            <Order item={item} open={() => setModal('bill')} />
          </aside>
        </div>
        <div className="fa-foot">
          <div>
            <b>Скрепление {item.name}.</b> {item.description}
            <small>Учебная модель. Размеры и форма отдельных деталей упрощены. {item.reference}</small>
            <Link className="kit-more" to={'/chertezhi/rels-r'+item.rail.slice(1)+'?vid=kreplenie&uzel='+item.slug+'#specification'}>
              Рассчитать крепёж {item.name} и скачать PDF <FiArrowRight />
            </Link>
          </div>
          <div className="fa-chat" ref={setProductChatTarget} />
        </div>
        {modal === 'bill' && <Bill item={item} close={close} />}
        {modal === 'compare' && <Compare item={item} close={close} />}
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
