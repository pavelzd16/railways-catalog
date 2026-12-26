import { useEffect, useState } from 'react'
import { supplies, type Supply } from '@/entities/supply/supplies'
import type { Product } from '@/entities/product/model/types'
import { saleTerms } from '@/shared/lib/catalog-sale'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { formatSpec } from '@/shared/lib/plain-text'
import { usePageData } from '@/shared/seo/page-context'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import { Button } from '@/shared/ui/Button'
import { relatedSupplies, reviews } from '../model/kr70'
import { orderOptions, totalPrice } from '../model/product-order'

function specification(product: Product, label: RegExp) {
  const row = product.specs?.find(s => label.test(s.label))
  return row ? formatSpec(row.value, row.unit) : ''
}

function SupplyExamples() {
  const initial = usePageData().supplies
  const [stories, setStories] = useState<Supply[]>([])
  useEffect(() => {
    if (initial) return
    const controller = new AbortController()
    supplies.list(controller.signal).then(list => setStories(relatedSupplies(list))).catch(() => {})
    return () => controller.abort()
  }, [initial])
  return (initial ?? stories).map(story => (
    <article key={story.id} className="flex flex-col gap-4 rounded-xl border border-border p-4 sm:flex-row">
      {story.photos[0] && <img className="aspect-video w-full rounded-lg object-cover sm:w-44" loading="lazy"
        src={getImageUrl(story.photos[0].src)} alt={story.photos[0].alt || story.title} />}
      <div>
        <p className="text-sm font-bold text-primary">Из наших поставок</p>
        <h3 className="mt-1 text-lg font-bold">{story.title}</h3>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{story.description.split(/\r?\n\s*\r?\n/).slice(0, 2).join('\n')}</p>
      </div>
    </article>
  ))
}

export function Kr70Details({ products }: { products: Product[] }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="mt-6 space-y-5" aria-label="Подбор и поставка КР70">
      <h2 className="text-2xl font-bold tracking-tight">Как выбрать исполнение</h2>
      <p className="leading-relaxed">Для стыка на болтах сверьте расположение отверстий с чертежом накладки. Если в спецификации нет схемы сверления, приложите чертёж узла к заявке.</p>
      <div className="grid gap-x-3 gap-y-0 md:grid-cols-2">
        {products.map(product => {
          const options = orderOptions(product)
          const terms = saleTerms(product)
          const size = options.sizes[0]
          const holes = specification(product, /отверстия/i)
          const rows = [
            ['Отверстия', holes || 'Сверление нужно уточнить'],
            [size?.estimated ? 'Длина для расчёта' : 'Длина', size && size.m + ' м'],
            ['Масса 1 м', options.kgPerM ? options.kgPerM.toLocaleString('ru-RU') + ' кг' : ''],
            ['Сталь', specification(product, /марка стали/i)],
            ['Наличие', product.stock > 0 ? 'В наличии' : 'Под заказ'],
            ['За тонну', options.saleUnit === 't' ? totalPrice(options.price) : ''],
            ['Мин. партия', specification(product, /^минимальная партия/i) || 'По согласованию'],
          ]
          return (
            <article key={product.id} className="mb-3 rounded-xl border border-border p-4 md:row-span-9 md:grid md:grid-rows-subgrid">
              <h3 className="font-bold">{product.sku} · {product.title}</h3>
              <dl className="mt-3 divide-y divide-border text-sm md:row-span-7 md:grid md:grid-rows-subgrid">
                {rows.map(([label, value]) => <div key={label} className="grid grid-cols-[42%_1fr] gap-2 py-2">
                  <dt className="text-muted-foreground">{label}</dt><dd className="font-medium">{value || 'По запросу'}</dd>
                </div>)}
              </dl>
              <div>
                {terms.certificate && <a className="block text-primary underline" href={terms.certificate}>Сертификат (PDF)</a>}
                {terms.passport && <a className="block text-primary underline" href={terms.passport}>Паспорт партии (PDF)</a>}
              </div>
            </article>
          )
        })}
      </div>
      <div className="rounded-xl bg-muted p-5">
        <h3 className="text-lg font-bold">Отгрузка и документы</h3>
        <p className="mt-2 mb-4 text-sm leading-relaxed">Укажите объём, город и желаемую дату доставки. Для расчёта резки или сверления приложите размеры. Срок отгрузки, стоимость доставки и наличие паспорта партии или сертификата уточнит менеджер.</p>
        <Button onClick={() => setOpen(true)}>Получить расчёт КР70</Button>
      </div>
      <SupplyExamples />
      {!!reviews.length && <div><h3 className="text-xl font-bold">Отзывы о поставках КР70</h3>
        {reviews.map(review => <figure key={review.author} className="mt-3 border-l-4 border-accent pl-4">
          <blockquote>{review.text}</blockquote><figcaption className="mt-2 font-semibold">{review.author}</figcaption>
        </figure>)}
      </div>}
      {open && <RequestFormModal open onOpenChange={setOpen} title="Расчёт поставки КР70"
        description="Приложите смету или укажите объём и город доставки." comment="Прошу подобрать исполнение КР70 и рассчитать поставку." />}
    </section>
  )
}
