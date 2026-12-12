// src/widgets/shipment-map/ShipmentMap.tsx
// Карта отгрузок: дуги от складов в Зеленодольске и Екатеринбурге к крупным городам,
// у каждого склада свой цвет, по дугам ездят вагончики. Над картой — выбор склада.
// Анимация — SVG (SMIL) + CSS, без библиотек; при prefers-reduced-motion карта статичная.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { cn } from '@/shared/lib/cn'
import { SectionHeading } from '@/shared/ui/SectionHeading'
import { PROBEG, REGIONY, SKLADY, srokDostavki, type Gorod, type Sklad } from './model/goroda.ts'
import { TranzitDostavka } from './TranzitDostavka'
import { OZERA, REKI, SUSHA } from './model/kontury.ts'
import {
  DOLYA_V_PUTI,
  GORODA_NA_KARTE,
  MARSHRUTY,
  RAZMER,
  TOCHKI_SKLADOV,
  VSE_GORODA,
  type Tochka,
} from './model/marshruty.ts'
import './shipment-map.css'

type Faza = 'staticheskaya' | 'zhdet' | 'vidno'

// Доли периода рейса для keyTimes: вагончик едет, гаснет у города, в городе вспыхивает кольцо.
const doli = (v: number) => String(Math.round(v * 100) / 100)
const V_PUTI = doli(DOLYA_V_PUTI)
const PERED_PRIBYTIEM = doli(DOLYA_V_PUTI - 0.04)
const PERED_VSPYSHKOY = doli(DOLYA_V_PUTI - 0.01)
const PRIBYL = doli(DOLYA_V_PUTI + 0.17)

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

const poziciya = ({ x, y }: Tochka): CSSProperties => ({
  left: `${(x / RAZMER.shirina) * 100}%`,
  top: `${(y / RAZMER.vysota) * 100}%`,
})

const nomer = (i: number) => ({ '--nomer': i }) as CSSProperties

export function ShipmentMap() {
  const [faza, setFaza] = useState<Faza>('staticheskaya')
  const [aktivnyy, setAktivnyy] = useState<string | null>(null)
  const [vybranSklad, setVybranSklad] = useState<Sklad['id'] | null>(null)
  const [poisk, setPoisk] = useState('')
  const karta = useRef<HTMLDivElement>(null)
  const ukazatel = useRef('mouse')

  useEffect(() => {
    const uzel = karta.current
    if (!uzel || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Первый вызов приходит сразу после observe: карта вне экрана — прячем дуги до прокрутки.
    const nablyudatel = new IntersectionObserver(
      (zapisi) => {
        const vidno = zapisi.some((z) => z.isIntersecting)
        setFaza(vidno ? 'vidno' : 'zhdet')
        if (vidno) nablyudatel.disconnect()
      },
      { threshold: 0.3 },
    )
    nablyudatel.observe(uzel)
    return () => nablyudatel.disconnect()
  }, [])

  const vybor = (id: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      ukazatel.current = e.pointerType
    },
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') setAktivnyy(id)
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') setAktivnyy(null)
    },
    onClick: () => {
      setAktivnyy((bylo) => (ukazatel.current !== 'mouse' && bylo === id ? null : id))
      ukazatel.current = 'keyboard'
    },
  })

  const zapros = dlyaPoiska(poisk)
  const regiony = zapros ? REGIONY.map((region) => {
    if (zapros === 'россия' && region.nazvanie !== 'Казахстан') return region
    if (dlyaPoiska(region.nazvanie).includes(zapros)) return region
    return { ...region, goroda: region.goroda.filter((g) => dlyaPoiska(g.nazvanie).includes(zapros)) }
  }).filter((region) => region.goroda.length > 0) : REGIONY
  const aktivnyyGorod = VSE_GORODA.find((gorod) => gorod.id === aktivnyy)
  const sklady = SKLADY.filter((s) => !vybranSklad || s.id === vybranSklad)
  // На обзорной карте показываем ближайший склад. При выборе города сравниваем оба.
  const marshruty = MARSHRUTY.filter(({ gorod, sklad }) => {
    if (vybranSklad && sklad.id !== vybranSklad) return false
    if (gorod.id === aktivnyy || gorod.id === 'ekaterinburg') return true
    if (!gorod.podpis) return false
    return vybranSklad !== null || gorod.km[sklad.id] === Math.min(...Object.values(gorod.km))
  })
  const skladAktiven = (id: string) => aktivnyy === id || aktivnyyGorod?.ryadomSoSkladom === id

  const sostoyanie = (id: string) =>
    aktivnyy === id ? 'is-aktivnyy' : aktivnyy ? 'is-prigashen' : undefined

  return (
    <section className="mb-16" aria-labelledby="geografiya-otgruzok">
      <div className="max-w-3xl">
        <SectionHeading id="geografiya-otgruzok">География отгрузок</SectionHeading>
        <p className="mt-3 text-base md:text-lg text-muted-foreground leading-relaxed">
          Отгружаем с двух складов — в Зеленодольске (Татарстан) и Екатеринбурге — во все
          крупные города России и в Казахстан, железнодорожным и автомобильным транспортом.
          Выберите город на карте или в списке, чтобы сравнить сроки с обоих складов.
        </p>
      </div>

      <div
        ref={karta}
        className={cn(
          'karta mt-8 overflow-hidden rounded-lg border border-border',
          faza === 'zhdet' && 'karta--zhdet',
          faza === 'vidno' && 'karta--vidno',
          aktivnyy && 'is-vybor',
        )}
        style={{ '--vsego': marshruty.length } as CSSProperties}
      >
        <div className="karta-sklady" role="group" aria-label="Маршруты и сроки со склада">
          <button
            type="button"
            className="karta-sklad-knopka"
            aria-pressed={vybranSklad === null}
            onClick={() => setVybranSklad(null)}
          >
            Все склады
          </button>
          {SKLADY.map((sklad) => (
            <button
              key={sklad.id}
              type="button"
              className={cn('karta-sklad-knopka', `ton-${sklad.ton}`)}
              aria-pressed={vybranSklad === sklad.id}
              onClick={() => setVybranSklad((bylo) => (bylo === sklad.id ? null : sklad.id))}
            >
              <span className="karta-sklad-znak" />
              <span>
                Склад {sklad.nazvanie}
                <small>{sklad.oblast}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="karta-holst">
          <svg
            viewBox={`0 0 ${RAZMER.shirina} ${RAZMER.vysota}`}
            className="karta-svg"
            role="img"
            aria-label={`Схема отгрузок. Склады — ${sklady.map((s) => s.nazvanie).join(', ')}. Сроки по городам под картой.`}
          >
            <path d={SUSHA} className="karta-susha" fillRule="evenodd" />
            <path d={OZERA} className="karta-ozera" />
            <path d={REKI} className="karta-reki" />

            {marshruty.map((m, i) => (
              <g
                key={m.id}
                className={cn(
                  'karta-marshrut',
                  `ton-${m.sklad.ton}`,
                  sostoyanie(m.gorod.id),
                )}
                style={nomer(i)}
              >
                <path d={m.put} className="karta-shpaly" />
                <path d={m.put} className="karta-liniya" pathLength={1} />
                <g className="karta-vagon">
                  <g>
                    <animateMotion
                      path={m.put}
                      dur={`${m.period}s`}
                      begin={`${m.start}s`}
                      repeatCount="indefinite"
                      rotate="auto"
                      calcMode="spline"
                      keyPoints="0;1;1"
                      keyTimes={`0;${V_PUTI};1`}
                      keySplines="0.45 0 0.25 1;0 0 1 1"
                    />
                    <rect x={-8} y={-3.5} width={16} height={7} rx={2} opacity={0}>
                      <animate
                        attributeName="opacity"
                        values="0;1;1;0;0"
                        keyTimes={`0;0.05;${PERED_PRIBYTIEM};${V_PUTI};1`}
                        dur={`${m.period}s`}
                        begin={`${m.start}s`}
                        repeatCount="indefinite"
                      />
                    </rect>
                  </g>
                </g>
                <circle cx={m.x} cy={m.y} r={5} className="karta-ping" opacity={0}>
                  <animate
                    attributeName="r"
                    values="5;5;20;20"
                    keyTimes={`0;${V_PUTI};${PRIBYL};1`}
                    dur={`${m.period}s`}
                    begin={`${m.start}s`}
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    values="0;0;0.9;0;0"
                    keyTimes={`0;${PERED_VSPYSHKOY};${V_PUTI};${PRIBYL};1`}
                    dur={`${m.period}s`}
                    begin={`${m.start}s`}
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
            ))}

            {GORODA_NA_KARTE.map((t) => (
              <g
                key={t.gorod.id}
                className={cn('karta-gorod', sostoyanie(t.gorod.id))}
                style={nomer(t.nomer)}
                {...vybor(t.gorod.id)}
              >
                <circle cx={t.x} cy={t.y} r={8} className="karta-cel" />
                <circle cx={t.x} cy={t.y} r={t.gorod.podpis ? 5 : 3.5} className="karta-tochka" />
              </g>
            ))}

            {TOCHKI_SKLADOV.map((t) => (
              <g
                key={t.sklad.id}
                className={cn(
                  'karta-sklad',
                  `ton-${t.sklad.ton}`,
                  skladAktiven(t.sklad.id) && 'is-aktivnyy',
                  vybranSklad !== null && vybranSklad !== t.sklad.id && 'is-skryt',
                )}
              >
                <circle cx={t.x} cy={t.y} r={9} className="karta-puls" />
                <circle cx={t.x} cy={t.y} r={9} className="karta-puls karta-puls--2" />
                <circle cx={t.x} cy={t.y} r={8} className="karta-sklad-tochka" />
              </g>
            ))}
          </svg>

          <div className="karta-podpisi" aria-hidden="true">
            {TOCHKI_SKLADOV.map((t) => (
              <span
                key={t.sklad.id}
                className={cn(
                  'karta-podpis karta-podpis--sklad',
                  `karta-podpis--${t.sklad.podpis}`,
                  `karta-podpis--tel-${t.sklad.podpisNaTelefone}`,
                  `ton-${t.sklad.ton}`,
                  vybranSklad !== null && vybranSklad !== t.sklad.id && 'is-skryt',
                )}
                style={poziciya(t)}
              >
                {t.sklad.nazvanie}
                <small>{t.sklad.primechanie}</small>
              </span>
            ))}
            {GORODA_NA_KARTE.filter((t) => t.gorod.podpis).map((t) => (
              <span
                key={t.gorod.id}
                className={cn(
                  'karta-podpis karta-podpis--gorod',
                  `karta-podpis--${t.gorod.podpis}`,
                  t.gorod.id === 'novosibirsk' && 'karta-podpis--novosibirsk',
                  sostoyanie(t.gorod.id),
                )}
                style={{ ...poziciya(t), ...nomer(t.nomer) }}
              >
                {t.gorod.nazvanie}
              </span>
            ))}
          </div>
          <div className="karta-vybor" aria-hidden="true">
            {aktivnyyGorod
              ? <SrokiGoroda gorod={aktivnyyGorod} sklady={sklady} />
              : <p>Нажмите на город, чтобы увидеть расстояние и время в пути.</p>}
          </div>
        </div>

        <div className="karta-legenda">
          {sklady.map((sklad) => (
            <span key={sklad.id} className={cn('karta-legenda-punkt', `ton-${sklad.ton}`)}>
              <span className="karta-znak karta-znak--vagon" />
              Со склада {sklad.gde}
            </span>
          ))}
          <span className="karta-legenda-punkt">
            <span className="karta-znak karta-znak--gorod" />
            Город назначения
          </span>
          <span className="karta-legenda-primechanie">
            Маршруты на карте показаны схематично.
          </span>
        </div>
      </div>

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
            setAktivnyy(null)
          }}
        />
      </div>
      <p className="mt-3 max-w-4xl text-sm leading-relaxed text-muted-foreground">
        Сравните время в пути из Зеленодольска и Екатеринбурга или выберите склад над картой.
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
                    onBlur={() => setAktivnyy((bylo) => (bylo === gorod.id ? null : bylo))}
                    {...vybor(gorod.id)}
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
