// Склады и направления отгрузки для карты на странице «Доставка».
// Координаты — центры городов, градусы. `podpis` — с какой стороны от точки подпись на карте.
// `sklady` — с каких складов везём в город. `izgib` — прогиб дуги от склада к городу
// в долях хорды: плюс — к северу, минус — к югу (по умолчанию 0.16), чтобы соседние дуги не сливались.

export type StoronaPodpisi = 'sverhu' | 'snizu' | 'sleva' | 'sprava'

/** Цвет маршрутов склада: основной — фирменный оранжевый, второй — синий. */
export type Ton = 'osnovnoy' | 'vtoroy'

export interface Sklad {
  id: string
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
  sklady: string[]
  izgib?: Record<string, number>
  /** Город вплотную к складу: отдельной точки и дуги на карте нет. */
  ryadomSoSkladom?: string
  /** Примерное расстояние по дорогам от Зеленодольска. */
  km: number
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
  const ot = Math.ceil(km / PROBEG.max)
  const doDney = Math.ceil(km / PROBEG.min)
  const chislo = ot === doDney ? String(ot) : `${ot}–${doDney}`
  const ostatok = doDney % 100
  const edinicy = doDney % 10
  if (ostatok >= 11 && ostatok <= 14) return `${chislo} дней`
  if (edinicy === 1) return `${chislo} день`
  return `${chislo} ${edinicy >= 2 && edinicy <= 4 ? 'дня' : 'дней'}`
}

// Расстояния между центрами городов от Зеленодольска по дорогам, округлены до км.
// OSRM Table (driving), данные © OpenStreetMap contributors, 13.12.2026.
export const REGIONY: Region[] = [
  {
    nazvanie: 'Центральная Россия',
    goroda: [
      { id: 'balashiha', nazvanie: 'Балашиха', km: 765, dolgota: 37.938, shirota: 55.797, sklady: [Z] },
      { id: 'bryansk', nazvanie: 'Брянск', km: 1185, dolgota: 34.364, shirota: 53.243, sklady: [Z], izgib: { [Z]: -0.16 } },
      { id: 'voronezh', nazvanie: 'Воронеж', km: 991, dolgota: 39.2, shirota: 51.672, sklady: [Z], podpis: 'sleva', izgib: { [Z]: -0.1 } },
      { id: 'moskva', nazvanie: 'Москва', km: 798, dolgota: 37.617, shirota: 55.756, sklady: [Z], podpis: 'sverhu', izgib: { [Z]: 0.32 } },
      { id: 'ryazan', nazvanie: 'Рязань', km: 747, dolgota: 39.736, shirota: 54.63, sklady: [Z] },
      { id: 'smolensk', nazvanie: 'Смоленск', km: 1196, dolgota: 32.045, shirota: 54.782, sklady: [Z], izgib: { [Z]: -0.12 } },
      { id: 'yaroslavl', nazvanie: 'Ярославль', km: 717, dolgota: 39.894, shirota: 57.626, sklady: [Z] },
    ],
  },
  {
    nazvanie: 'Северо-Запад',
    goroda: [
      { id: 'peterburg', nazvanie: 'Санкт-Петербург', km: 1484, dolgota: 30.316, shirota: 59.939, sklady: [Z], podpis: 'sprava' },
    ],
  },
  {
    nazvanie: 'Урал',
    goroda: [
      { id: 'ekaterinburg', nazvanie: 'Екатеринбург', km: 913, dolgota: 60.605, shirota: 56.838, sklady: [Z] },
      { id: 'tyumen', nazvanie: 'Тюмень', km: 1240, dolgota: 65.535, shirota: 57.153, sklady: [Z] },
      { id: 'chelyabinsk', nazvanie: 'Челябинск', km: 990, dolgota: 61.403, shirota: 55.16, sklady: [Z, E] },
    ],
  },
  {
    nazvanie: 'Поволжье и Приуралье',
    goroda: [
      { id: 'izhevsk', nazvanie: 'Ижевск', km: 412, dolgota: 53.205, shirota: 56.852, sklady: [Z] },
      { id: 'kazan', nazvanie: 'Казань', km: 42, dolgota: 49.106, shirota: 55.796, sklady: [Z], ryadomSoSkladom: Z },
      { id: 'chelny', nazvanie: 'Набережные Челны', km: 290, dolgota: 52.396, shirota: 55.744, sklady: [Z] },
      { id: 'nizhniy', nazvanie: 'Нижний Новгород', km: 352, dolgota: 44.002, shirota: 56.327, sklady: [Z] },
      { id: 'orenburg', nazvanie: 'Оренбург', km: 769, dolgota: 55.101, shirota: 51.768, sklady: [Z] },
      { id: 'perm', nazvanie: 'Пермь', km: 627, dolgota: 56.229, shirota: 58.01, sklady: [Z, E] },
      { id: 'samara', nazvanie: 'Самара', km: 419, dolgota: 50.1, shirota: 53.195, sklady: [Z] },
      { id: 'saratov', nazvanie: 'Саратов', km: 674, dolgota: 46.035, shirota: 51.533, sklady: [Z] },
      { id: 'tolyatti', nazvanie: 'Тольятти', km: 394, dolgota: 49.419, shirota: 53.509, sklady: [Z] },
      { id: 'ulyanovsk', nazvanie: 'Ульяновск', km: 228, dolgota: 48.402, shirota: 54.315, sklady: [Z] },
      { id: 'ufa', nazvanie: 'Уфа', km: 579, dolgota: 55.958, shirota: 54.735, sklady: [Z, E] },
    ],
  },
  {
    nazvanie: 'Сибирь',
    goroda: [
      { id: 'barnaul', nazvanie: 'Барнаул', km: 2760, dolgota: 83.777, shirota: 53.348, sklady: [Z] },
      { id: 'irkutsk', nazvanie: 'Иркутск', km: 4299, dolgota: 104.28, shirota: 52.287, sklady: [Z], podpis: 'snizu', izgib: { [Z]: -0.09 } },
      { id: 'kemerovo', nazvanie: 'Кемерово', km: 2735, dolgota: 86.088, shirota: 55.355, sklady: [Z] },
      { id: 'krasnoyarsk', nazvanie: 'Красноярск', km: 3246, dolgota: 92.867, shirota: 56.009, sklady: [Z, E], podpis: 'sprava', izgib: { [Z]: 0.27, [E]: 0.3 } },
      { id: 'novokuznetsk', nazvanie: 'Новокузнецк', km: 2840, dolgota: 87.136, shirota: 53.757, sklady: [Z] },
      { id: 'novosibirsk', nazvanie: 'Новосибирск', km: 2477, dolgota: 82.92, shirota: 55.03, sklady: [Z, E], podpis: 'snizu', izgib: { [Z]: 0.16, [E]: -0.08 } },
      { id: 'omsk', nazvanie: 'Омск', km: 1826, dolgota: 73.368, shirota: 54.989, sklady: [Z, E], podpis: 'snizu', izgib: { [Z]: 0.26, [E]: 0.1 } },
      { id: 'tomsk', nazvanie: 'Томск', km: 2727, dolgota: 84.974, shirota: 56.485, sklady: [Z] },
    ],
  },
  {
    nazvanie: 'Дальний Восток',
    goroda: [
      { id: 'vladivostok', nazvanie: 'Владивосток', km: 7978, dolgota: 131.885, shirota: 43.116, sklady: [Z], podpis: 'snizu', izgib: { [Z]: -0.38 } },
      { id: 'habarovsk', nazvanie: 'Хабаровск', km: 7489, dolgota: 135.071, shirota: 48.48, sklady: [Z], podpis: 'sverhu', izgib: { [Z]: 0.29 } },
    ],
  },
  {
    nazvanie: 'Юг России',
    goroda: [
      { id: 'astrahan', nazvanie: 'Астрахань', km: 1475, dolgota: 48.033, shirota: 46.348, sklady: [Z], izgib: { [Z]: -0.16 } },
      { id: 'volgograd', nazvanie: 'Волгоград', km: 1045, dolgota: 44.516, shirota: 48.708, sklady: [Z] },
      { id: 'krasnodar', nazvanie: 'Краснодар', km: 1725, dolgota: 38.975, shirota: 45.035, sklady: [Z], podpis: 'sleva', izgib: { [Z]: 0.3 } },
      { id: 'mahachkala', nazvanie: 'Махачкала', km: 1874, dolgota: 47.505, shirota: 42.984, sklady: [Z], podpis: 'snizu', izgib: { [Z]: -0.35 } },
      { id: 'rostov', nazvanie: 'Ростов-на-Дону', km: 1456, dolgota: 39.718, shirota: 47.222, sklady: [Z], izgib: { [Z]: -0.14 } },
      { id: 'sevastopol', nazvanie: 'Севастополь', km: 2162, dolgota: 33.525, shirota: 44.616, sklady: [Z] },
      { id: 'stavropol', nazvanie: 'Ставрополь', km: 1605, dolgota: 41.969, shirota: 45.044, sklady: [Z] },
    ],
  },
  {
    nazvanie: 'Казахстан',
    goroda: [
      { id: 'aktobe', nazvanie: 'Актобе', km: 1040, dolgota: 57.167, shirota: 50.283, sklady: [Z] },
      { id: 'almaty', nazvanie: 'Алматы', km: 3177, dolgota: 76.945, shirota: 43.239, sklady: [Z], podpis: 'sprava', izgib: { [Z]: 0.12 } },
      { id: 'astana', nazvanie: 'Астана', km: 1943, dolgota: 71.449, shirota: 51.169, sklady: [Z, E], podpis: 'sleva', izgib: { [Z]: -0.14, [E]: -0.16 } },
      { id: 'karaganda', nazvanie: 'Караганда', km: 2169, dolgota: 73.102, shirota: 49.806, sklady: [Z] },
      { id: 'shymkent', nazvanie: 'Шымкент', km: 2566, dolgota: 69.59, shirota: 42.317, sklady: [Z], podpis: 'sleva', izgib: { [Z]: -0.28 } },
    ],
  },
]
