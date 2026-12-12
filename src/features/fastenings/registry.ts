export interface Fastening {
  slug: string
  name: string
  family: 'КБ' | 'АРС' | 'ЖБР' | 'КД'
  rail: 'Р50' | 'Р65'
  support: string
  description: string
  target: string
  sale: 'узел' | 'шпала' | 'подкладка'
  focus: number
  reference: string
}

const concrete = 'Железобетонная шпала'
const timber = 'Деревянная шпала'
const album = 'Альбом чертежей верхнего строения железнодорожного пути, МПС, 1995 г.'
const zhbr = 'Инструкция ОАО «РЖД» № 1815р, приложение 1'

export const fastenings: Fastening[] = [
  {
    slug: 'kb-65',
    name: 'КБ-65',
    family: 'КБ',
    rail: 'Р65',
    support: concrete,
    focus: 6,
    description:
      'У КБ-65 две пары болтов. Внутренние держат клеммы, а наружные соединяют подкладку со шпалой. При разборке видны оба слоя прокладок.',
    target: '0756',
    sale: 'узел',
    reference: album + ' Таблица 20.',
  },
  {
    slug: 'kb-50',
    name: 'КБ-50',
    family: 'КБ',
    rail: 'Р50',
    support: concrete,
    focus: 2,
    description:
      'Под узкую подошву Р50 нужна своя подкладка. На модели показан промежуточный узел с клеммами ПК. В карточке комплекта указано количество на обе нити пути.',
    target: '0889',
    sale: 'шпала',
    reference: album + ' Таблица 21.',
  },
  {
    slug: 'ars-4',
    name: 'АРС-4',
    family: 'АРС',
    rail: 'Р65',
    support: concrete,
    focus: 1,
    description:
      'Две пружинные клеммы опираются на подклеммники. Положение монорегулятора определяет прижатие. Анкер заделан в бетон и остаётся в шпале.',
    target: '0757',
    sale: 'узел',
    reference: 'Альбом ОАО «РЖД», таблица 24. Показан один из вариантов узла АРС-4.',
  },
  {
    slug: 'zhbr-65',
    name: 'ЖБР-65',
    family: 'ЖБР',
    rail: 'Р65',
    support: concrete,
    focus: 2,
    description:
      'В болтовом исполнении ЖБР-65 прижимная скоба передаёт усилие от гайки на пружинную клемму. Между рельсом и шпалой лежит упругая прокладка.',
    target: '0230',
    sale: 'узел',
    reference: zhbr + ', рис. 1.1. Вариант с упорными скобами.',
  },
  {
    slug: 'zhbr-65sh',
    name: 'ЖБР-65Ш',
    family: 'ЖБР',
    rail: 'Р65',
    support: concrete,
    focus: 6,
    description:
      'Подошва опирается на прокладку между двумя боковыми упорами. Шурупы проходят через прижимные скобы и входят в дюбели шпалы.',
    target: '0758',
    sale: 'узел',
    reference: zhbr + ', рис. 1.2. Шурупное исполнение.',
  },
  {
    slug: 'zhbr-65psh',
    name: 'ЖБР-65ПШ',
    family: 'ЖБР',
    rail: 'Р65',
    support: concrete,
    focus: 5,
    description:
      'Между шпалой и рельсом находится подкладка с направляющими вставками и пружинными клеммами. Здесь показан вариант с шурупами.',
    target: '0759',
    sale: 'узел',
    reference: 'Комплектация ЖБР-65ПШ по карточке TM-0759. Исполнение крепежа сверяют с проектом.',
  },
  {
    slug: 'zhbr-65pshm',
    name: 'ЖБР-65ПШМ',
    family: 'ЖБР',
    rail: 'Р65',
    support: concrete,
    focus: 5,
    description:
      'У подкладки ЖБРМ загнуты наружные кромки. В её отверстиях расположены направляющие вставки. При разборке видны упругие элементы под подкладкой.',
    target: '0760',
    sale: 'узел',
    reference: zhbr + ', рис. 1.4. Вариант с путевыми шурупами.',
  },
  {
    slug: 'kd-65',
    name: 'КД-65',
    family: 'КД',
    rail: 'Р65',
    support: timber,
    focus: 2,
    description:
      'В показанном узле четыре путевых шурупа удерживают подкладку на деревянной шпале. Клеммы прижимают подошву Р65 к подрельсовой прокладке.',
    target: '0053',
    sale: 'подкладка',
    reference: album + ' Чертёж 95. Подкладка по ГОСТ 16277-2016.',
  },
  {
    slug: 'kd-50',
    name: 'КД-50',
    family: 'КД',
    rail: 'Р50',
    support: timber,
    focus: 2,
    description:
      'Посадочное место между ребордами рассчитано на профиль Р50. Четыре отверстия для шурупов расположены попарно у краёв подкладки.',
    target: '0040',
    sale: 'подкладка',
    reference: 'ГОСТ 16277-2016, чертёж подкладки КД50. Схема узла с клеммами ПК.',
  },
]
export const atlasPath = (f: Fastening) => (f === fastenings[0] ? '/atlas' : '/atlas/' + f.slug)
export const fasteningAt = (path: string) => fastenings.find((f) => atlasPath(f) === path)
export function fasteningForSku(sku?: string) {
  return fastenings.find((f) => 'TM-' + f.target === sku || (sku === 'TM-0890' && f.slug === 'kb-65'))
}
