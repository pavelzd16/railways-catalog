import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { PROBEG, REGIONY, SKLADY, srokDostavki, type Gorod, type Sklad } from './model/goroda.ts'
import { ShipmentAtlas } from './ShipmentAtlas'
import { TranzitDostavka } from './TranzitDostavka'
import './shipment-map.css'

const dlyaPoiska = (s: string) => s.toLowerCase().replace(/[\s-]+/g, '')

function SrokiGoroda({ gorod, sklady }: { gorod: Gorod; sklady: Sklad[] }) {
  return (
    <>
      <strong>{gorod.nazvanie}</strong>
      {sklady.map((sklad) => {
        const km = gorod.km[sklad.id]
        return (
          <span key={sklad.id} className={`karta-srok ton-${sklad.ton}`}>
            <span>{sklad.nazvanie}</span>
            <span>{km ? `${km.toLocaleString('ru-RU')} км` : 'по городу'}</span>
            <b>{srokDostavki(km)}</b>
          </span>
        )
      })}
    </>
  )
}

export function ShipmentMap() {
  const [zakreplen, setZakreplen] = useState<string | null>(null)
  const [podKursorom, setPodKursorom] = useState<string | null>(null)
  const [vybranSklad, setVybranSklad] = useState<Sklad['id'] | null>(null)
  const [poisk, setPoisk] = useState('')
  const aktivnyy = podKursorom ?? zakreplen
  const vybrat = (id: string | null) => {
    setPodKursorom(null)
    setZakreplen(id)
  }

  const zapros = dlyaPoiska(poisk)
  const regiony = zapros ? REGIONY.map((region) => {
    if (zapros === 'россия' && region.nazvanie !== 'Казахстан') return region
    if (dlyaPoiska(region.nazvanie).includes(zapros)) return region
    return { ...region, goroda: region.goroda.filter((g) => dlyaPoiska(g.nazvanie).includes(zapros)) }
  }).filter((region) => region.goroda.length > 0) : REGIONY
  const sklady = SKLADY.filter((s) => !vybranSklad || s.id === vybranSklad)

  return (
    <section className="mb-16" aria-labelledby="geografiya-otgruzok">
      <ShipmentAtlas sklady={sklady} vybratSklad={setVybranSklad} aktivnyy={aktivnyy}
        vybrat={vybrat} navesti={setPodKursorom} />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl md:text-2xl font-bold tracking-tight">
          Сроки автодоставки {sklady.length === 1 ? `со склада ${sklady[0].gde}` : 'с двух складов'}
        </h3>
        <input
          type="search"
          className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-base focus-visible:outline-primary sm:w-80"
          aria-label="Найти город или регион доставки"
          placeholder="Найти город или регион"
          value={poisk}
          onChange={(e) => {
            setPoisk(e.target.value)
            vybrat(null)
          }}
        />
      </div>
      <p className="mt-3 max-w-4xl text-sm leading-relaxed text-muted-foreground">
        Отгружаем со складов в Зеленодольске и Екатеринбурге. На карте маршруты показаны схематично.
        Для расчёта берём расстояние по дорогам между центрами городов и пробег{' '}
        <strong className="whitespace-nowrap text-foreground">{PROBEG.min}–{PROBEG.max} км в сутки</strong>.
        Время в пути округляем вверх до целого дня. Подготовку груза и ожидание на границе считаем отдельно.
        Точный срок до вашего объекта подтвердим по заявке.
      </p>
      <ul className="mt-4 gap-4 sm:columns-2 xl:columns-4">
        {regiony.map((region) => (
          <li key={region.nazvanie} className="mb-4 break-inside-avoid rounded-lg border border-border bg-background px-4 pt-4 pb-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {region.nazvanie}
            </p>
            <ul className="mt-2 divide-y divide-border">
              {region.goroda.map((gorod) => (
                <li key={gorod.id}>
                  <button
                    type="button"
                    className={cn(
                      'karta-knopka',
                      aktivnyy === gorod.id && 'is-aktivnyy',
                    )}
                    aria-pressed={aktivnyy === gorod.id}
                    onPointerEnter={e => { if (e.pointerType === 'mouse') setPodKursorom(gorod.id) }}
                    onPointerLeave={() => setPodKursorom(null)}
                    onClick={() => vybrat(zakreplen === gorod.id ? null : gorod.id)}
                  >
                    <SrokiGoroda gorod={gorod} sklady={sklady} />
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {regiony.length === 0 && (
        <p role="status" className="mb-4 text-sm">
          Такого города или региона в списке нет. Уточните срок доставки при оформлении заявки.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Расстояния по дорогам рассчитаны в OSRM по данным{' '}
        <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap
        </a>.
      </p>

      <TranzitDostavka />
    </section>
  )
}
