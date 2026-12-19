import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiArrowRight,
  FiChevronsRight,
  FiChevronsUp,
  FiCoffee,
  FiHeart,
  FiPause,
  FiPhoneCall,
  FiPlay,
  FiShuffle,
  FiShield,
  FiTrendingDown,
  FiVolume2,
  FiVolumeX,
  FiZap,
} from 'react-icons/fi'
import {
  DNI,
  SUTKI,
  NEDELYA,
  HZ,
  KREYSERSKAYA,
  MASLO,
  PROEZD,
  ZVONOK,
  POVOROT,
  TRAFIK,
  legkovaya,
  MAKS_GAZ,
  NABOR,
  BONUS_OBEZDA,
  PUNKTY,
  SCHIT_KOFE,
  KOMANDY,
  deystvie,
  imyaIgroka,
  mnozhitel,
  novayaIgra,
  rezultat,
  schitKofe,
  shag,
  skorost,
  upravlyat,
  type Igra,
  type Komanda,
  type Signal,
} from './model/igra.ts'
import { risovat } from './doroga'
import { bonusInfo, predmet } from './risunok'
import { chislo, podpisat, type Reys, rekordy, zapisat, zapomnit, sessiya, type Tablica } from './rekordy'
import { Vhod } from './Vhod'
import { Tablo } from './Tablo'
import './reys.css'

type Faza = 'start' | 'otschet' | 'put' | 'pauza' | 'itog'
const klavishi: Record<string, Komanda> = {
  ArrowLeft: 'levo',
  ArrowRight: 'pravo',
  ArrowUp: 'gaz',
  ArrowDown: 'tormoz',
  Space: 'pryzhok',
  KeyA: 'levo',
  KeyD: 'pravo',
  KeyW: 'gaz',
  KeyS: 'tormoz',
}
const znaki: Partial<Record<Signal, string>> = {
  kofe: `Кофе! Непробиваемый щит на ${SCHIT_KOFE} с`,
  udar: 'Удар! −1 жизнь',
  obgon: 'Перелёт +120',
  schit: 'Щит включён',
  zashchita: 'Удар отражён',
  magnit: 'Магнит · 6 с',
  remont: 'Ремонт',
  nitro: 'Турбо!',
  krylya: 'Полёт · 5 с',
  vyezd: 'Пробка позади!',
}
const pult = {
  levo: ['←', 'Влево', FiArrowLeft],
  pravo: ['→', 'Вправо', FiArrowRight],
  tormoz: ['↓', 'Тормоз', FiShield],
  gaz: ['↑', 'Газ', FiZap],
  pryzhok: ['Пробел', 'Прыжок', FiChevronsUp],
} as const
type Knopka = keyof typeof pult
const knopki = Object.keys(pult) as Knopka[]

function pokazateli(g: Igra) {
  const speed = skorost(g)
  const obgon = legkovaya(g)
  const sek = Math.floor(g.kadr / HZ)
  const p = g.probka
  const age = p ? g.kadr - p.start : 0
  return {
    km: Math.floor(g.km),
    ochki: rezultat(g),
    zhizni: g.zhizni,
    monety: g.monety,
    den: g.den,
    temp: (Math.floor((speed / KREYSERSKAYA) * 100) / 100).toLocaleString('ru-RU'),
    maksimum: speed === MAKS_GAZ,
    pedal: Math.round((g.pedal / NABOR) * 100),
    nakat: Math.ceil(g.nakat / HZ),
    rashody: g.rashody,
    punkt: g.punkt
      ? {
          ...PUNKTY[g.punkt.tip],
          ostalos: Math.ceil((g.punkt.proezd - g.kadr) / HZ),
          itog: g.punkt.itog,
          obezdy: g.obezdy,
          sprava: Math.round(g.polosa) === 2,
        }
      : null,
    obgon,
    probka: p
      ? {
          zvonok: age >= ZVONOK && age < PROEZD,
          otkryto: age >= PROEZD,
          ryad: p.ryad,
          nuzhno: p.put[p.ryad] - g.cel,
          stoit: p.ozhidanie > 0,
          ostalos: 1 - ((p.hod + p.ozhidanie) % POVOROT) / POVOROT,
        }
      : null,
    trafik: g.kadr >= TRAFIK && g.kadr < TRAFIK + 3 * HZ,
    timer: Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0'),
    kofe: Math.ceil(g.kofe / HZ),
    maslo: Math.ceil(g.maslo / HZ),
    schitKofe: Math.ceil(schitKofe(g) / HZ),
    seriya: mnozhitel(g),
    prolety: g.prolety,
    vremya: sek,
    gotov: Math.ceil(g.zaryadka / HZ),
    schit: g.schit,
    krylya: Math.ceil(g.krylya / HZ),
    magnit: Math.ceil(g.magnit / HZ),
    nitro: Math.ceil(g.nitro / HZ),
    gaz: g.gaz > 0,
    tormoz: g.tormoz > 0,
  }
}

function soobshchenie(schet: ReturnType<typeof pokazateli>, podskazka: string, bonus: string) {
  if (schet.probka) return schet.probka.otkryto || schet.probka.zvonok ? '' : 'Впереди пробка!'
  if (schet.obgon?.opasno) return 'Тормози или объезжай!'
  if (schet.trafik) return 'Машины меняют скорость'
  if (podskazka === znaki.udar || podskazka === znaki.zashchita || podskazka === znaki.obgon) return podskazka

  return schet.obgon ? '' : podskazka || bonus
}

function Punkt({ p }: { p: NonNullable<ReturnType<typeof pokazateli>['punkt']> }) {
  const vperedi = p.ostalos > 0
  const oplata = vperedi ? p.sprava : p.itog < 0
  return (
    <div role="status" className={'reys-punkt' + (oplata ? ' reys-platno' : '')}>
      {vperedi ? (
        <>
          <FiAlertTriangle aria-hidden />
          <b>
            {p.nazvanie} · −{p.cena}
          </b>
          <span>Правая полоса · {p.ostalos} с</span>
        </>
      ) : p.itog < 0 ? (
        <b>
          {p.nazvanie} · −{p.cena} очк.
        </b>
      ) : (
        <b>{p.itog ? 'Три объезда! +' + p.itog + ' очк.' : 'Объезд ' + p.obezdy + '/3 · без платы'}</b>
      )}
    </div>
  )
}

function Zvonok() {
  return (
    <div className="reys-zvonok" role="status">
      <div>
        <FiPhoneCall aria-hidden />
        Заказчик{' '}
        <span aria-hidden>
          {[8, 14, 9, 17, 11, 6, 13].map((h, i) => (
            <i key={i} style={{ height: h, animationDelay: -0.13 * i + 's' }} />
          ))}
        </span>
      </div>
      <p>
        Мне нужно в <b>СРОК!</b>
        <br />
        Ты где? Почему не едешь?
      </p>
    </div>
  )
}

function Proezd({ p }: { p: NonNullable<ReturnType<typeof pokazateli>['probka']> }) {
  return (
    <div className="reys-proezd" role="status">
      <small>{p.ryad === 0 ? 'Въезд' : 'Поворот ' + p.ryad + ' / 4'}</small>
      <strong>{p.nuzhno < 0 ? '← Влево' : p.nuzhno > 0 ? 'Вправо →' : '↑ Прямо'}</strong>
      <span aria-hidden style={{ width: p.ostalos * 100 + '%', background: p.stoit ? '#ff8148' : '#60ffbd' }} />
    </div>
  )
}

function Bonus({ vid }: { vid: keyof typeof bonusInfo }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, 80, 80)
    c.translate(40, 80)
    predmet(c, vid, 0)
  }, [vid])
  return (
    <li>
      <canvas ref={ref} width="80" height="80" aria-hidden />
      <span>
        <b>{bonusInfo[vid][1]}</b>
        {bonusInfo[vid][2]}
      </span>
    </li>
  )
}

function zvuk(a: AudioContext | null, s: Signal) {
  if (!a || a.state !== 'running') return
  const o = a.createOscillator(),
    gain = a.createGain(),
    t = a.currentTime
  const udar = s === 'oplata' || s === 'udar' || s === 'proigrysh' || s === 'maslo'
  o.type = udar ? 'triangle' : 'sine'
  o.frequency.setValueAtTime(udar ? 175 : s === 'moneta' ? 720 : 370, t)
  o.frequency.exponentialRampToValueAtTime(udar ? 45 : s === 'moneta' ? 1130 : 890, t + 0.13)
  gain.gain.setValueAtTime(0.055, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
  o.connect(gain)
  gain.connect(a.destination)
  o.start(t)
  o.stop(t + 0.26)
}

export function DorogaIgra() {
  const [faza, setFaza] = useState<Faza>('start')
  const [rekord, setRekord] = useState(false)
  const [sohranenie, setSohranenie] = useState(false)
  const [schet, setSchet] = useState(() => pokazateli(novayaIgra(0)))
  const [otschet, setOtschet] = useState(3)
  const [podskazka, setPodskazka] = useState('')
  const [otvet, setOtvet] = useState('')
  const [tablo, setTablo] = useState<Tablica | null>(null)
  const [netTablo, setNetTablo] = useState(false)
  const [gromko, setGromko] = useState(false)
  const [golos, setGolos] = useState<AudioBuffer | null>(null)
  const [trenirovka, setTrenirovka] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const pole = useRef<HTMLDivElement>(null)
  const motor = useRef<Igra | null>(null)
  const gaz = useRef(new Set<string>())
  const audio = useRef<AudioContext | null>(null)
  const reys = useRef(sessiya(''))
  const vhod = faza === 'start'
  const edem = faza === 'put'
  const upravlenie = edem || faza === 'otschet' || faza === 'pauza'

  useEffect(() => {
    const ctx = audio.current
    if (!ctx || !gromko || golos) return
    const controller = new AbortController()
    void fetch('/reys-zakazchik.wav', { signal: controller.signal })
      .then((r) => r.arrayBuffer())
      .then((buf) => ctx.decodeAudioData(buf))
      .then((buf) => {
        if (!controller.signal.aborted) setGolos(buf)
      })
      .catch(() => {
        /* Текст звонка остаётся на экране даже без аудио. */
      })
    return () => controller.abort()
  }, [gromko, golos])

  const zvonit = !!schet.probka?.zvonok
  useEffect(() => {
    const ctx = audio.current
    const g = motor.current
    if (!edem || !zvonit || !gromko || !ctx || !golos || !g?.probka) return
    const offset = Math.max(0, (g.kadr - g.probka.start - ZVONOK) / HZ)
    if (offset >= golos.duration) return
    const source = ctx.createBufferSource()
    source.buffer = golos
    source.connect(ctx.destination)
    source.start(0, offset)
    return () => {
      source.stop()
      source.disconnect()
    }
  }, [edem, zvonit, gromko, golos])

  useEffect(() => {
    let zdes = true
    const obnovit = async () => {
      if (document.hidden) return
      const staryy = reys.current
      try {
        const dannye = await rekordy()
        if (zdes && staryy === reys.current && Array.isArray(dannye.recent) && Array.isArray(dannye.best)) {
          setTablo(dannye)
          setNetTablo(false)
        }
      } catch {
        if (zdes) setNetTablo(true)
      }
    }
    void obnovit()
    const timer = setInterval(obnovit, 45000)
    return () => {
      zdes = false
      clearInterval(timer)
      void audio.current?.close()
    }
  }, [])

  const komandovat = useCallback((k: Komanda) => {
    const g = motor.current
    if (!g || g.konec) return
    if (g.probka && (g.kadr - g.probka.start < PROEZD || (k !== 'levo' && k !== 'pravo'))) return
    if (k === 'tormoz') gaz.current.clear()
    reys.current.inputs.push([g.kadr, KOMANDY.indexOf(k)])
    if (k === 'pryzhok' && !g.zaryadka && !g.krylya) zvuk(audio.current, k)
    upravlyat(g, k)
  }, [])

  const pedal = useCallback(
    (key: string, down: boolean) => {
      const keys = gaz.current
      if (down) {
        if (!edem || motor.current?.probka) return
        if (!keys.size) komandovat('gaz')
        keys.add(key)
      } else if (keys.delete(key) && !keys.size) komandovat('otpustit')
    },
    [edem, komandovat],
  )

  useEffect(() => {
    if (!upravlenie) return
    const nazhaty = gaz.current
    const pauza = () => {
      setPodskazka('')
      setFaza('pauza')
    }
    const skryto = () => {
      if (document.hidden) pauza()
    }
    const klavisha = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.code === 'Escape' || e.code === 'KeyP') {
        setPodskazka('')
        setOtschet(3)
        if (!e.repeat) setFaza(faza === 'pauza' ? 'otschet' : 'pauza')
        return
      }
      const naGaze =
        e.target instanceof HTMLButtonElement &&
        e.target.classList.contains('reys-gaz') &&
        (e.code === 'Space' || e.code === 'Enter')
      if (
        !edem ||
        !pole.current?.contains(document.activeElement) ||
        (!klavishi[e.code] && !naGaze) ||
        e.target instanceof HTMLInputElement
      )
        return
      e.preventDefault()
      if (e.repeat) return
      if (naGaze || klavishi[e.code] === 'gaz') pedal(e.code, true)
      else komandovat(klavishi[e.code])
    }
    const otpustit = (e: KeyboardEvent) => pedal(e.code, false)
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) pauza()
    })
    if (canvas.current) observer.observe(canvas.current)
    document.addEventListener('keydown', klavisha)
    document.addEventListener('keyup', otpustit)
    document.addEventListener('visibilitychange', skryto)
    window.addEventListener('blur', pauza)
    return () => {
      document.removeEventListener('keydown', klavisha)
      document.removeEventListener('keyup', otpustit)
      if (nazhaty.size) {
        nazhaty.clear()
        komandovat('otpustit')
      }
      document.removeEventListener('visibilitychange', skryto)
      window.removeEventListener('blur', pauza)
      observer.disconnect()
    }
  }, [upravlenie, edem, faza, komandovat, pedal])

  useEffect(() => {
    const el = canvas.current,
      c = el?.getContext('2d')
    if (!el || !c) return
    const g = vhod ? novayaIgra(0) : motor.current
    if (!g) return
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0,
      prev = 0,
      delta = 0,
      doKadrov = 0,
      sekundy = 3
    const pokazat = () => {
      risovat(c, g, el.clientWidth, el.clientHeight, vhod, quiet)
    }
    const razmer = () => {
      const k = Math.min(2, window.devicePixelRatio || 1)
      el.width = Math.floor(el.clientWidth * k)
      el.height = Math.floor(el.clientHeight * k)
      c.setTransform(k, 0, 0, k, 0, 0)
      pokazat()
    }
    const observer = new ResizeObserver(razmer)
    observer.observe(el)
    razmer()
    function konec(m: Igra) {
      const zapros = reys.current
      setSchet(pokazateli(m))
      setFaza('itog')
      setPodskazka('')
      if (!zapros.id) {
        setOtvet('Тренировка без записи в таблицу')
        return
      }
      setOtvet('Проверяем результат…')
      void zapisat(zapros)
        .then((d) => {
          if (reys.current !== zapros) return
          setTablo(d)
          setNetTablo(false)
          setRekord(d.improved)
          setOtvet(d.improved ? 'Новый рекорд! Введите имя для таблицы рекордов.' : 'Рекорд пока не побит')
        })
        .catch(() => {
          if (reys.current === zapros)
            setOtvet('Результат не записан. Проверьте соединение или начните новый рейс.')
        })
    }
    const signal = (s: Signal) => {
      zvuk(audio.current, s)
      const msg = s === 'etap' ? DNI[g.den] + ' · неделя ' + (Math.floor(g.km / NEDELYA) + 1) : znaki[s]
      if (msg) {
        setPodskazka(msg)
        doKadrov = g.kadr + (s === 'kofe' ? 100 : 58)
      }
    }
    const kadr = (now: number) => {
      delta += prev ? Math.min((now - prev) / 1000, 0.12) : 0
      prev = now
      if (faza === 'otschet') {
        if (delta >= 0.68) {
          delta -= 0.68
          if (--sekundy === 0) {
            setFaza('put')
            return
          }
          setOtschet(sekundy)
        }
      } else {
        while (delta >= 1 / HZ && !g.konec) {
          delta -= 1 / HZ
          const byloKofe = g.kofe
          const byloMaslo = g.maslo
          shag(g, signal)
          if (g.probka) gaz.current.clear()
          if (!g.konec && (g.kadr % (30 * HZ) === 0 || reys.current.inputs.length >= 400)) {
            zapomnit(reys.current, g.kadr)
          }
          if (
            g.kadr % 5 === 0 ||
            (byloKofe !== g.kofe && g.kofe % HZ === 0) ||
            (byloMaslo !== g.maslo && g.maslo % HZ === 0)
          )
            setSchet(pokazateli(g))
          if (g.kadr === doKadrov) setPodskazka('')
        }
        pokazat()
        if (g.konec) {
          konec(g)
          return
        }
      }
      raf = requestAnimationFrame(kadr)
    }
    if (edem || faza === 'otschet') raf = requestAnimationFrame(kadr)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [vhod, faza, edem])

  async function sohranit(form: HTMLFormElement) {
    if (sohranenie) return
    const name = imyaIgroka(String(new FormData(form).get('name') ?? ''))
    if (!name) {
      setOtvet('Начните имя с буквы. Можно использовать от 2 до 16 символов, без контактов.')
      return
    }
    setSohranenie(true)
    try {
      const data = await podpisat(reys.current.id, name)
      setTablo(data)
      setNetTablo(false)
      setRekord(false)
      setOtvet(data.saved ? 'Рекорд сохранён!' : 'Другой игрок уже установил новый рекорд.')
    } catch (error) {
      if (error instanceof Error && error.message === '410') {
        setRekord(false)
        setOtvet('Время для записи результата истекло.')
      } else setOtvet('Не удалось сохранить рекорд. Попробуйте ещё раз.')
    } finally {
      setSohranenie(false)
    }
  }

  const start = (data: Reys) => {
    setRekord(false)
    reys.current = sessiya(data.id)
    motor.current = novayaIgra(data.seed)
    setTrenirovka(!data.id)
    setSchet(pokazateli(motor.current))
    setPodskazka('')
    setOtschet(3)
    setFaza('otschet')
    requestAnimationFrame(() => {
      pole.current?.focus({ preventScroll: true })
      pole.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
    })
  }
  const prodolzhit = () => {
    setPodskazka('')
    setOtschet(3)
    setFaza('otschet')
    pole.current?.focus({ preventScroll: true })
  }
  const zvuki = () => {
    if (!audio.current) audio.current = new AudioContext()
    if (gromko) void audio.current.suspend()
    else void audio.current.resume()
    setGromko(!gromko)
  }
  const nadpisGaza = schet.nakat ? 'Газ ' + schet.nakat + ' с' : schet.maksimum ? 'Макс.' : 'Газ ×15'
  const signalBonus = [
    schet.schit && !schet.schitKofe ? 'Щит' : '',
    schet.krylya ? 'Полёт ' + schet.krylya + ' с' : '',
    schet.magnit ? 'Магнит ' + schet.magnit + ' с' : '',
    schet.nitro ? 'Турбо ' + schet.nitro + ' с' : schet.gaz ? 'Разгон' : schet.tormoz ? 'Торможение' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <section className="reys" aria-label="Игра Рейс 1500" id="reys-1500">
      <div className="reys-igra" ref={pole} tabIndex={-1}>
        <div className={'reys-okno' + (vhod ? ' reys-vhod' : '')}>
          <canvas
            ref={canvas}
            aria-label={
              edem && schet.obgon
                ? 'Водитель легковушки говорит «' + schet.obgon.fraza + '»'
                : 'Грузовик на трёхполосной трассе'
            }
            onPointerDown={(e) => {
              if (!edem) return
              e.preventDefault()
              pole.current?.focus({ preventScroll: true })
              const r = e.currentTarget.getBoundingClientRect()
              const x = (e.clientX - r.left) / r.width
              komandovat(x < 0.38 ? 'levo' : x > 0.62 ? 'pravo' : 'pryzhok')
            }}
          />
          <div className="reys-servis">
            <button
              type="button"
              aria-label={gromko ? 'Выключить звук' : 'Включить звук'}
              aria-pressed={gromko}
              onClick={zvuki}
            >
              {gromko ? <FiVolume2 /> : <FiVolumeX />}
            </button>
            {edem && (
              <button type="button" aria-label="Пауза" onClick={() => setFaza('pauza')}>
                <FiPause />
              </button>
            )}
          </div>
          {vhod && <Vhod onStart={start} />}
          {upravlenie && (
            <>
              <div className="reys-hud">
                <div>
                  <b>{DNI[schet.den]}</b>
                  <small>
                    {trenirovka ? 'Тренировка' : 'День ' + (Math.floor(schet.km / SUTKI) + 1)} · {schet.timer}
                  </small>
                </div>
                <div>
                  <b>
                    {chislo(schet.km % SUTKI)} <small>/ 1 500 км</small>
                  </b>
                  <small>Всего {chislo(schet.km)} км</small>
                </div>
                <div className="reys-ochki">
                  <b>
                    {chislo(schet.ochki)} <small>очк.</small>
                  </b>
                  <small>
                    Монеты {schet.monety} · ×{schet.seriya}
                  </small>
                </div>
                <div className="reys-zhizni" aria-label={'Жизней ' + schet.zhizni}>
                  {[1, 2, 3].map((n) => (
                    <FiHeart key={n} fill="currentColor" opacity={n <= schet.zhizni ? 1 : 0.27} />
                  ))}
                </div>
              </div>
              <div className="reys-progress" aria-hidden>
                {DNI.map((d, i) => (
                  <span key={d} className={i === schet.den ? 'tekuschiy' : ''}>
                    <i
                      style={{ width: Math.min(100, Math.max(0, ((schet.km % NEDELYA) / SUTKI - i) * 100)) + '%' }}
                    />
                  </span>
                ))}
              </div>
              {edem && (
                <>
                  <div className="reys-temp">
                    <b aria-label={'Скорость ×' + schet.temp} title="Удерживайте газ для разгона до ×15">
                      {schet.maksimum ? 'МАКС ' : <FiChevronsRight aria-hidden />}×{schet.temp}
                    </b>
                    {!!schet.kofe && (
                      <span aria-label={'Кофе, осталось ' + schet.kofe + ' с'}>
                        <FiCoffee aria-hidden />
                        {schet.kofe} с
                      </span>
                    )}
                    {!!schet.schitKofe && (
                      <span aria-label={'Непробиваемый щит, осталось ' + schet.schitKofe + ' с'}>
                        <FiShield aria-hidden />
                        {schet.schitKofe} с
                      </span>
                    )}
                  </div>
                  {schet.punkt ? (
                    <Punkt p={schet.punkt} />
                  ) : (
                    <div className="reys-signal" role="status">
                      {soobshchenie(schet, podskazka, signalBonus)}
                    </div>
                  )}
                  {zvonit && <Zvonok />}
                  {!!schet.maslo && (
                    <div className="reys-maslo" role="status">
                      <FiShuffle aria-hidden />
                      Масло! Руль наоборот
                      <b>{schet.maslo} с</b>
                    </div>
                  )}
                  {schet.probka?.otkryto && <Proezd p={schet.probka} />}
                </>
              )}
            </>
          )}
          {faza === 'otschet' && <div className="reys-otschet">{otschet}</div>}
          {faza === 'pauza' && (
            <div className="reys-itog">
              <h4>Пауза</h4>
              <p>
                {schet.probka
                  ? 'Найдите единственный въезд и пройдите четыре поворота по зелёным стрелкам. Работают только кнопки «Влево» и «Вправо».'
                  : `Держите ↑ или «Газ» для разгона до ×15. Отпустите — скорость плавно снизится за 30 с. На масле руль работает наоборот ${MASLO} с. Перед платным участком уйдите с правой полосы. Три объезда подряд принесут ${BONUS_OBEZDA} очков.`}
              </p>
              <button type="button" className="reys-glavnaya" onClick={prodolzhit}>
                <FiPlay />
                Продолжить
              </button>
              <button type="button" className="reys-ssylka" onClick={() => setFaza('start')}>
                Вернуться на старт
              </button>
            </div>
          )}
          {faza === 'itog' && (
            <div className="reys-itog">
              <h4>Рейс завершён</h4>
              <strong>{chislo(schet.ochki)} очк.</strong>
              <p>
                {DNI[schet.den]} · {chislo(schet.km)} км · {schet.vremya} с · Монеты {schet.monety} · Перелёты{' '}
                {schet.prolety}
                {schet.rashody > 0 && ' · Расходы ' + chislo(schet.rashody) + ' очк.'}
              </p>
              <p role="status">{otvet}</p>
              {rekord && (
                <form className="reys-forma" onSubmit={(e) => {
                  e.preventDefault()
                  void sohranit(e.currentTarget)
                }}>
                  <input aria-label="Имя" placeholder="Имя" name="name" autoComplete="off" maxLength={16} required disabled={sohranenie} />
                  <button type="submit" className="reys-glavnaya" disabled={sohranenie}>
                    {sohranenie ? 'Сохраняем…' : 'Сохранить'}
                  </button>
                </form>
              )}
              <button
                type="button"
                className={rekord ? 'reys-ssylka' : 'reys-glavnaya'}
                disabled={sohranenie}
                onClick={() => setFaza('start')}
              >
                Новый рейс <FiArrowRight />
              </button>
            </div>
          )}
        </div>
        {upravlenie ? (
          <div className="reys-pult">
            {knopki.map((k) => {
              const action = deystvie(k, schet.maslo) as Knopka
              const [, text, Icon] = pult[action]
              return (
                <button
                  type="button"
                  key={k}
                  className={'reys-' + k + (action !== k ? ' reys-naoborot' : '')}
                  disabled={
                    !edem ||
                    (!!schet.probka && (!schet.probka.otkryto || (k !== 'levo' && k !== 'pravo'))) ||
                    (k === 'pryzhok' && !!(schet.gotov || schet.krylya))
                  }
                  aria-label={text}
                  {...(k === 'gaz'
                    ? {
                        title: 'Удерживайте для разгона до ×15',
                        'aria-pressed': schet.gaz,
                        onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
                          if (e.button !== 0) return
                          e.preventDefault()
                          e.currentTarget.setPointerCapture(e.pointerId)
                          pole.current?.focus({ preventScroll: true })
                          pedal('p' + e.pointerId, true)
                        },
                        onLostPointerCapture: (e: React.PointerEvent) => pedal('p' + e.pointerId, false),
                        onPointerUp: (e: React.PointerEvent) => pedal('p' + e.pointerId, false),
                        onPointerCancel: (e: React.PointerEvent) => pedal('p' + e.pointerId, false),
                        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
                      }
                    : { onClick: () => komandovat(k) })}
                >
                  {k === 'gaz' && schet.nakat ? <FiTrendingDown aria-hidden /> : <Icon aria-hidden />}
                  <span>
                    {k === 'gaz' ? nadpisGaza : k === 'pryzhok' && schet.gotov ? schet.gotov + ' с' : text}
                  </span>
                  {k === 'gaz' && <i aria-hidden style={{ width: schet.pedal + '%' }} />}
                  <kbd>{pult[k][0]}</kbd>
                </button>
              )
            })}
          </div>
        ) : (
          <ul className="reys-bonusy">
            {(Object.keys(bonusInfo) as (keyof typeof bonusInfo)[]).map((vid) => (
              <Bonus key={vid} vid={vid} />
            ))}
          </ul>
        )}
      </div>
      <Tablo dannye={tablo} nedostupno={netTablo} />
    </section>
  )
}
