import write, { type Row } from 'write-excel-file/browser'
import type { PriceSection } from './model'
import { PHONE_FREE } from '@/shared/lib/phones'

export async function savePriceList(sections: PriceSection[]) {
  const date = new Date().toLocaleDateString('ru-RU', { timeZone: 'Europe/Moscow' })
  const titles = ['Раздел', 'Артикул', 'Материал', 'ГОСТ / ТУ', 'Масса', 'Наличие', 'Состояние', 'Цена, ₽', 'Единица цены', 'Карточка']
  const dark = { backgroundColor: '#222A31', fontWeight: 'bold', textColor: '#FFFFFF', alignVertical: 'center', height: 28, indent: 1 } as const
  const heading = (value: string): Row => [{ ...dark, value, columnSpan: titles.length }, ...titles.slice(1).map(() => null)]
  const rows: Row[] = [
    heading('ПроРельс    /    Прайс-лист    /    ' + date + '    /    ' + PHONE_FREE + '    /    prorelsa.ru'),
    heading('Цена зависит от объёма партии. Состав файла соответствует выбранным фильтрам.'),
    titles.map(value => ({ ...dark, value, backgroundColor: '#B44010' })),
  ]
  for (const section of sections) {
    for (const item of section.rows) {
      const height = 16 * Math.max(3, Math.ceil(item.title.length / 36), Math.ceil(item.standard.length / 26),
        Math.ceil(item.mass.length / 18), Math.ceil(item.unit.length / 18)) + 12
      const style = { backgroundColor: rows.length % 2 ? '#FFFFFF' : '#F1F4F6', wrap: true, height, alignVertical: 'center', indent: 1 } as const
      const cell = (value: string) => ({ ...style, value })
      rows.push([
        cell(section.name), cell(item.sku), cell(item.title), cell(item.standard || '—'), cell(item.mass),
        cell(item.stock ? 'В наличии' : 'Под заказ'), cell(item.used ? 'Б/у' : 'Новый'),
        item.price == null ? cell('По запросу') : {
          ...style, value: item.price, type: Number, fontWeight: 'bold', align: 'right',
          format: (item.from ? '"от "' : '') + '#,##0.00',
        },
        cell(item.price == null ? '' : item.unit), cell('https://prorelsa.ru' + item.url),
      ])
    }
  }
  await write(rows, {
    sheet: 'Прайс-лист', stickyRowsCount: 3, showGridLines: false, orientation: 'landscape',
    columns: [33, 15, 54, 37, 28, 17, 16, 22, 26, 44].map(width => ({ width })),
  }).toFile('ПроРельс - Прайс-лист ' + date + '.xlsx')
}
