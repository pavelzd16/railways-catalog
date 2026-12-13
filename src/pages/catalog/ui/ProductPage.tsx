import { AtlasLink } from '@/features/fastenings/FasteningAtlas'
import { ProductGallery } from '@/entities/drawings/Viewer'
import { productSheets } from '@/entities/drawings/bindings'
import { formatSpec, paragraphs, plainText } from '@/shared/lib/plain-text'
import { useCart } from '@/entities/cart'
import { GostLinks } from '@/entities/normativ/ui/GostLinks'
import { ProductCard } from '@/entities/product/ui/ProductCard'
import {
  formatPrice,
  getConditionBadgeColor,
  getConditionLabel,
  getProductBreadcrumbs,
} from '@/shared/lib/catalog-helpers'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { priceUnitLabel } from '@/shared/lib/price-unit'
import { productPriceConversion } from '@/shared/lib/price-convert'
import { kitForSku } from '@/shared/lib/kit-composition'
import { buildProductFaq } from '@/shared/lib/product-faq'
import { splitSpecs } from '@/shared/lib/product-specs'
import { supplementalMass } from '@/shared/lib/catalog-mass'
import { isR65Offer, isR65Rail, R65_OFFERS, R65_PATH } from '@/shared/lib/r65-offers'
import { productPath } from '@/shared/seo/route-data'
import { FastenerProductTables } from './FastenerSelectionTables'
import { findFastener } from '../model/crane-fastener-markings'
import { craneFastenerNativeSlug } from '@/shared/seo/crane-fastener-draft'
import { ProductAssembly } from '@/pages/drawings/EngineeringLinks'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { PriceNote } from '@/shared/ui/PriceNote'
import { ProductImage } from '@/shared/ui/ProductImage'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import { Layout } from '@/widgets/Layout'
import { KitComposition } from '@/widgets/kit-composition/KitComposition'
import { ProductActionBar } from '@/widgets/product-action-bar/ProductActionBar'
import { ProductFaq } from '@/widgets/product-faq/ProductFaq'
import { VolumeTiers } from '@/widgets/volume-tiers/VolumeTiers'
import { PriceSwitch } from '@/widgets/price-switch/PriceSwitch'
import { useState } from 'react'
import { FiChevronDown, FiFileText, FiMessageSquare, FiSettings, FiShoppingCart, FiTruck } from 'react-icons/fi'
import { Link, useParams } from 'react-router'
import { useProduct } from '../model/use-product'

const specLabels: Record<string, string> = {
  type: 'Тип',
  steel: 'Марка стали',
  material: 'Материал',
  length: 'Длина',
  weight: 'Масса',
  diameter: 'Диаметр',
  thickness: 'Толщина',
  size: 'Размер',
  drive: 'Привод',
}

const REQUEST_TEXT = {
  price: { title: 'Узнать цену', description: 'Укажите объём партии — менеджер назовёт цену' },
  specification: { title: 'Запросить спецификацию', description: 'Свяжемся и уточним параметры партии' },
}

export function ProductPage() {
  const { productSlug } = useParams<{
    categorySlug: string
    subcategorySlug: string
    productSlug: string
  }>()

  const [requestFormOpen, setRequestFormOpen] = useState(false)
  // Заголовок формы — по нажатой кнопке; остаётся прежним, пока форма закрывается.
  const [requestKind, setRequestKind] = useState<keyof typeof REQUEST_TEXT>('specification')
  const openRequest = (kind: keyof typeof REQUEST_TEXT) => {
    setRequestKind(kind)
    setRequestFormOpen(true)
  }
  // Полный список характеристик раскрыт только у той карточки, где его открыли.
  const [openSpecsSlug, setOpenSpecsSlug] = useState<string | undefined>()
  const allSpecsOpen = openSpecsSlug === productSlug
  const { addToCart } = useCart()

  const {
    product,
    loading,
    error,
    selectedImage,
    setSelectedImage,
    railLength,
    setRailLength,
    weightPerMeter,
    defaultRailLength,
    totalWeight,
    tons,
    displaySpecs,
    selectedProductImage,
    similarProducts,
    isRail,
  } = useProduct(productSlug)

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto flex min-h-[400px] items-center justify-center px-4 py-8">
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
        </div>
      </Layout>
    )
  }

  if (error || !product) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-foreground">
            {error ?? 'Товар не найден'}
          </h1>
          <Link
            to="/catalog"
            className="mt-4 inline-block text-primary hover:underline"
          >
            ← Вернуться в каталог
          </Link>
        </div>
      </Layout>
    )
  }

  const handleAddToCart = () => {
    addToCart(product, 1)
  }

  const breadcrumbs = getProductBreadcrumbs(
    product,
    product.category?.name || 'Все',
    product.subcategory?.name,
  )

  const mass = supplementalMass(product)
  const visibleSpecs = mass ? [...displaySpecs, mass] : displaySpecs
  const { main: mainSpecs, rest: restSpecs } = splitSpecs(
    visibleSpecs.map((spec) => ({
      key: spec.id,
      label: specLabels[spec.id] ?? plainText(spec.label),
      value: formatSpec(spec.value, spec.unit),
    })),
  )
  if (product.category) {
    restSpecs.push({ key: '__category', label: 'Категория', value: product.category.name })
  }
  if (product.subcategory) {
    restSpecs.push({ key: '__subcategory', label: 'Подкатегория', value: product.subcategory.name })
  }
  const specRows = [...mainSpecs, ...restSpecs]
  if (product.categorySlug === craneFastenerNativeSlug) {
    const brand = String(product.specs?.find(spec => spec.id === 'brand')?.value ?? '')
    const item = findFastener(brand, product.sku ?? '')
    return (
      <Layout>
        <RequestFormModal
          key={product.id}
          open={requestFormOpen}
          onOpenChange={setRequestFormOpen}
          title="Запрос по креплению"
          description=""
          productName={product.title}
          fastenerRequest={{ marking: product.sku ?? '' }}
          attachments={false}
          submitLabel="Отправить запрос"
        />
        <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-10">
          <Breadcrumbs items={breadcrumbs} />
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-3xl font-black leading-tight tracking-tight text-foreground md:text-4xl">{product.title}</h1>
            <Button type="button" className="w-full sm:w-auto" onClick={() => setRequestFormOpen(true)}>
              <FiMessageSquare aria-hidden="true" />
              Запросить или подобрать крепление
            </Button>
          </div>
          <div className="grid items-start gap-8 lg:grid-cols-2">
            <section aria-labelledby="fastener-specs" className="min-w-0">
              <ProductAssembly slug={product.slug} />
              <h2 id="fastener-specs" className="mb-4 text-2xl font-bold text-foreground">Характеристики</h2>
              <dl className="overflow-hidden rounded-lg border border-border bg-card">
                {specRows.map((row) => (
                  <div key={row.key} className="flex items-start justify-between gap-6 border-b border-border px-4 py-3 last:border-b-0">
                    <dt className="text-sm text-muted-foreground">{row.label}</dt>
                    <dd className="min-w-0 break-words text-right text-sm font-medium text-foreground">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section aria-labelledby="fastener-description" className="min-w-0">
              <h2 id="fastener-description" className="mb-4 text-2xl font-bold text-foreground">Описание</h2>
              <div className="space-y-3 leading-7 text-muted-foreground">
                {paragraphs(product.description ?? '').map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </div>
              {item && <FastenerProductTables item={item} />}
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Итоговый подбор выполняют по проектным нагрузкам, типу опоры и чертежу узла.
              </p>
            </section>
          </div>
        </div>
      </Layout>
    )
  }
  const kit = kitForSku(product.sku)
  const priceConversion = productPriceConversion(product)
  // Прячем хвост, только когда под кнопкой хотя бы три строки: ради одной-двух кнопка лишняя.
  // Скрытые строки остаются в HTML — поисковики видят все характеристики.
  const specsCollapsible = restSpecs.length >= 3
  const specsCollapsed = specsCollapsible && !allSpecsOpen

  return (
    <Layout
      bottomBar={
        <ProductActionBar
          onPrice={() => openRequest('price')}
          onSpecification={() => openRequest('specification')}
        />
      }
    >
      <RequestFormModal
        open={requestFormOpen}
        onOpenChange={setRequestFormOpen}
        productId={product.id}
        productName={`${product.title} · ${getConditionLabel(product.condition)}`}
        {...REQUEST_TEXT[requestKind]}
      />

      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-10">
        {/* Приписка нарочно еле заметна: юридическая оговорка, а не призыв к действию. */}
        <div className="mb-6 flex flex-col lg:mb-0 lg:flex-row lg:items-baseline lg:justify-between lg:gap-8">
          <Breadcrumbs items={breadcrumbs} />

          <p className="-mt-4 text-[11px] uppercase tracking-wide text-muted-foreground/60 lg:mt-0 lg:shrink-0 lg:text-right">
            Информация, представленная на сайте, не является публичной офертой
          </p>
        </div>

        <div className="mb-14 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="min-w-0">
            <ProductGallery key={product.sku} views={productSheets(product)} thumbnails={product.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {product.images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition-colors ${
                        selectedImage === index
                          ? 'border-primary'
                          : 'border-transparent hover:border-primary'
                      }`}
                    >
                      <ProductImage
                        src={getImageUrl(image)}
                        alt={`${product.title}, фото ${index + 1}`}
                        sizes="80px"
                        className="h-full w-full object-contain"
                        fallbackClassName="h-full w-full"
                        iconClassName="h-8 w-8"
                      />
                    </button>
                  ))}
                </div>
            )}>
              <div className="mb-4 aspect-4/3 overflow-hidden rounded-xl border border-border bg-white">
                <ProductImage
                  src={getImageUrl(selectedProductImage)}
                  alt={product.title}
                  sizes="(min-width: 1024px) 600px, calc(100vw - 34px)"
                  className="h-full w-full object-contain"
                  fallbackClassName="h-full w-full"
                  iconClassName="h-24 w-24"
                />
              </div>
            </ProductGallery>

            {/* preload="metadata": ролик не качается, пока его не включат; #t=0.1 — первый кадр вместо чёрного окна в Safari. */}
            {product.video && (
              <video
                controls
                playsInline
                preload="metadata"
                src={`${getImageUrl(product.video)}#t=0.1`}
                aria-label={`Видео: ${product.title}`}
                className="mt-4 w-full rounded-xl border border-border bg-muted"
              />
            )}
          </div>

          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <span
                className={`rounded-md border px-2 py-1 text-xs font-medium ${getConditionBadgeColor(
                  product.condition,
                )}`}
              >
                {getConditionLabel(product.condition)}
              </span>

              <span className="text-sm text-muted-foreground">
                Артикул: {product.sku}
              </span>
            </div>

            <h1 className="mb-4 text-3xl font-black leading-tight tracking-tight text-foreground md:text-4xl">
              {product.title}
            </h1>

            {isR65Rail(product) && (
              <Link to={R65_PATH + '?sku=' + encodeURIComponent(product.sku)}
                className="mb-4 inline-flex items-center gap-2 font-semibold text-primary hover:underline">
                Сравнить все Р65 и рассчитать партию →
              </Link>
            )}
            {isR65Offer(product.slug) && (
              <nav aria-label="Состояние рельса Р65" className="mb-6 rounded-lg border border-border p-4">
                <p className="mb-3 text-sm font-semibold">Выберите состояние</p>
                <div className="flex flex-wrap gap-2">
                  {R65_OFFERS.map(offer => (
                    <Link key={offer.slug} to={productPath(offer)} aria-current={offer.slug === product.slug ? 'page' : undefined}
                      className={`rounded-lg border px-4 py-3 text-sm font-semibold ${offer.slug === product.slug ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary'}`}>
                      {offer.label}
                    </Link>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">У каждого варианта своя цена и наличие. Выбранное состояние будет указано в заявке.</p>
              </nav>
            )}

            {product.gost && (
              <p className="mb-5 text-sm text-muted-foreground">
                <GostLinks gost={product.gost} normDocs={product.normDocs} />
              </p>
            )}

            <div className="mb-5">
              {/* «Цена зависит от партии» — в строке цены, а не отдельной строкой под ней (04.11.2026). */}
              {!product.price ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-2xl font-bold text-primary">
                    По запросу
                  </span>
                  <PriceNote variant="chip" />
                </div>
              ) : priceConversion ? (
                <PriceSwitch
                  key={product.slug}
                  conversion={priceConversion}
                  badge={<PriceNote variant="chip" />}
                />
              ) : (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-primary">
                      от {formatPrice(product.price)} ₽
                    </span>

                    {priceUnitLabel(product.specs) && (
                      <span className="text-sm text-muted-foreground">
                        {priceUnitLabel(product.specs)}
                      </span>
                    )}
                  </span>
                  <PriceNote variant="chip" />
                </div>
              )}
            </div>

            <VolumeTiers
              categorySlug={product.category?.slug}
              subcategorySlug={product.subcategory?.slug}
              className="mb-6"
              onRequest={() => openRequest('price')}
            />

            <div className="mb-6 rounded-lg bg-muted p-4">
              <div className="mb-1 text-sm text-muted-foreground">Наличие</div>

              <div className="font-bold text-foreground">
                {product.stock > 100
                  ? '✓ В наличии, отгрузка 1-3 дня'
                  : product.stock > 0
                    ? `✓ ${isR65Rail(product) ? 'В наличии' : 'Остаток'}: ${product.stock} шт`
                    : 'Под заказ, срок 7-14 дней'}
              </div>
            </div>

            <div className="mb-6">
              <div className="mb-4 flex items-center gap-2">
                <FiSettings className="h-5 w-5 text-primary" />

                <h2 className="text-2xl font-bold text-foreground">
                  Характеристики
                </h2>
              </div>

              <div className="overflow-hidden rounded-lg border border-border bg-card">
                {specRows.map((row, index) => (
                  <div
                    key={row.key}
                    className={`${
                      specsCollapsed && index >= mainSpecs.length ? 'hidden' : 'flex'
                    } items-center justify-between gap-6 border-b border-border px-4 py-3 last:border-b-0`}
                  >
                    <span className="text-sm text-muted-foreground">
                      {row.label}
                    </span>

                    <span className="text-right text-sm font-medium text-foreground">
                      {row.value}
                    </span>
                  </div>
                ))}

                {specsCollapsible && (
                  <button
                    type="button"
                    aria-expanded={allSpecsOpen}
                    onClick={() => setOpenSpecsSlug(allSpecsOpen ? undefined : productSlug)}
                    className="flex min-h-11 w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-muted"
                  >
                    {allSpecsOpen ? 'Свернуть' : `Все характеристики (${specRows.length})`}

                    <FiChevronDown
                      aria-hidden
                      className={`h-4 w-4 transition-transform ${allSpecsOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={() => openRequest('specification')}
                className="flex-1"
              >
                Запросить спецификацию
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={handleAddToCart}
              >
                <FiShoppingCart className="h-5 w-5" />
                <span>В корзину</span>
              </Button>
            </div>
          </div>
        </div>

        <section className="mb-12 border-t border-border pt-10">
          <div className="mb-5 flex items-center gap-2">
            <FiFileText className="h-5 w-5 text-primary" />

            <h2 className="section-title">Описание</h2>
          </div>

          <div className="max-w-4xl text-base leading-7 text-muted-foreground">
            {(
              paragraphs(product.description || `${product.title} — высококачественная продукция, соответствующая всем требованиям ГОСТ и техническим условиям. Изделие прошло обязательную сертификацию и готово к отгрузке.`)
            ).map((paragraph, index) => (
              <p key={index} className="mb-4">
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        <AtlasLink sku={product.sku} />
        {kit && <KitComposition kit={kit} />}

        <section className="mb-12 border-t border-border pt-10">
          <div className="mb-5 flex items-center gap-2">
            <FiTruck className="h-5 w-5 text-primary" />

            <h2 className="section-title">Доставка и оплата</h2>
          </div>

          {/* Общий для всех товаров текст держим коротким и вне блока «Описание»:
              одинаковые абзацы на сотнях карточек делают страницы похожими для поисковиков. */}
          <div className="max-w-4xl text-base leading-7 text-muted-foreground">
            <p className="mb-4">
              Поставляем по России и в страны СНГ ж/д, автомобильным и смешанным
              транспортом, возможен самовывоз со склада в Зеленодольске, упаковка
              и консервация груза. Отгрузка в течение 1-3 дней при наличии.
              Условия оплаты обсуждаются, постоянным клиентам — скидки.
            </p>

            <Link
              to="/delivery"
              className="inline-block font-medium text-primary hover:underline"
            >
              Подробнее о доставке →
            </Link>
          </div>
        </section>

        {isRail && (
          <section className="mb-12 rounded-xl border border-border bg-card p-6">
            <h2 className="mb-5 text-xl font-bold text-foreground">
              Калькулятор массы рельса
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Тип рельса
                </label>

                <div className="flex h-11 items-center rounded-lg border border-border bg-muted/50 px-4 text-sm text-foreground">
                  {product.specs?.find((spec) => spec.id === 'type')?.value ??
                    product.title}
                </div>
              </div>

              <div>
                <label
                  htmlFor="rail-length"
                  className="mb-1 block text-xs font-medium text-muted-foreground"
                >
                  Длина, м
                </label>

                <Input
                  id="rail-length"
                  type="number"
                  min="0"
                  step="0.1"
                  value={railLength}
                  onChange={(event) => setRailLength(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Итого
                </label>

                <div className="flex h-11 items-center rounded-lg bg-muted px-4 font-bold text-foreground">
                  {totalWeight.toFixed(1)} кг ({tons.toFixed(3)} т)
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              Расчёт выполнен исходя из массы {weightPerMeter} кг/м.
              {defaultRailLength
                ? ` Стандартная длина товара: ${defaultRailLength} м.`
                : ''}
            </p>
          </section>
        )}

        <ProductFaq items={buildProductFaq(product)} />

        {similarProducts.length > 0 && (
          <section className="border-t border-border pt-10">
            <h2 className="section-title mb-6">Похожие товары</h2>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {similarProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </Layout>
  )
}
