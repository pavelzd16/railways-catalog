import type { Product } from '@/entities/product/model/types'
import { isRailProduct } from '@/shared/lib/price-convert'
import { saleTerms } from '@/shared/lib/catalog-sale'

export function SaleTerms({ product, request }: { product: Product; request: (text: string) => void }) {
  const terms = saleTerms(product)
  const used = product.condition === 'used' && isRailProduct(product)
  const lotDetails = [
    terms.lengths && 'Длины — ' + terms.lengths,
    terms.wear && 'Износ — ' + terms.wear,
    terms.remaining && 'Остаток — ' + terms.remaining,
    terms.updated && 'Обновлено ' + terms.updated,
  ].filter(Boolean)
  const missing = terms.certificate ? 'паспорт партии' : terms.passport ? 'сертификат' : 'сертификат и паспорт партии'
  const linkStyle = 'font-semibold text-primary underline underline-offset-2'
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-muted/60 px-3 py-2.5 text-sm leading-5">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <span><b>Минимальная партия</b> — {terms.minimum || 'по согласованию'}</span>
        {!product.gost && <span>ГОСТ уточним при заказе</span>}
      </div>
      {used && (
        <div className="order-last w-full border-t border-border pt-2">
          {terms.lot && <p className="font-semibold">Партия {terms.lot}</p>}
          {lotDetails.length > 0 && <p>{lotDetails.join(' · ')}</p>}
          {lotDetails.length < 4 && <p>Доступные длины, износ и остаток на дату заказа подтвердим по партии.</p>}
          <p className="mt-1 text-muted-foreground">Масса рассчитана без учёта износа.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {terms.certificate && <a className={linkStyle} href={terms.certificate} target="_blank" rel="noopener noreferrer">Сертификат (PDF)</a>}
        {terms.passport && <a className={linkStyle} href={terms.passport} target="_blank" rel="noopener noreferrer">Паспорт партии (PDF)</a>}
        {(!terms.certificate || !terms.passport) && (
          <button type="button" className={linkStyle + ' text-left'}
            onClick={() => request('Прошу предоставить ' + missing + '.')}>
            Запросить {missing}
          </button>
        )}
      </div>
    </div>
  )
}
