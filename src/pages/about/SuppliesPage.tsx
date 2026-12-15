import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight } from 'react-icons/fi'
import { supplies, type Supply } from '@/entities/supply/supplies'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { usePageData } from '@/shared/seo/page-context'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { Layout } from '@/widgets/Layout'
import { WarehouseGallery } from '@/widgets/warehouse-gallery/WarehouseGallery'

function SupplyStory({ story }: { story: Supply }) {
  const paragraphs = story.description.trim().split(/\r?\n\s*\r?\n/)
  const photos = story.photos.map(({ src, alt }, index) => ({
    src: getImageUrl(src),
    alt: alt || `${story.title}, фото ${index + 1}`,
  }))
  const sideBySide = photos.length > 0 && photos.length <= 4
  return (
    <article
      id={story.id}
      aria-labelledby={story.id + '-title'}
      className={'grid gap-5 wrap-anywhere not-first:border-t not-first:pt-10 ' +
        (sideBySide ? 'lg:grid-cols-[1fr_45%] lg:gap-x-12' : '')}
    >
      <h2 id={story.id + '-title'} className="self-end text-2xl font-bold tracking-tight sm:text-3xl xl:text-4xl">
        {story.title}
      </h2>
      {photos.length > 0 && (
        <div className={sideBySide ? 'lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center' : 'order-last'}>
          <WarehouseGallery compact title={'Фото. ' + story.title} photos={photos} />
        </div>
      )}
      <div className="max-w-3xl space-y-4 self-start leading-relaxed text-slate-700 xl:text-lg">
        {paragraphs.map((text, i) => (
          <p key={i} className={paragraphs.length > 1 && i === paragraphs.length - 1 && text.length <= 120
            ? 'whitespace-pre-line border-l-4 border-primary pl-4 font-semibold text-foreground'
            : 'whitespace-pre-line'}>{text}</p>
        ))}
      </div>
    </article>
  )
}

export function SuppliesPage() {
  const { supplies: initial, status } = usePageData()
  const [loaded, setLoaded] = useState<Supply[] | null>()
  useEffect(() => {
    if (initial || status >= 500) return
    const controller = new AbortController()
    supplies.list(controller.signal).then(setLoaded).catch(() => {
      if (!controller.signal.aborted) setLoaded(null)
    })
    return () => controller.abort()
  }, [initial, status])
  const stories = initial ?? loaded
  return (
    <Layout>
      <div className="container mx-auto px-6 py-10 xl:px-8">
        <Breadcrumbs items={[
          { label: 'Главная', href: '/' },
          { label: 'О компании', href: '/about' },
          { label: 'Наши поставки' },
        ]} />
        <header className="mb-10 rounded-xl bg-[#151d25] bg-[url('/price-mark.svg')] bg-size-[auto_5rem] bg-right-bottom bg-no-repeat p-6 text-white md:bg-size-[auto_125%] md:p-9">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">Наши поставки</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200 md:w-2/3 md:text-lg">
            Отгружаем рельсы, шпалы и скрепления со складов в Зеленодольске и Екатеринбурге.
            Доставляем материалы на объект по железной дороге и автотранспортом.
          </p>
          <Link to="/delivery" className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-[#ff914d] hover:underline">
            Условия доставки <FiArrowRight aria-hidden="true" />
          </Link>
        </header>
        {status >= 500 || stories === null ? (
          <p role="alert">Не удалось загрузить поставки. <a className="text-primary underline" href="/postavki">Обновить страницу</a></p>
        ) : !stories ? (
          <p role="status">Загружаем поставки…</p>
        ) : stories.length > 0 ? (
          <div className="mb-8 space-y-10">
            {stories.map(story => <SupplyStory story={story} key={story.id} />)}
          </div>
        ) : null}
      </div>
    </Layout>
  )
}
