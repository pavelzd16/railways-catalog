// Склады и направления отгрузки для карты на странице «Доставка».
// Координаты — центры городов, градусы. `podpis` — с какой стороны от точки подпись на карте.
// `izgib` — прогиб дуги от склада к городу
// в долях хорды: плюс — к северу, минус — к югу (по умолчанию 0.16), чтобы соседние дуги не сливались.

export type StoronaPodpisi = 'sverhu' | 'snizu' | 'sleva' | 'sprava'

/** Цвет маршрутов склада: основной — фирменный оранжевый, второй — синий. */
export type Ton = 'osnovnoy' | 'vtoroy'

export interface Sklad {
  id: 'zelenodolsk' | 'ekaterinburg'
  nazvanie: string
  /** «в Зеленодольске» — для легенды. */
  gde: string
  oblast: string
  /** Вторая строка подписи на карте. */
  primechanie: string
  dolgota: number
  shirota: number
  ton: Ton
  podpis: StoronaPodpisi
  /** На узком экране подпись без плашки: под точкой слева или справа от неё либо над точкой. */
  podpisNaTelefone: 'sleva' | 'sprava' | 'sverhu'
}

export interface Gorod {
  id: string
  nazvanie: string
  dolgota: number
  shirota: number
  /** Без постоянной подписи город и его маршрут раскрываются при выборе. */
  podpis?: StoronaPodpisi
  izgib?: Record<string, number>
  /** Для этого склада отдельная дуга не нужна, город рядом. */
  ryadomSoSkladom?: Sklad['id']
  /** Расстояние от каждого склада. Ноль означает доставку в том же городе. */
  km: Record<Sklad['id'], number>
}

export interface Region {
  nazvanie: string
  goroda: Gorod[]
}

export const SKLADY: Sklad[] = [
  {
    id: 'zelenodolsk',
    nazvanie: 'Зеленодольск',
    gde: 'в Зеленодольске',
    oblast: 'Республика Татарстан',
    primechanie: 'склад под Казанью',
    dolgota: 48.518,
    shirota: 55.843,
    ton: 'osnovnoy',
    podpis: 'sverhu',
    podpisNaTelefone: 'sleva',
  },
  {
    id: 'ekaterinburg',
    nazvanie: 'Екатеринбург',
    gde: 'в Екатеринбурге',
    oblast: 'Свердловская область',
    primechanie: 'склад',
    dolgota: 60.605,
    shirota: 56.838,
    ton: 'vtoroy',
    podpis: 'sprava',
    podpisNaTelefone: 'sverhu',
  },
]

const Z = 'zelenodolsk'
const E = 'ekaterinburg'

// Срок в пути после отгрузки. Каждая начатая часть дня считается за целый день.
export const PROBEG = { min: 700, max: 800 }

export function srokDostavki(km: number): string {
  if (km === 0) return 'уточним'
  const ot = Math.ceil(km / PROBEG.max)
  const doDney = Math.ceil(km / PROBEG.min)
  const chislo = ot === doDney ? String(ot) : `${ot}–${doDney}`
  const ostatok = doDney % 100
  const edinicy = doDney % 10
  if (ostatok >= 11 && ostatok <= 14) return `${chislo} дней`
  if (edinicy === 1) return `${chislo} день`
  return `${chislo} ${edinicy >= 2 && edinicy <= 4 ? 'дня' : 'дней'}`
}

// Дорожные расстояния от центров Зеленодольска и Екатеринбурга до центров городов, в км.
// OSRM Table (driving), данные © OpenStreetMap contributors, 13.12.2026.
export const REGIONY: Region[] = [
  {
    nazvanie: 'Центральная Россия',
    goroda: [
      { id: 'balashiha', nazvanie: 'Балашиха', km: { [Z]: 765, [E]: 1631 }, dolgota: 37.938, shirota: 55.797 },
      { id: 'bryansk', nazvanie: 'Брянск', km: { [Z]: 1185, [E]: 2052 }, dolgota: 34.364, shirota: 53.243, izgib: { [Z]: -0.16 } },
      { id: 'voronezh', nazvanie: 'Воронеж', km: { [Z]: 991, [E]: 1762 }, dolgota: 39.2, shirota: 51.672, podpis: 'sleva', izgib: { [Z]: -0.1 } },
      { id: 'moskva', nazvanie: 'Москва', km: { [Z]: 798, [E]: 1665 }, dolgota: 37.617, shirota: 55.756, podpis: 'sverhu', izgib: { [Z]: 0.32 } },
      { id: 'ryazan', nazvanie: 'Рязань', km: { [Z]: 747, [E]: 1606 }, dolgota: 39.736, shirota: 54.63 },
      { id: 'smolensk', nazvanie: 'Смоленск', km: { [Z]: 1196, [E]: 2063 }, dolgota: 32.045, shirota: 54.782, izgib: { [Z]: -0.12 } },
      { id: 'yaroslavl', nazvanie: 'Ярославль', km: { [Z]: 717, [E]: 1540 }, dolgota: 39.894, shirota: 57.626 },
    ],
  },
  {
    nazvanie: 'Северо-Запад',
    goroda: [
      { id: 'peterburg', nazvanie: 'Санкт-Петербург', km: { [Z]: 1484, [E]: 2351 }, dolgota: 30.316, shirota: 59.939, podpis: 'sprava' },
    ],
  },
  {
    nazvanie: 'Урал',
    goroda: [
      { id: 'ekaterinburg', nazvanie: 'Екатеринбург', km: { [Z]: 913, [E]: 0 }, dolgota: 60.605, shirota: 56.838 },
      { id: 'tyumen', nazvanie: 'Тюмень', km: { [Z]: 1240, [E]: 329 }, dolgota: 65.535, shirota: 57.153 },
      { id: 'chelyabinsk', nazvanie: 'Челябинск', km: { [Z]: 990, [E]: 207 }, dolgota: 61.403, shirota: 55.16 },
    ],
  },
  {
    nazvanie: 'Поволжье и Приуралье',
    goroda: [
      { id: 'izhevsk', nazvanie: 'Ижевск', km: { [Z]: 412, [E]: 565 }, dolgota: 53.205, shirota: 56.852 },
      { id: 'kazan', nazvanie: 'Казань', km: { [Z]: 42, [E]: 864 }, dolgota: 49.106, shirota: 55.796, ryadomSoSkladom: Z },
      { id: 'chelny', nazvanie: 'Набережные Челны', km: { [Z]: 290, [E]: 627 }, dolgota: 52.396, shirota: 55.744 },
      { id: 'nizhniy', nazvanie: 'Нижний Новгород', km: { [Z]: 352, [E]: 1264 }, dolgota: 44.002, shirota: 56.327 },
      { id: 'orenburg', nazvanie: 'Оренбург', km: { [Z]: 769, [E]: 909 }, dolgota: 55.101, shirota: 51.768 },
      { id: 'perm', nazvanie: 'Пермь', km: { [Z]: 627, [E]: 361 }, dolgota: 56.229, shirota: 58.01 },
      { id: 'samara', nazvanie: 'Самара', km: { [Z]: 419, [E]: 888 }, dolgota: 50.1, shirota: 53.195 },
      { id: 'saratov', nazvanie: 'Саратов', km: { [Z]: 674, [E]: 1300 }, dolgota: 46.035, shirota: 51.533 },
      { id: 'tolyatti', nazvanie: 'Тольятти', km: { [Z]: 394, [E]: 920 }, dolgota: 49.419, shirota: 53.509 },
      { id: 'ulyanovsk', nazvanie: 'Ульяновск', km: { [Z]: 228, [E]: 1001 }, dolgota: 48.402, shirota: 54.315 },
      { id: 'ufa', nazvanie: 'Уфа', km: { [Z]: 579, [E]: 535 }, dolgota: 55.958, shirota: 54.735 },
    ],
  },
  {
    nazvanie: 'Сибирь',
    goroda: [
      { id: 'barnaul', nazvanie: 'Барнаул', km: { [Z]: 2760, [E]: 1849 }, dolgota: 83.777, shirota: 53.348 },
      { id: 'irkutsk', nazvanie: 'Иркутск', km: { [Z]: 4299, [E]: 3388 }, dolgota: 104.28, shirota: 52.287, podpis: 'snizu', izgib: { [Z]: -0.09, [E]: -0.09 } },
      { id: 'kemerovo', nazvanie: 'Кемерово', km: { [Z]: 2735, [E]: 1824 }, dolgota: 86.088, shirota: 55.355 },
      { id: 'krasnoyarsk', nazvanie: 'Красноярск', km: { [Z]: 3246, [E]: 2335 }, dolgota: 92.867, shirota: 56.009, podpis: 'sprava', izgib: { [Z]: 0.27, [E]: 0.3 } },
      { id: 'novokuznetsk', nazvanie: 'Новокузнецк', km: { [Z]: 2840, [E]: 1929 }, dolgota: 87.136, shirota: 53.757 },
      { id: 'novosibirsk', nazvanie: 'Новосибирск', km: { [Z]: 2477, [E]: 1566 }, dolgota: 82.92, shirota: 55.03, podpis: 'snizu', izgib: { [Z]: 0.16, [E]: -0.08 } },
      { id: 'omsk', nazvanie: 'Омск', km: { [Z]: 1826, [E]: 915 }, dolgota: 73.368, shirota: 54.989, podpis: 'snizu', izgib: { [Z]: 0.26, [E]: 0.1 } },
      { id: 'tomsk', nazvanie: 'Томск', km: { [Z]: 2727, [E]: 1816 }, dolgota: 84.974, shirota: 56.485 },
    ],
  },
  {
    nazvanie: 'Дальний Восток',
    goroda: [
      { id: 'vladivostok', nazvanie: 'Владивосток', km: { [Z]: 7978, [E]: 7149 }, dolgota: 131.885, shirota: 43.116, podpis: 'snizu', izgib: { [Z]: -0.38, [E]: -0.38 } },
      { id: 'habarovsk', nazvanie: 'Хабаровск', km: { [Z]: 7489, [E]: 6578 }, dolgota: 135.071, shirota: 48.48, podpis: 'sverhu', izgib: { [Z]: 0.29, [E]: 0.29 } },
    ],
  },
  {
    nazvanie: 'Юг России',
    goroda: [
      { id: 'astrahan', nazvanie: 'Астрахань', km: { [Z]: 1475, [E]: 2115 }, dolgota: 48.033, shirota: 46.348, izgib: { [Z]: -0.16 } },
      { id: 'volgograd', nazvanie: 'Волгоград', km: { [Z]: 1045, [E]: 1685 }, dolgota: 44.516, shirota: 48.708 },
      { id: 'krasnodar', nazvanie: 'Краснодар', km: { [Z]: 1725, [E]: 2422 }, dolgota: 38.975, shirota: 45.035, podpis: 'sleva', izgib: { [Z]: 0.3 } },
      { id: 'mahachkala', nazvanie: 'Махачкала', km: { [Z]: 1874, [E]: 2514 }, dolgota: 47.505, shirota: 42.984, podpis: 'snizu', izgib: { [Z]: -0.35, [E]: -0.35 } },
      { id: 'rostov', nazvanie: 'Ростов-на-Дону', km: { [Z]: 1456, [E]: 2153 }, dolgota: 39.718, shirota: 47.222, izgib: { [Z]: -0.14 } },
      { id: 'sevastopol', nazvanie: 'Севастополь', km: { [Z]: 2162, [E]: 2860 }, dolgota: 33.525, shirota: 44.616 },
      { id: 'stavropol', nazvanie: 'Ставрополь', km: { [Z]: 1605, [E]: 2246 }, dolgota: 41.969, shirota: 45.044 },
    ],
  },
  {
    nazvanie: 'Казахстан',
    goroda: [
      { id: 'aktobe', nazvanie: 'Актобе', km: { [Z]: 1040, [E]: 1001 }, dolgota: 57.167, shirota: 50.283 },
      { id: 'almaty', nazvanie: 'Алматы', km: { [Z]: 3177, [E]: 2347 }, dolgota: 76.945, shirota: 43.239, podpis: 'sprava', izgib: { [Z]: 0.12, [E]: 0.12 } },
      { id: 'astana', nazvanie: 'Астана', km: { [Z]: 1943, [E]: 1124 }, dolgota: 71.449, shirota: 51.169, podpis: 'sleva', izgib: { [Z]: -0.14, [E]: -0.16 } },
      { id: 'karaganda', nazvanie: 'Караганда', km: { [Z]: 2169, [E]: 1340 }, dolgota: 73.102, shirota: 49.806 },
      { id: 'shymkent', nazvanie: 'Шымкент', km: { [Z]: 2566, [E]: 2343 }, dolgota: 69.59, shirota: 42.317, podpis: 'sleva', izgib: { [Z]: -0.28, [E]: -0.28 } },
    ],
  },
]
