import type { Drawing, Dimension } from './types.ts'

type Kit = {
  slug: string
  code: string
  sku: string
  product: string
  subtitle: string
  point: string
  note: string
  parts: Dimension[]
}

export const kits: Kit[] = [
  {
    slug: 'uzel-kb65', code: 'КБ-65', sku: 'TM-0756', product: 'kb-65',
    subtitle: 'Раздельное скрепление на железобетонной шпале',
    point: 'Внешний вид узла с подкладкой КБ-65 первого исполнения.',
    note: 'Два ряда болтов выполняют разные задачи. Ближние к рельсу удерживают клеммы, крайние соединяют подкладку со шпалой. Втулки, скобы и шайбы показаны вместе с болтами.',
    parts: [['rail', 'Рельс Р65'], ['seat', 'Подрельсовая прокладка'], ['base', 'Подкладка КБ-65'],
      ['mat', 'Прокладка под подкладку'], ['clip', 'Жёсткие клеммы'], ['clamp', 'Клеммные болты'], ['anchor', 'Закладные болты']],
  },
  {
    slug: 'uzel-zhbr65psh', code: 'ЖБР-65ПШ', sku: 'TM-0759', product: 'zhbr-65psh',
    subtitle: 'Полимерная подкладка и путевые шурупы',
    point: 'Проект МКС-01.000. Вариант с шурупами по п. 2.2.3 инструкции РЖД № 1815р.',
    note: 'Клеммы опираются на полимерную подкладку. В этом варианте у каждой клеммы есть шайба и путевой шуруп. Вариант с закладными болтами и гайками на схеме не показан.',
    parts: [['rail', 'Рельс Р65'], ['seat', 'Подрельсовая прокладка'], ['base', 'Полимерная подкладка'],
      ['clip', 'Пружинные клеммы'], ['washer', 'Шайбы'], ['screw', 'Путевые шурупы']],
  },
  {
    slug: 'uzel-ars4', code: 'АРС-4', sku: 'TM-0757', product: 'ars-4',
    subtitle: 'Анкерное скрепление на железобетонной шпале',
    point: 'Памятка ОСЖД «Упругие скрепления рельсов с упругими клеммами», с. 21. Показаны выступающие части анкера.',
    note: 'Обе головки принадлежат одному анкеру, замоноличенному в шпале. При раздвижении деталей они остаются на месте. Подклеммники отделяют клеммы от подошвы рельса.',
    parts: [['rail', 'Рельс Р65'], ['seat', 'Подрельсовая прокладка'], ['anchor', 'Головки анкера'], ['clip', 'Пружинные клеммы'],
      ['toe', 'Подклеммники'], ['insulator', 'Изолирующие уголки'], ['cam', 'Монорегуляторы']],
  },
]
export const assemblyDrawings: Drawing[] = kits.map(({slug,code,subtitle,point,note,parts,product,sku}) => ({
  slug, code, subtitle, kind: 'Узел', heading: 'Узел скрепления ' + code, group: 'Узлы', norm: '',
  standard: 'Схема узла', parts, sku,
  kitUrl: '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skrepleniya-' + product + '-na-uzel',
  sheets: [{ id: slug, label: 'Состав узла', note, point, rows: parts.map(([, title], i) => [title, String(i + 1)]) }],
}))
