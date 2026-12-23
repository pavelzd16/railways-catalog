import { useState } from 'react'
import { FiChevronDown, FiFileText, FiSettings } from 'react-icons/fi'
import { Link, useLocation } from 'react-router'
import { GostLinks } from '@/entities/normativ/ui/GostLinks'
import type { ProductDetailed } from '@/entities/product/api/product.api'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { linkDescription } from '../../model/description-links'
import { findFastener } from '../../model/crane-fastener-markings'
import { FastenerProductTables } from '../FastenerSelectionTables'
import { ProductDrawingPreview } from '../ProductGallery'
import type { ProductDetails } from './details'

type Props = {
  product: ProductDetailed
  details: ProductDetails
  reference: boolean
}

export function ProductFacts({ facts }: Pick<ProductDetails, 'facts'>) {
  if (!facts.length) return null
  const compact = facts.every(({ label, value }) => label.length <= 12 && value.length <= 10)
  return (
    <dl className={compact ? 'product-facts' : 'product-facts product-facts-wide'}>
      {facts.map(({ label, value }, i) => {
        const unit = / (мм|м|кг|т|г|см|см²|шт\.)$/.exec(value)
        return (
          <div key={i}>
            <dt>{label}</dt>
            <dd>{unit ? <>{value.slice(0, unit.index)} <span>{unit[1]}</span></> : value}</dd>
          </div>
        )
      })}
    </dl>
  )
}

function SpecificationTable({ product, details: { main, rest } }: Pick<Props, 'product' | 'details'>) {
  const [expanded, setExpanded] = useState(false)
  const total = main.length + rest.length
  if (!total) return null
  // Не прячем одну-две строки под кнопкой. Весь список остаётся в HTML и в печатной версии.
  const collapsible = rest.length >= 3 && main.length > 0
  const renderRow = ({ key, label, value }: ProductDetails['main'][number]) => (
    <div key={key} className="flex items-center justify-between gap-3 px-3 py-3 sm:gap-6 sm:px-4">
      <dt className="max-w-[48%] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">
        {label === 'Стандарт' ? <GostLinks gost={value} normDocs={product.normDocs} /> : value}
      </dd>
    </div>
  )
  return (
    <section id="spec" aria-labelledby="spec-title">
      <h2 id="spec-title" className="product-section-title">
        <FiSettings aria-hidden /> Характеристики
      </h2>
      <div className="overflow-hidden rounded-lg border border-border bg-card text-sm">
        {main.length > 0 && <dl className="divide-y divide-border">{main.map(renderRow)}</dl>}
        {rest.length > 0 && (
          <dl id="spec-more" hidden={collapsible && !expanded}
            className={`divide-y divide-border print:block ${main.length ? 'border-t border-border' : ''}`}>
            {rest.map(renderRow)}
          </dl>
        )}
        {collapsible && (
          <button type="button" aria-expanded={expanded} aria-controls="spec-more"
            onClick={() => setExpanded(!expanded)}
            className="flex min-h-11 w-full items-center justify-center gap-2 border-t border-border px-4 py-3 font-semibold text-primary hover:bg-muted focus-visible:-outline-offset-3 print:hidden">
            {expanded ? 'Свернуть' : `Все характеристики (${total})`}
            <FiChevronDown aria-hidden className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>
    </section>
  )
}

export function ProductInfo({ product, details, reference, hasKit, hasFaq }: Props & {
  hasKit: boolean
  hasFaq: boolean
}) {
  const { hash } = useLocation()
  const { main, rest, description, hasDrawing } = details
  const brand = product.specs?.find(spec => spec.id === 'brand')?.value
  const item = reference && brand ? findFastener(String(brand), product.sku) : undefined
  const sections = [
    { id: 'spec', label: 'Характеристики', show: main.length + rest.length > 0 },
    { id: 'description', label: 'Описание', show: description.length > 0 },
    { id: 'drawing', label: 'Чертёж', show: hasDrawing },
    { id: 'fastener-fit-title', label: 'Применимость', show: item },
    { id: 'video', label: 'Видео', show: product.video },
    { id: 'kit', label: 'Комплектация', show: hasKit },
    { id: 'delivery', label: 'Доставка', show: true },
    { id: 'faq', label: 'Вопросы и ответы', show: hasFaq },
    { id: 'comments', label: 'Комментарии', show: true },
  ].filter(section => section.show)
  const current = sections.find(section => '#' + section.id === hash) ?? sections[0]

  return (
    <>
      <nav className="product-sections print:hidden" aria-label="Содержание">
        {sections.map(section => (
          <a key={section.id} href={'#' + section.id} aria-current={current === section ? 'location' : undefined}>
            {section.label}
          </a>
        ))}
      </nav>
      <div className={`product-info ${hasDrawing ? 'product-info-drawing' : ''}`}>
        <div className={hasDrawing ? 'min-w-0 space-y-8' : 'product-details'}>
          <SpecificationTable product={product} details={details} />
          {description.length > 0 && (
            <section id="description" aria-labelledby="description-title">
              <h2 id="description-title" className="product-section-title">
                <FiFileText aria-hidden /> Описание
              </h2>
              <div className="max-w-4xl space-y-3 text-[15px] leading-[1.55] text-pretty text-muted-foreground sm:text-base">
                {description.map((text, i) => (
                  <p key={i}>
                    {linkDescription(product.sku, text).map((part, j) => part.href
                      ? <Link key={j} to={part.href} className="font-medium text-primary underline underline-offset-2 hover:no-underline">{part.text}</Link>
                      : part.text)}
                  </p>
                ))}
              </div>
            </section>
          )}
          {reference && (
            <div>
              {item && <FastenerProductTables item={item} />}
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Итоговый подбор выполняют по проектным нагрузкам, типу опоры и чертежу узла.
              </p>
            </div>
          )}
        </div>
        {hasDrawing && (
          <div className="min-w-0" id="drawing">
            <ProductDrawingPreview product={product} />
          </div>
        )}
      </div>
      {product.video && (
        <video id="video" controls playsInline preload="metadata"
          src={`${getImageUrl(product.video)}#t=0.1`} aria-label={`Видео: ${product.title}`}
          className="mb-10 w-full max-w-3xl rounded-xl border border-border bg-muted print:hidden" />
      )}
    </>
  )
}
