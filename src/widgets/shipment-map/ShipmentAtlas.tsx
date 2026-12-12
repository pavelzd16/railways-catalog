import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { FiChevronDown, FiMapPin, FiMaximize, FiMinus, FiMoon, FiPause, FiPlay, FiPlus, FiSun, FiX } from 'react-icons/fi'
import { LuWarehouse } from 'react-icons/lu'
import { cn } from '@/shared/lib/cn'
import { REGIONY, SKLADY, srokDostavki, type Sklad } from './model/goroda.ts'
import { OZERA, REKI, SUSHA } from './model/kontury.ts'
import { DOLYA_V_PUTI, GORODA_NA_KARTE, MARSHRUTY, RAZMER, TOCHKI_SKLADOV, VSE_GORODA, type Marshrut } from './model/marshruty.ts'
import { MASSHTABY, OBZOR, SETKA, oblast, priblizit, razmetka } from './model/obzor.ts'
import './shipment-atlas.css'

type Props = {
  sklady: Sklad[]
  vybratSklad: (id: Sklad['id'] | null) => void
  aktivnyy: string | null
  vybrat: (id: string | null) => void
  navesti: (id: string | null) => void
}

const { shirina: W, vysota: H } = RAZMER

function Osnova() {
  return (
    <>
      <defs>
        <linearGradient id="atlas-shelf" x1="0" y1="0" x2="0.8" y2="1">
          <stop stopColor="var(--land-north)" />
          <stop offset="1" stopColor="var(--land-south)" />
        </linearGradient>
        <path id="atlas-land" d={SUSHA} fillRule="evenodd" clipRule="evenodd" />
        <clipPath id="atlas-clip"><use href="#atlas-land" /></clipPath>
      </defs>
      <rect width={W} height={H} fill="var(--sea)" />
      <use href="#atlas-land" fill="url(#atlas-shelf)" stroke="var(--shore)" strokeWidth={0.7} />
      {/* Natural Earth, Shaded Relief 1:50m (public domain). Проекция совпадает с naKarte. */}
      <image href="/relief-shipment.webp" width={W} height={H} preserveAspectRatio="none"
        clipPath="url(#atlas-clip)" className="atlas-relief" />
      <path d={OZERA} fill="var(--sea)" stroke="var(--shore)" strokeWidth={0.5} />
      <path d={REKI} vectorEffect="non-scaling-stroke" fill="none" stroke="var(--river)" strokeWidth={0.7} />
      <path d={SETKA} fill="none" stroke="var(--grid)" strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
      <g className="atlas-strany" pointerEvents="none" textAnchor="middle">
        <text x="542" y="58" fontSize="18" letterSpacing="13">РОССИЯ</text>
        <text x="351" y="321" fontSize="10" letterSpacing="4">КАЗАХСТАН</text>
      </g>
    </>
  )
}

function Reys({ m, k, vybran, dvizhenie }: { m: Marshrut; k: number; vybran: boolean; dvizhenie: boolean }) {
  // Вагончики сохраняют экранный размер при увеличении карты.
  const nachalo = `-${m.start}s`
  const period = `${m.period}s`
  return (
    <g className={cn('karta-marshrut', `ton-${m.sklad.ton}`, vybran && 'is-aktivnyy')}>
      <path d={m.put} className="atlas-sled" />
      <path d={m.put} className="karta-liniya" />
      {dvizhenie && (
        <g>
          <animateMotion path={m.put} begin={nachalo} dur={period} rotate="auto" repeatCount="indefinite"
            keyPoints="0;1;1" keyTimes={`0;${DOLYA_V_PUTI};1`} calcMode="spline"
            keySplines="0.3 0 0.6 1;0 0 1 1" />
          <g transform={`scale(${Math.min(1.9, 1.24 / k)})`} className="atlas-poezd">
            <animate attributeName="opacity" values="0;1;1;0;0" keyTimes={`0;0.08;0.72;${DOLYA_V_PUTI};1`}
              begin={nachalo} dur={period} repeatCount="indefinite" />
            <rect x={-10} y={-2} width={5} height={4} rx={1} opacity={0.65} />
            <rect x={-3.5} y={-2} width={6} height={4} rx={1} />
            <path d="M4 -2H8L11 0 8 2H4Z" fill="white" />
          </g>
        </g>
      )}
    </g>
  )
}

export function ShipmentAtlas({ sklady, vybratSklad, aktivnyy, vybrat, navesti }: Props) {
  const [svet, setSvet] = useState(false)
  const [dvizhenie, setDvizhenie] = useState(false)
  const [obzor, setObzor] = useState(OBZOR)
  const [shirina, setShirina] = useState(1200)
  const holst = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; y: number; start: typeof OBZOR } | null>(null)
  const tyanuli = useRef(false)
  // Видимая подпись при наведении должна оставаться под курсором.
  const baza = useMemo(() => razmetka(obzor, shirina, null), [obzor, shirina])
  const { sklady: bazy, goroda, podpisi, k } = useMemo(() =>
    aktivnyy && !baza.podpisi.some(t => t.id === aktivnyy)
      ? razmetka(obzor, shirina, aktivnyy)
      : baza, [baza, obzor, shirina, aktivnyy])
  const centr = { x: obzor.x + shirina / (2 * k), y: obzor.y + shirina * H / W / (2 * k) }
  const gorod = VSE_GORODA.find(g => g.id === aktivnyy)
  const sklad = sklady.length === 1 ? sklady[0] : null
  const vybrannayaTochka = GORODA_NA_KARTE.find(t => t.gorod.id === aktivnyy)
    ?? TOCHKI_SKLADOV.find(t => t.sklad.id === (gorod?.ryadomSoSkladom ?? aktivnyy))

  useEffect(() => {
    const svg = holst.current
    if (!svg) return
    const resize = new ResizeObserver(([e]) => {
      if (e.contentRect.width > 0) setShirina(e.contentRect.width)
    })
    resize.observe(svg)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setDvizhenie(!motion.matches)
    update()
    motion.addEventListener('change', update)
    return () => {
      motion.removeEventListener('change', update)
      resize.disconnect()
    }
  }, [])

  const izmenitMasshtab = (shag: number) => {
    const uroven = obzor.uroven + shag
    const fokus = vybrannayaTochka ?? (obzor.uroven === 0 ? TOCHKI_SKLADOV[1] : centr)
    setObzor(priblizit(uroven, fokus))
  }
  const peremestit = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.hypot(dx, dy) < 4 && !tyanuli.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    tyanuli.current = true
    navesti(null)
    setObzor(oblast(d.start.uroven, d.start.x - dx / k, d.start.y - dy / k))
  }

  function vybor(id: string) {
    return {
      onPointerEnter: (e: PointerEvent) => { if (!drag.current && e.pointerType === 'mouse') navesti(id) },
      onPointerLeave: (e: PointerEvent) => { if (e.pointerType === 'mouse') navesti(null) },
      onClick: () => { if (!tyanuli.current) vybrat(id) },
    }
  }

  // На общей схеме — основные рейсы от ближайшего склада. По выбору сравниваем оба.
  const reysy = MARSHRUTY.filter(m => {
    if (sklad && m.sklad.id !== sklad.id) return false
    if (m.gorod.id === aktivnyy || m.gorod.id === 'ekaterinburg') return true
    return m.gorod.podpis && (sklad || m.gorod.km[m.sklad.id] === Math.min(...Object.values(m.gorod.km)))
  })

  return (
    <div className={cn('atlas-dostavki', svet && 'atlas-den', aktivnyy && 'is-vybor', !dvizhenie && 'atlas-stop')}>
      <div className="atlas-shapka">
        <div>
          <h2 id="geografiya-otgruzok">География отгрузок</h2>
          <p>{VSE_GORODA.length} города России и Казахстана</p>
        </div>
        <div className="karta-sklady" role="group" aria-label="Маршруты и сроки со склада">
          <button type="button" className="karta-sklad-knopka" aria-pressed={!sklad}
            onClick={() => vybratSklad(null)}>Все склады</button>
          {SKLADY.map(s => (
            <button type="button" key={s.id} className={`karta-sklad-knopka ton-${s.ton}`}
              aria-label={`Склад ${s.gde}`} aria-pressed={sklad?.id === s.id}
              onClick={() => vybratSklad(sklad?.id === s.id ? null : s.id)}>
              <i />{s.nazvanie}
            </button>
          ))}
        </div>
      </div>

      <div className="atlas-pole">
        <svg ref={holst} className={cn('atlas-svg', obzor.uroven > 0 && 'atlas-pan')}
          role="img" aria-label="Маршруты из Зеленодольска и Екатеринбурга. Для сравнения сроков выберите город под картой."
          viewBox={`0 0 ${shirina} ${shirina * H / W}`}
          onPointerDown={e => {
            tyanuli.current = false
            if (obzor.uroven > 0 && e.isPrimary) drag.current = { x: e.clientX, y: e.clientY, start: obzor }
          }}
          onPointerMove={peremestit}
          onPointerUp={() => { drag.current = null }}
          onPointerCancel={() => { drag.current = null }}
          onClick={e => {
            if (!tyanuli.current && e.target === e.currentTarget) vybrat(null)
          }}
        >
          <g transform={`scale(${k}) translate(${-obzor.x} ${-obzor.y})`} pointerEvents="none">
            <Osnova />
            {reysy.map(m => <Reys key={m.id} m={m} k={k} vybran={m.gorod.id === aktivnyy}
              dvizhenie={dvizhenie && (!aktivnyy || m.gorod.id === aktivnyy)} />)}
          </g>

          {goroda.map(({ gorod: g, p }) => {
            const vybran = g.id === aktivnyy
            const r = vybran ? 6 : (g.podpis ? 4.1 : 2.5) * Math.min(1, k + 0.25)
            return (
              <g key={g.id} className={cn('atlas-gorod', vybran && 'is-aktivnyy', !!g.podpis && 'atlas-glavnyy')}
                transform={`translate(${p.x} ${p.y})`} {...vybor(g.id)}>
                <circle r={Math.min(10, Math.max(r + 2, k * 5))} fill="transparent" />
                {vybran && <circle r="12" className="atlas-koltso" />}
                <circle r={r} className="atlas-tochka" />
              </g>
            )
          })}

          {podpisi.map(t => t.liniya && (
            <path key={t.id} d={t.liniya} stroke="var(--name)" opacity=".55" pointerEvents="none" />
          ))}
          {podpisi.map(t => (
            <text key={t.id} x={t.x} y={t.y} fontSize={t.razmer} textAnchor="middle" dominantBaseline="central"
              className={cn('atlas-imya', t.id === aktivnyy && 'is-aktivnyy')} {...vybor(t.id)}>
              {t.tekst}
            </text>
          ))}

          {bazy.map(({ sklad: s, p, x, y, w, h }) => (
            <g key={s.id} className={cn('atlas-baza', `ton-${s.ton}`,
              sklad && sklad.id !== s.id && 'atlas-vtorostepennaya')}>
              <path d={`M${p.x} ${p.y}L${x} ${y}`} />
              <g transform={`translate(${p.x} ${p.y}) scale(${shirina < 620 ? 0.65 : 1})`}>
                <circle className="atlas-puls" r="13" />
                <circle r="11" fill="var(--route)" opacity=".32" />
                <circle r="7" stroke="white" strokeWidth="2" fill="var(--route)" />
              </g>
              <g transform={`translate(${x - w / 2} ${y - h / 2})`}>
                <rect width={w} height={h} rx={h / 5} />
                {shirina >= 620 && <LuWarehouse x="10" y="8" size="16" />}
                <text x={w / 2 + (shirina >= 620 ? 10 : 0)} y={h / 2} dominantBaseline="central"
                  textAnchor="middle" fontSize={shirina >= 620 ? 14 : 11}>{s.nazvanie}</text>
              </g>
            </g>
          ))}
        </svg>
        <div className="atlas-nastroiki">
          <button type="button" aria-label={svet ? 'Тёмная карта' : 'Светлая карта'} title={svet ? 'Тёмная карта' : 'Светлая карта'}
            onClick={() => setSvet(!svet)}>{svet ? <FiMoon /> : <FiSun />}</button>
          <button type="button" aria-label={dvizhenie ? 'Остановить движение' : 'Включить движение'}
            title={dvizhenie ? 'Остановить движение' : 'Включить движение'}
            onClick={() => setDvizhenie(!dvizhenie)}>{dvizhenie ? <FiPause /> : <FiPlay />}</button>
        </div>
        <div className="atlas-masshtab">
          <button type="button" aria-label="Отдалить" disabled={!obzor.uroven} onClick={() => izmenitMasshtab(-1)}><FiMinus /></button>
          <button type="button" aria-label="Приблизить" disabled={obzor.uroven === MASSHTABY.length - 1} onClick={() => izmenitMasshtab(1)}><FiPlus /></button>
          <button type="button" aria-label="Показать всю карту" title="Показать всю карту" onClick={() => setObzor(OBZOR)}><FiMaximize /></button>
        </div>
      </div>

      <div className="atlas-itog">
        <label className="atlas-goroda">
          <FiMapPin />
          <select aria-label="Город доставки" value={aktivnyy ?? ''} onChange={e => {
            const id = e.target.value
            vybrat(id || null)
            const t = GORODA_NA_KARTE.find(t => t.gorod.id === id)
            if (obzor.uroven) setObzor(t ? priblizit(obzor.uroven, t) : OBZOR)
          }}>
            <option value="">Выберите город</option>
            {REGIONY.map(r => <optgroup key={r.nazvanie} label={r.nazvanie}>
              {r.goroda.map(g => <option key={g.id} value={g.id}>{g.nazvanie}</option>)}
            </optgroup>)}
          </select>
          <FiChevronDown />
        </label>
        {gorod ? (
          <div className="atlas-sravnenie">
            {sklady.map(s => (
              <div key={s.id} className={`atlas-srok ton-${s.ton}`}>
                <span><i />{s.nazvanie}</span>
                <span>{gorod.km[s.id] ? `${gorod.km[s.id].toLocaleString('ru-RU')} км` : 'по городу'}</span>
                <strong>{srokDostavki(gorod.km[s.id])}</strong>
              </div>
            ))}
            <button type="button" aria-label="Сбросить выбор города" onClick={() => vybrat(null)}><FiX /></button>
          </div>
        ) : (
          <p>Выберите город на карте или в списке, чтобы узнать расстояние и срок доставки.</p>
        )}
      </div>
    </div>
  )
}
