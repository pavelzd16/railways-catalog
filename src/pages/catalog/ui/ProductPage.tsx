import { useState } from 'react'
import { FiArrowRight, FiShoppingCart } from 'react-icons/fi'
import { Link, useParams } from 'react-router'
import { useCart } from '@/entities/cart'
import { cartSelection } from '@/entities/cart/model/cart-line'
import type { ProductDetailed } from '@/entities/product/api/product.api'
import { ProductCard } from '@/entities/product/ui/ProductCard'
import { AtlasLink } from '@/features/fastenings/FasteningAtlas'
import { kitForSku } from '@/shared/lib/kit-composition'
import { isPlate, railLots, saleTerms, showSaleTerms } from '@/shared/lib/catalog-sale'
import { isRailProduct } from '@/shared/lib/price-convert'
import { buildProductFaq } from '@/shared/lib/product-faq'
import { craneFastenerNativeSlug } from '@/shared/seo/crane-fastener-draft'
import { ProductAssembly } from '@/pages/drawings/EngineeringLinks'
import { Button } from '@/shared/ui/Button'
import { Layout } from '@/widgets/Layout'
import { KitComposition } from '@/widgets/kit-composition/KitComposition'
import { ProductActionBar } from '@/widgets/product-action-bar/ProductActionBar'
import { ProductFaq } from '@/widgets/product-faq/ProductFaq'
import { useProduct } from '../model/use-product'
import { CraneClamps, CraneJoints, CraneVariants, hasCraneJoints } from './CraneAccessories'
import { RelatedParts } from '@/features/kalkulyator/ui/RelatedParts'
import { ProductGallery } from './ProductGallery'
import { ProductOrder, useProductOrder } from './ProductOrder'
import { ProductRequestModal } from './ProductRequestModal'
import { productDetails } from './product-layout/details'
import { ProductDelivery } from './product-layout/ProductDelivery'
import { ProductHeading, R65Variants } from './product-layout/ProductHeading'
import { ProductFacts, ProductInfo } from './product-layout/ProductInfo'
import './product-card.css'

export function ProductPage() {
  const { productSlug } = useParams()
  const { product, loading, error } = useProduct(productSlug)

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto flex min-h-[400px] items-center justify-center px-4 py-8" role="status">
          <span className="sr-only">Загрузка товара</span>
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
        </div>
      </Layout>
    )
  }

  if (error || !product) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-foreground">{error ?? 'Товар не найден'}</h1>
          <Link to="/catalog" className="mt-4 inline-block text-primary hover:underline">
            ← Вернуться в каталог
          </Link>
        </div>
      </Layout>
    )
  }

  // У разных производителей может быть одинаковая маркировка.
  return <ProductOffers key={product.id + '/' + product.slug} product={product} />
}

function ProductOffers({ product }: { product: ProductDetailed }) {
  const lots = railLots(product)
  const [selected, setSelected] = useState('')
  const id = selected || lots.keys().next().value || ''
  const selector = lots.size > 1 && (
    <label className="flex flex-wrap items-center gap-2 text-sm font-semibold">
      Выберите партию
      <select className="min-h-11 max-w-full rounded-lg border border-border px-3" value={id}
        onChange={event => setSelected(event.target.value)}>
        {Array.from(lots.keys(), key => <option key={key} value={key}>{key}</option>)}
      </select>
    </label>
  )
  return <ProductContent key={id} product={lots.get(id) ?? product} selector={selector} />
}

type RequestKind = 'price' | 'specification'

function ProductContent({ product, selector }: { product: ProductDetailed; selector: React.ReactNode }) {
  const reference = product.categorySlug === craneFastenerNativeSlug
  const rail = isRailProduct(product)
  const { addToCart, storageReady } = useCart()
  const order = useProductOrder(product, reference)
  const terms = !reference && showSaleTerms(product)
  const askPrice = terms && !order.options.price
  const [requestText, setRequestText] = useState('')
  const [requestOpen, setRequestOpen] = useState(false)
  const [requestKind, setRequestKind] = useState<RequestKind>('specification')
  const [clamps, setClamps] = useState<string[]>([])
  const [joints, setJoints] = useState<string[]>([])
  const [delivery, setDelivery] = useState({ city: '', cut: false, fasteners: false })

  const details = productDetails(product)
  const kit = reference ? undefined : kitForSku(product.sku)
  const craneJoints = hasCraneJoints(product)
  const faq = reference ? [] : buildProductFaq(product)
  const similar = product.similarProducts ?? []

  const extras = [...clamps, ...joints]
  if (terms && product.condition === 'used' && rail) {
    const lot = saleTerms(product).lot
    if (lot) extras.push('Партия ' + lot)
    extras.push('Подтвердите длины, износ и остаток на дату расчёта')
  }
  if (delivery.cut) extras.push('Резка в размер')
  if (delivery.fasteners) extras.push('Крепёж — подобрать и рассчитать отдельной строкой')
  if (delivery.city.trim()) extras.push('Доставка — ' + delivery.city.trim())

  function openRequest(kind: RequestKind, text = '') {
    if (!order.valid) {
      const field = document.getElementById('quantity')
      field?.scrollIntoView({ block: 'center' })
      field?.focus({ preventScroll: true })
      return
    }
    setRequestText(text)
    setRequestKind(kind)
    setRequestOpen(true)
  }

  return (
    <Layout
      bottomBar={
        <ProductActionBar
          onPrice={() => openRequest('price')}
          onSpecification={() => openRequest('specification')}
        />
      }
    >
      <ProductRequestModal
        open={requestOpen}
        onOpenChange={setRequestOpen}
        product={product}
        reference={reference}
        kind={requestKind}
        lines={terms && order.cost != null
          ? [...order.lines, 'Ориентировочная стоимость без доставки — от ' + order.cost.toLocaleString('ru-RU') + ' ₽ с НДС 22%.']
          : order.lines}
        extras={requestText ? [...extras, requestText] : extras}
      />
      <div className="product-page">
        <ProductHeading product={product} reference={reference} />
        <div className="product-hero">
          <div className="flex min-w-0 flex-col">
            {reference && !product.images.length && !details.hasDrawing ? (
              <div className="product-marking">
                <span>Маркировка</span>
                <strong>{product.sku}</strong>
              </div>
            ) : (
              <ProductGallery product={product} />
            )}
            <CraneVariants product={product} />
            <R65Variants product={product} />
            <ProductFacts facts={details.facts} />
            {reference && <ProductAssembly slug={product.slug} />}
            <CraneClamps product={product} selected={clamps} onChange={setClamps} />
          </div>
          <ProductOrder selector={selector} product={product} reference={reference} order={order} onRequest={openRequest}>
            {!reference && (
              <Button type="button" variant="ghost" size="sm" className="mx-auto mt-1 flex text-sm text-muted-foreground"
                disabled={!storageReady || !order.valid} onClick={() => {
                  const selection = cartSelection(order)
                  if (selection) addToCart(product, terms && extras.length ? { ...selection, extras } : selection)
                }}>
                <FiShoppingCart aria-hidden /> В корзину
              </Button>
            )}
          </ProductOrder>
        </div>

        <p className="mb-4 text-xs text-muted-foreground min-[781px]:hidden">Информация, представленная на сайте, не является публичной офертой</p>
        <ProductInfo product={product} reference={reference} details={details}
          hasKit={!!kit || craneJoints} hasFaq={faq.length > 0} />
        {!reference && <AtlasLink sku={product.sku} />}
        {(kit || craneJoints) && (
          <div id="kit">
            {kit && <KitComposition kit={kit} />}
            {craneJoints && <CraneJoints product={product} selected={joints} onChange={setJoints} />}
          </div>
        )}

        {!reference && <RelatedParts product={product}/>}
        <div className="product-logistics print:hidden">
          <ProductDelivery rail={rail} plate={isPlate(product)} batch={order.batch} value={delivery} onChange={setDelivery} />
          {faq.length > 0 && <div id="faq"><ProductFaq items={faq} /></div>}
        </div>
        <div className="product-recap print:hidden">
          <div>
            <strong>{order.summary}</strong>
            <span className="mt-1 block text-sm text-muted-foreground">{product.title}</span>
          </div>
          <Button type="button" onClick={() => openRequest(askPrice ? 'price' : 'specification')}>
            {reference ? 'Запросить или подобрать крепление' : askPrice ? 'Запросить цену' : 'Сформировать заявку'} <FiArrowRight aria-hidden />
          </Button>
        </div>
        {similar.length > 0 && (
          <section className="border-t border-border pt-10 print:hidden">
            <h2 className="section-title mb-6">Похожие товары</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {similar.map(item => <ProductCard key={item.id} product={item} />)}
            </div>
          </section>
        )}
      </div>
    </Layout>
  )
}
