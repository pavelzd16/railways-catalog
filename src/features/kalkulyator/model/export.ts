import type { Row, CellObject } from 'write-excel-file/browser'
import type { Content, TableCell } from 'pdfmake/interfaces'
import { fmt, fmtMass } from './format.ts'
import { missing, money, type Estimate } from './smeta.ts'

const dark = '#212930'
const accent = '#B44310'
const pale = '#F0F3F5'
const file = 'ПроРельс - Ведомость ВСП'
const date = () => new Date().toLocaleDateString('ru-RU')
const label = (item: Estimate['rows'][number]) => item.product
  ? item.name + '\n' + item.product.sku + ' · ' + item.product.title
  : item.name

export async function saveExcel(data: Estimate) {
  const { default: write } = await import('write-excel-file/browser')
  const band = (value: string, backgroundColor = pale, textColor = dark, height = 26): Row => [
    { value, backgroundColor, textColor, height, columnSpan: 7, alignVertical: 'center', wrap: true, fontWeight: 'bold', indent: 1 },
    null, null, null, null, null, null,
  ]
  const rows: Row[] = [
    band(`ПроРельс    /    Ведомость материалов ВСП    /    ${date()}`, dark, '#FFFFFF', 34),
    band(data.title), band(data.settings),
    ['Материал и товар каталога', 'Шт.', 'Масса, т', 'Цена, ₽', 'Единица', 'Сумма, ₽', 'Источник массы'].map(value => ({
      value, fontWeight: 'bold', textColor: '#FFFFFF', backgroundColor: accent, height: 25, alignVertical: 'center', indent: 1,
    })),
  ]
  data.rows.forEach((item, i) => {
    const style = { backgroundColor: i % 2 ? pale : '#FFFFFF', alignVertical: 'center', wrap: true, height: 52, indent: 1 } as const
    const number = (value: number | null | undefined, format: string): CellObject | null =>
      value == null ? null : { ...style, value, type: Number, align: 'right', format }
    rows.push([
      { ...style, value: label(item) },
      number(item.sht, '#,##0'), number(item.tonny, '#,##0.000000'),
      number(item.rate, '#,##0.00'), { ...style, value: item.unit ?? '' },
      item.sum === null ? { ...style, value: missing, textColor: accent } : number(item.sum, '#,##0.00'),
      { ...style, value: item.istochnik ? item.istochnik.doc + ', ' + item.istochnik.mesto : 'Нет данных' },
    ])
  })
  const bold = { fontWeight: 'bold', backgroundColor: dark, textColor: '#FFFFFF', alignVertical: 'center', height: 28, indent: 1 } as const
  rows.push([
    { ...bold, value: data.count }, { ...bold }, { ...bold, type: 'Formula', value: `SUM(C5:C${rows.length})`, format: '#,##0.000000' },
    { ...bold }, { ...bold }, data.total === null ? { ...bold, value: missing } :
      { ...bold, type: 'Formula', value: `SUM(F5:F${rows.length})`, format: '#,##0.00' }, { ...bold },
  ])
  data.notes.forEach(note => rows.push(band(note, '#FFFFFF', dark, 30)))
  await write(rows, {
    sheet: 'Ведомость', showGridLines: false, orientation: 'landscape',
    columns: [58, 13, 19, 17, 15, 23, 33].map(width => ({ width })),
  }).toFile(file + '.xlsx')
}

export async function savePdf(data: Estimate) {
  const [{ default: pdf }, { default: fonts }] = await Promise.all([
    import('pdfmake/build/pdfmake'), import('pdfmake/build/vfs_fonts'),
  ])
  pdf.addVirtualFileSystem(fonts)
  const body: TableCell[][] = [
    ['Материал', 'Шт.', 'Масса, т', 'Цена, ₽', 'Сумма, ₽'].map((text, i) => ({
      text, bold: true, color: '#ffffff', fillColor: dark, alignment: i ? 'right' : 'left',
    })),
  ]
  data.rows.forEach((row, i) => {
    const fillColor = i % 2 ? pale : '#FFFFFF'
    const name: Content[] = [{ text: row.name.replace('⌀24', 'диаметром 24 мм'), bold: true }]
    if (row.product) name.push({ text: row.product.sku + ' · ' + row.product.title, color: '#525D68', fontSize: 8 })
    const numeric = (text: string): TableCell => ({ text, alignment: 'right', fillColor })
    body.push([
      { stack: name, fillColor }, numeric(fmt(row.sht)), numeric(row.tonny === null ? '—' : fmtMass(row.tonny)),
      numeric(row.rate ? fmt(row.rate, 2) + '\n' + row.unit : '—'),
      numeric(row.sum === null ? missing : fmt(row.sum, 2)),
    ])
  })
  await pdf.createPdf({
    info: { title: file, author: 'ПроРельс' },
    pageSize: 'A4', pageMargins: [30, 30, 30, 40],
    defaultStyle: { fontSize: 9, color: dark, lineHeight: 1.18 },
    footer: (n, total) => ({
      text: `prorelsa.ru     /     ${date()}     /     ${n} из ${total}`, color: '#566371', fontSize: 8, margin: [30, 10],
    }),
    content: [
      { text: 'ПроРельс    /    ИНВИА', bold: true, fontSize: 12, color: accent },
      { text: 'Ведомость материалов ВСП', bold: true, fontSize: 22, margin: [0, 7, 0, 5] },
      { text: data.title, fontSize: 12, bold: true },
      { text: data.settings, margin: [0, 3, 0, 14] },
      { table: { widths: ['*', 49, 62, 70, 85], headerRows: 1, dontBreakRows: true, body },
        layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 6, paddingBottom: () => 6 } },
      { columns: [
        { text: data.count, bold: true, fontSize: 11 },
        { text: data.total === null ? missing : money(data.total), alignment: 'right', color: accent, bold: true, fontSize: 15 },
      ], margin: [0, 12, 0, 8] },
      ...data.notes.map(text => ({ text, fontSize: 9, marginBottom: 4, color: '#46505B' })),
    ],
  }).download(file + '.pdf')
}
