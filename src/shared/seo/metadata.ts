import { profileDescription } from '../lib/profile-description.ts'
import { publicSpecs } from '../lib/public-specs.ts'
import { storefrontImages } from '../lib/rail-covers.ts'
import { guidePath, findGuide, picture, productExample } from '../../features/connections/guide.ts'
import { fasteningAt, fastenings, atlasPath } from '../../features/fastenings/registry.ts'
import { libraryPath, comparePath, findDrawing, filePath, dimensions } from '../../entities/drawings/library.ts'
import { newsPath, newsImage, newsUrl, findNews, archive } from '../../entities/news/archive.ts'
import { plainText } from '../lib/plain-text.ts'
import { primaryRailPrice } from '../lib/price-convert.ts'
import { R65_PATH } from '../lib/r65-offers.ts'
import { cover, directions, findProduction, productionPath, productionUrl } from '../../entities/production/directions.ts'
import { PHONE_CITY, PHONE_FREE, PHONE_MOBILE } from '../lib/phones.ts'
import { buildProductFaq, type FaqItem } from '../lib/product-faq.ts'
import { SITE_FAQ } from '../lib/site-faq.ts'
import { splitArticleBody } from '../../entities/article/lib/article-body.ts'
import { articlesPage, catalogPath, catalogSelection, detailRoute, isKnownPath, productPath, type PageData } from './route-data.ts'
import { catalogMeta, pageMeta, type MetaPair } from './meta-traer.ts'
import { craneFastenerDescription, craneFastenerNativeSlug, craneFastenerSectionMeta } from './crane-fastener-draft.ts'

export type Metadata = { title: string; description: string; socialDescription: string; canonical: string | null; robots: string; image: string; jsonLd: Record<string, unknown>[] }
// Title и description страниц, услуг, каталога и товаров — из таблицы мета-тегов (meta-traer.ts, meta-tovary.ts).
// Ниже — запасные шаблоны в том же стиле: для корзины и для того, что появится на сайте позже таблицы.
const pages: Record<string, MetaPair> = {
  [guidePath]: ['Крепления рельсов и стыки в 3D — подбор и расчёт крепежа | ПроРельс', 'Подберите планки или эластичные прижимы по профилю рельса. Сравните стыки, рассчитайте количество крепежа и скачайте спецификацию узла в PDF.'],
  '/postavki': ['Наши поставки — рельсы, шпалы и скрепления | ПроРельс', 'Поставки рельсов, шпал и скреплений со складов в Зеленодольске и Екатеринбурге. Доставка на объект по железной дороге и автотранспортом.'],
  [productionPath]: ['Наше производство — изделия для железнодорожных и крановых путей | ПроРельс', 'Изготовление термостыков, упоров, планок, крюков, болтов и деталей по чертежам. Подготовка рельсов по размерам заказчика. Соберите заявку на расчёт партии.'],
  [R65_PATH]: ['Рельсы Р65 новые и старогодные — цены за тонну и штуку | ПроРельс', 'Сравните исполнения Р65 по состоянию, длине, цене и наличию. Рассчитайте число рельсов, массу и стоимость партии, посмотрите чертёж профиля и оба ГОСТа.'],
  [newsPath]: ['Новости #ПроРельсы | ПроРельс', 'Новости железнодорожной отрасли, трамвайных и крановых путей. Строительство, ремонт, производство рельсов и изменения нормативов с датами и источниками.'],
  [libraryPath]: ['Чертежи и размеры рельсов, накладок и крепежа | ПроРельс', 'Чертежи рельсов, подкладок и деталей стыка. Сравнение размеров, интерактивные 3D-модели и схемы узлов КБ-65, ЖБР-65ПШ и АРС-4. Скачать PDF, SVG и GLB.'],
  [comparePath]: ['Сравнение профилей рельсов по размерам | ПроРельс', 'Сравните поперечные сечения двух рельсов в одном масштабе по высоте, ширине головки и подошвы, толщине шейки.'],
  '/stati': ['Статьи о материалах ВСП: рельсы, шпалы, стрелочные переводы | ПроРельс', 'Полезные материалы о верхнем строении пути: как выбрать рельсы, шпалы, скрепления и стрелочные переводы, что проверить и что указать в заявке.'],
  '/normativ': ['ГОСТы и нормативы на материалы ВСП: рельсы, шпалы, крепёж | ПроРельс', 'Справочник ГОСТ, ТУ и документов РЖД на рельсы, шпалы, скрепления и крановые пути: что действует, чем заменено, с файлом для скачивания.'],
  '/faq': ['Частые вопросы: заказ рельсов и материалов ВСП | ПроРельс', 'Где заказать рельсы, шпалы, стрелочные переводы и путевой крепёж ПроРельс с доставкой по России и СНГ: ассортимент, адрес склада, телефоны и почта отдела продаж.'],
  '/prays': ['Прайс-лист на рельсы, шпалы и материалы ВСП | ПроРельс', 'Цены на материалы верхнего строения пути, масса, ГОСТ и наличие. Поиск по артикулу и названию, скачивание прайса ПроРельс в Excel.'],
  '/cart': ['Корзина — заявка на материалы | ПроРельс', 'Выбранные материалы и количество для заявки в ПроРельс. Укажите контакты, чтобы согласовать стоимость и поставку.'],
}
const notFound: MetaPair = ['Страница не найдена | ПроРельс', 'Страница не найдена. Перейдите в каталог материалов или свяжитесь с ПроРельс.']

// Бренд в title/description — ПроРельс (с 19.10.2026, таблица мета-тегов); организация в разметке — юрлицо ООО «ИНВИА».
const company = { '@type': 'Organization', name: 'ИНВИА', legalName: 'ООО «ИНВИА»', taxID: '1648052000' }

const faqPage = (faq: FaqItem[]) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })) })

/** Хлебные крошки в JSON-LD: пара [название, путь]; у последнего пункта путь можно не указывать. */
const breadcrumbList = (siteUrl: string, items: [string, string?][]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, ...(path ? { item: siteUrl + path } : {}) })),
})

const brandLabels = ['марка', 'бренд', 'производитель']

const summary = (value: string) => { const text = plainText(value); return text.length <= 170 ? text : text.slice(0, 167).replace(/\s+\S*$/, '') + '…' }

/** `products` — мета товаров из meta-tovary.ts: сервер передаёт её всегда, браузер — когда догрузит. */
export function getMetadata(urlValue: string, data: PageData, products: Record<string, MetaPair> = {}): Metadata {
  const url = new URL(urlValue, data.siteUrl)
  const path = url.pathname.replace(/\/$/, '') || '/'
  let [title, description] = pageMeta[path] ?? pages[path] ?? notFound
  let canonicalPath = path
  let noindex = data.status >= 400 || path === '/cart' || path.startsWith('/admin') || !isKnownPath(path)
  const jsonLd: Record<string, unknown>[] = []
  let image = `${data.siteUrl}/logo.png`
  if (path.startsWith('/admin')) [title, description] = ['Управление сайтом | ПроРельс', 'Вход в панель управления ПроРельс.']
  const drawing = findDrawing(path)
  const guide = findGuide(path)
  if (guide && data.status < 400) {
    title = guide.title + ' — ' + guide.detail + ' | ПроРельс'
    description = guide.summary
    image = data.siteUrl + picture(guide.first.id,'assembly')
    jsonLd.push({ '@context': 'https://schema.org', '@type': 'WebPage', name: guide.title, description,
      url: data.siteUrl + path, publisher: company, primaryImageOfPage: { '@type':'ImageObject', contentUrl:image, width:1200, height:800 } })
  } else if (path === guidePath && data.status < 400) {
    image = data.siteUrl + picture('planki-kr70-1','assembly')
    jsonLd.push({ '@context':'https://schema.org', '@type':'CollectionPage', name:title, description, image, url:data.siteUrl + path })
  }
  const direction = findProduction(path)
  if (direction && data.status < 400) {
    title = direction.title + ' — производство на заказ | ПроРельс'
    description = direction.summary
    image = new URL(direction.image, data.siteUrl).href
    jsonLd.push({ '@context': 'https://schema.org', '@type': 'Service', name: direction.title,
      provider: company, description, image, url: data.siteUrl + path })
  } else if (path === productionPath && data.status < 400) {
    image = new URL(cover, data.siteUrl).href
    jsonLd.push({
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Наше производство',
      description, image, url: data.siteUrl + path, publisher: company,
      mainEntity: { '@type': 'ItemList', itemListElement: directions.map((item, index) => ({
        '@type': 'ListItem', name: item.title, position: index + 1, url: data.siteUrl + productionUrl(item),
      })) },
    })
  }
  const story = findNews(path)
  if (story && data.status < 400) {
    title = story.title + ' | ПроРельс'
    description = story.lead
    image = data.siteUrl + newsImage(story)
    jsonLd.push({
      '@context': 'https://schema.org', '@type': 'NewsArticle', headline: story.title, description, image,
      url: data.siteUrl + path, articleSection: story.topic, inLanguage: 'ru', publisher: company, author: company,
      isBasedOn: { '@type': 'CreativeWork', url: story.source, datePublished: story.date, publisher: { '@type': 'Organization', name: story.media } },
    })
  } else if (path === newsPath && data.status < 400) {
    if (archive.length) image = data.siteUrl + newsImage(archive[0])
    jsonLd.push({
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: data.siteUrl + path,
      mainEntity: { '@type': 'ItemList', itemListElement: archive.map((item, index) => ({
        '@type': 'ListItem', position: index + 1, name: item.title, url: data.siteUrl + newsUrl(item),
      })) },
    })
  }
  if (drawing && data.status < 400) {
    title = drawing.heading + (!drawing.norm ? ' · ' : ' с размерами по ') + drawing.standard + ' | ПроРельс'
    description = drawing.parts ? drawing.heading + '. ' + drawing.subtitle + '. Схема состава и разборная 3D-модель. Скачать PDF, SVG или GLB.'
      : drawing.kind + ' ' + drawing.code + '. ' + drawing.subtitle + ', ' + dimensions(drawing) + '. Размеры в мм. Скачать чертёж в PDF или SVG.'
    image = data.siteUrl + picture(drawing.slug,'iso')
    jsonLd.push({ '@context': 'https://schema.org', '@type': 'ImageObject', name: drawing.heading, description,
      url: data.siteUrl + path, contentUrl: data.siteUrl + filePath(drawing.slug), thumbnailUrl: image, encodingFormat: 'image/svg+xml', publisher: company })
  }
  const fastening = fasteningAt(path)
  if (fastening && data.status < 400) {
    title = path === '/atlas' ? 'Атлас рельсовых скреплений в 3D — КБ-65, КД, АРС, ЖБР | ПроРельс' : 'Рельсовое скрепление ' + fastening.name + ' в 3D — состав и детали | ПроРельс'
    description = 'Интерактивная модель ' + fastening.name + '. ' + fastening.description
    image = data.siteUrl + '/atlas/' + fastening.slug + '.webp'
    if (data.status < 400) {
      const atlasHome = atlasPath(fastenings[0])
      jsonLd.push(breadcrumbList(data.siteUrl, path === atlasHome
        ? [['Главная', '/'], ['Атлас скреплений', atlasHome]]
        : [['Главная', '/'], ['Атлас скреплений', atlasHome], ['Скрепление ' + fastening.name, path]]))
      jsonLd.push({ '@context': 'https://schema.org', '@type': 'ImageObject', name: 'Скрепление ' + fastening.name + ' — 3D-модель узла', description,
        url: data.siteUrl + path, contentUrl: image, thumbnailUrl: image, encodingFormat: 'image/webp', publisher: company })
      jsonLd.push({ '@context': 'https://schema.org', '@type': 'ImageObject', name: 'Скрепление ' + fastening.name + ' — схема деталей', description: fastening.description,
        url: data.siteUrl + path, contentUrl: data.siteUrl + '/atlas/' + fastening.slug + '-parts.webp', encodingFormat: 'image/webp', publisher: company })
    }
  }
  if (path === libraryPath && data.status < 400) {
    jsonLd.push({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: data.siteUrl + path, publisher: company })
  }
  const selection = catalogSelection(path)
  if (selection) {
    const category = data.categories?.find((item) => item.slug === selection.categorySlug)
    const subcategory = category?.subcategories?.find((item) => item.slug === selection.subcategorySlug)
    const params = new URLSearchParams()
    if (category) {
      const label = subcategory?.name ?? category.name
      ;[title, description] = category.slug === craneFastenerNativeSlug
        ? craneFastenerSectionMeta[subcategory?.slug ?? ''] ?? [`${label} | ПроРельс`, craneFastenerDescription]
        : catalogMeta[subcategory ? `${category.slug}/${subcategory.slug}` : category.slug] ?? [
        `${label}: купить, цена | ПроРельс`,
        subcategory ? `${label}: позиции каталога ПроРельс, ГОСТ и технические характеристики. Цена по запросу, доставка по России и СНГ.` : category.description,
      ]
      canonicalPath = catalogPath(category.slug, subcategory?.slug)
    } else [title, description] = pageMeta['/catalog'] ?? [title, description]
    const page = Number(url.searchParams.get('page'))
    if (Number.isInteger(page) && page > 1) {
      params.set('page', String(page))
      title = title.endsWith(' | ПроРельс') ? title.replace(/ \| ПроРельс$/, ` — страница ${page} | ПроРельс`) : `${title} — страница ${page}`
      description += ` Страница ${page}.`
    }
    canonicalPath += params.size ? `?${params}` : ''
    // Поиск, фильтры и сортировка (?search=, ?gost=, ?sort=…) — варианты раздела, а не страницы: в индекс не пускаем.
    noindex ||= [...url.searchParams.keys()].some((key) => !['page', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].includes(key))
    noindex ||= (!!selection.categorySlug && !category) || (!!selection.subcategorySlug && !subcategory)
    if (data.status === 404) [title, description] = notFound
    // Список товаров раздела в разметке: поисковик видит состав страницы и ссылки на каждую карточку.
    const list = data.catalog?.response
    if (data.status < 400 && list?.items.length) {
      const offset = (list.pagination.page - 1) * list.pagination.limit
      jsonLd.push({
        '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: data.siteUrl + canonicalPath,
        isPartOf: { '@type': 'WebSite', name: 'ПроРельс', url: data.siteUrl },
        mainEntity: { '@type': 'ItemList', numberOfItems: list.pagination.total, itemListElement: list.items.map((item, index) => ({
          '@type': 'ListItem', position: offset + index + 1, name: plainText(item.title), url: data.siteUrl + productPath(item),
        })) },
      })
    }
  }
  if (path === '/stati') {
    // Список статей: пагинация как в каталоге, любые другие параметры (?sort=, ?search=…) — варианты списка, не страницы.
    const page = articlesPage(url.searchParams)
    if (page > 1) {
      canonicalPath += `?page=${page}`
      title = title.replace(/ \| ПроРельс$/, ` — страница ${page} | ПроРельс`)
      description += ` Страница ${page}.`
    }
    noindex ||= [...url.searchParams.keys()].some((key) => !['page', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].includes(key))
    if (data.status === 404) [title, description] = notFound
    else jsonLd.push({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: data.siteUrl + canonicalPath, isPartOf: { '@type': 'WebSite', name: 'ПроРельс', url: data.siteUrl }, publisher: company })
  }
  if (path === '/normativ' || path === '/prays' || path === R65_PATH) {
    // Варианты списка с фильтрами не индексируем. Канонический адрес ведёт на полный список.
    noindex ||= [...url.searchParams.keys()].some((key) => !['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].includes(key))
    if (data.status === 404) [title, description] = notFound
    else jsonLd.push({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: data.siteUrl + canonicalPath, isPartOf: { '@type': 'WebSite', name: 'ПроРельс', url: data.siteUrl }, publisher: company })
  }
  const route = detailRoute(path)
  if (route?.kind === 'product' && data.product?.slug === route.slug) {
    const product = data.product
    const productTitle = plainText(product.title)
    const productText = plainText(profileDescription(product))
    const reference = product.categorySlug === craneFastenerNativeSlug
    ;[title, description] = reference
      ? [`${productTitle} | ПроРельс`, productText || craneFastenerDescription]
      : products[product.slug] ?? [`${productTitle}: купить, цена | ПроРельс`, `${productTitle}. Материалы ВСП в каталоге ПроРельс. Цена по запросу, отгрузка от 48 часов, доставка по России и СНГ.`]
    // descriptionTags — слова для поиска по сайту (ошибки, сленг, «р18» к «Р-18»); в мета-теги их не пускаем.
    canonicalPath = productPath(product)
    const photos = storefrontImages(product)
    if (photos[0]) image = new URL(photos[0], data.siteUrl).href
    const example = reference && productExample(product.slug)
    if (example && !photos[0]) image = data.siteUrl + picture(example.id,'assembly')
    const condition = { new: 'https://schema.org/NewCondition', used: 'https://schema.org/UsedCondition' }[String(product.condition).toLowerCase()]
    const properties = [...(product.gost ? [{ '@type': 'PropertyValue', name: 'ГОСТ', value: plainText(product.gost) }] : []), ...publicSpecs(product.specs).filter((spec) => !product.gost || plainText(spec.label).toLocaleLowerCase('ru') !== 'гост').map((spec) => ({ '@type': 'PropertyValue', name: plainText(spec.label), value: plainText(spec.value), ...(plainText(spec.unit) ? { unitText: plainText(spec.unit) } : {}) }))].filter((item) => item.name && item.value)
    const brand = plainText((product.specs ?? []).find((spec) => brandLabels.includes(plainText(spec.label).toLocaleLowerCase('ru')))?.value ?? '')
    const images = photos.length ? photos.map((item) => new URL(item, data.siteUrl).href) : image.endsWith('/logo.png') ? [] : [image]
    // Product выводится у каждой карточки, в том числе без цены: такой Offer несёт priceSpecification «Цена по запросу»
    // (ТЗ SEO-проверки 15.12.2026; Яндекс принимает, Google покажет предупреждение об отсутствии price).
    const railPrice = primaryRailPrice(product)
    const priced = !!product.price && product.price > 0
    jsonLd.push({
      '@context': 'https://schema.org', '@type': 'Product', name: productTitle, sku: plainText(product.sku), url: data.siteUrl + canonicalPath,
      ...(brand ? { brand: { '@type': 'Brand', name: brand } } : {}),
      ...(productText ? { description: productText } : {}),
      ...(images.length ? { image: images } : {}),
      ...(product.category?.name ? { category: [product.category.name, product.subcategory?.name].filter(Boolean).map((item) => plainText(item as string)).join(' / ') } : {}),
      ...(condition ? { itemCondition: condition } : {}),
      ...(properties.length ? { additionalProperty: properties } : {}),
      offers: {
        '@type': 'Offer',
        ...(priced ? { price: railPrice?.price ?? product.price } : {}),
        priceCurrency: 'RUB',
        ...(railPrice ? {
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: railPrice.price,
            priceCurrency: 'RUB',
            referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitText: railPrice.unit.replace(/^за /, '') },
          },
        } : !priced ? {
          priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'RUB', description: 'Цена по запросу' },
        } : {}),
        availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/BackOrder',
        url: data.siteUrl + canonicalPath,
        ...(condition ? { itemCondition: condition } : {}),
        seller: company,
      },
    })
    // Те же пары, что в блоке «Частые вопросы» карточки: одна функция на оба места, разойтись им негде.
    const faq = reference ? [] : buildProductFaq(product)
    if (faq.length) jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })) })
    const categoryName = product.category?.name ? plainText(product.category.name) : ''
    const subcategoryName = product.subcategorySlug && product.subcategory?.name ? plainText(product.subcategory.name) : ''
    jsonLd.push(breadcrumbList(data.siteUrl, [
      ['Главная', '/'], ['Каталог', '/catalog'],
      ...(categoryName ? [[categoryName, catalogPath(product.categorySlug)] as [string, string]] : []),
      ...(categoryName && subcategoryName ? [[subcategoryName, catalogPath(product.categorySlug, product.subcategorySlug)] as [string, string]] : []),
      [productTitle, canonicalPath],
    ]))
  } else if (route?.kind === 'service' && data.service?.slug === route.slug) {
    const service = data.service
    ;[title, description] = pageMeta[`/services/${service.slug}`] ?? [`${plainText(service.title)}: услуга и расчёт стоимости | ПроРельс`, `${plainText(service.title)}. ${plainText(service.description)} Отправьте заявку в ПроРельс для расчёта стоимости.`]
    canonicalPath = `/services/${encodeURIComponent(service.slug)}`
    if (service.image) image = new URL(service.image, data.siteUrl).href
    jsonLd.push({ '@context': 'https://schema.org', '@type': 'Service', name: plainText(service.title), description: plainText(service.fullDescription || service.description), url: data.siteUrl + canonicalPath, provider: { ...company, url: data.siteUrl } })
  } else if (route?.kind === 'article' && data.article?.slug === route.slug) {
    const article = data.article
    const articleTitle = plainText(article.title)
    // Бренд уже есть в title (в т.ч. «#ПроРельс» в середине) — второй раз не дописываем.
    title = articleTitle.includes('ПроРельс') ? articleTitle : `${articleTitle} | ПроРельс`
    description = plainText(article.description)
    canonicalPath = `/stati/${encodeURIComponent(article.slug)}`
    if (article.image) image = new URL(article.image, data.siteUrl).href
    const articleUrl = data.siteUrl + canonicalPath
    jsonLd.push({
      '@context': 'https://schema.org', '@type': 'Article', headline: plainText(article.h1), description, url: articleUrl, mainEntityOfPage: articleUrl,
      datePublished: article.publishedAt, dateModified: article.updatedAt, author: company, publisher: company,
      ...(article.image ? { image: [image] } : {}),
    })
    // Хлебные крошки размечены microdata в Breadcrumbs — в JSON-LD их не дублируем.
    const faq = splitArticleBody(article.body).faq
    if (faq.length) jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })) })
  } else if (route?.kind === 'normativ' && data.normativ?.slug === route.slug) {
    const document = data.normativ
    const documentTitle = plainText(document.title)
    title = documentTitle.endsWith('ПроРельс') ? documentTitle : `${documentTitle} | ПроРельс`
    description = plainText(document.description)
    canonicalPath = `/normativ/${encodeURIComponent(document.slug)}`
    const documentUrl = data.siteUrl + canonicalPath
    jsonLd.push({
      '@context': 'https://schema.org', '@type': 'Article', headline: plainText(document.h1), description, url: documentUrl, mainEntityOfPage: documentUrl,
      datePublished: document.publishedAt, dateModified: document.updatedAt, author: company, publisher: company,
    })
    const faq = splitArticleBody(document.body).faq
    if (faq.length) jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })) })
  } else if (route) {
    title = data.status === 404 ? (route.kind === 'product' ? 'Товар не найден | ПроРельс' : route.kind === 'article' ? 'Статья не найдена | ПроРельс' : route.kind === 'normativ' ? 'Документ не найден | ПроРельс' : 'Услуга не найдена | ПроРельс') : 'Загрузка страницы | ПроРельс'
    description = data.status >= 500 ? 'Не удалось загрузить данные. Повторите попытку позже.' : 'Каталог материалов и услуг ПроРельс.'
  }
  if (data.status >= 500) title = 'Страница временно недоступна | ПроРельс'
  if (path === '/faq' && data.status < 400) jsonLd.push(faqPage(SITE_FAQ))
  if (path === '/') jsonLd.push({ '@context': 'https://schema.org', ...company, url: data.siteUrl, logo: `${data.siteUrl}/logo.png`, telephone: [PHONE_FREE, PHONE_CITY, PHONE_MOBILE].filter(Boolean), email: 'zakaz@prorelsa.ru' })
  const socialDescription = summary(description)
  const canonical = data.status === 404 ? null : data.siteUrl + canonicalPath
  return { title, description: socialDescription, socialDescription, canonical, robots: noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large', image, jsonLd }
}
