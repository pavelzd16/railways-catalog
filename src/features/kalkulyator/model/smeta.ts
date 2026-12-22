import type { Product } from '../../../entities/product/model/types.ts'
import { priceUnitLabel } from '../../../shared/lib/price-unit.ts'
import { fmt, fmtMass } from './format.ts'
import { itogoTonn, type Stroka, type VvodPuti } from './raschet.ts'
import { tekstVedomosti } from './tekst.ts'

// Только проверенные артикулы. Не подменяем отдельный болт сборкой или старогодную деталь новой.
// Для новых 25-метровых рельсов в каталоге есть позиции под сварку, а здесь стыки болтовые.
const NEW: Record<string, string> = {
  'R50-12.5': '0751', 'R65-12.5': '0039', zhb: '0005', der: '0024',
  'nakl-r50-1': '0072', 'nakl-r65-1': '0076', 'nakl-r65-2': '0083',
  'bs-m24-150': '0766', 'bs-m27-160': '0765', 'g-m24-2': '0048',
  'p-kb50': '0002', 'p-2kb65': '0021', 'p-d50': '0066', 'p-d65': '0075', 'p-sd65': '0090',
  'klemma-pk': '0050', 'shaiba-2v': '0014',
  'k-16-165': '0045', 'k-16-205': '0761', 'k-16-230': '0762', 'k-16-280': '0763',
}
const USED: Record<string, string> = {
  'R50-12.5': '0510', 'R50-25': '0510', 'R65-12.5': '0509', 'R65-25': '0509',
  zhb: '0670', der: '0672', 'nakl-r50-1': '0882', 'klemma-pk': '0676',
}

export function skuFor(v: VvodPuti, row: Stroka) {
  const key = row.id === v.relsId ? `${row.id}-${v.dlinaRelsa}` : row.id
  const code = (v.condition === 'used' ? USED : NEW)[key]
  return code ? 'TM-' + code : undefined
}

export type PriceRow = Stroka & {
  product?: Product
  rate?: number
  unit?: string
  sum: number | null
}

export function priceRow(v: VvodPuti, row: Stroka, product?: Product): PriceRow {
  if (!product || skuFor(v, row) !== product.sku || product.condition !== (v.condition ?? 'new')) {
    return { ...row, sum: null }
  }
  const rate = product.price
  const unit = priceUnitLabel(product.specs)
  const amount = unit === 'за шт.' ? row.sht : unit === 'за тонну' ? row.tonny
    : unit === 'за кг' && row.tonny !== null ? row.tonny * 1000 : null
  if (amount === null || !rate || !Number.isFinite(rate) || rate <= 0) return { ...row, product, sum: null }
  // Нормативные массы для крепежа заданы с точностью до грамма. Считаем до округления для вывода.
  const kopecks = Math.round(rate * 100)
  const sum = Math.round(Number((kopecks * amount).toFixed(6))) / 100
  return { ...row, product, rate, unit, sum }
}

export const money = (n: number) => fmt(n, 2) + ' ₽'
export const missing = 'По запросу'
export const limits = 'Без доставки, балласта, прокладок, изоляции, противоугонов и дополнительного запаса. Состав и совместимость уточните по проекту.'
export const estimateNote = 'Расчёт ориентировочный. Итоговая стоимость зависит от партии и комплектации.'
export const jointLabels = ['Только внутри участка', 'Примыкание с одной стороны', 'Примыкание с двух сторон']

export function estimate(v: VvodPuti, rows: PriceRow[]) {
  const priced = rows.filter(r => r.sum !== null)
  const total = priced.length ? priced.reduce((s, r) => s + Math.round(r.sum! * 100), 0) / 100 : null
  const mass = itogoTonn(rows)
  const joints = rows[0].sht - 2 + 2 * (v.ends ?? 1)
  const rest = rows[0].sht * v.dlinaRelsa - v.dlinaM * 2
  const count = `С ценой — ${priced.length} из ${rows.length}`
  const summary = `${count}. Сумма по этим позициям — ${total === null ? missing : money(total)}.`
  const title = `${fmt(v.dlinaM)} м пути · ${v.relsId.replace('R', 'Р')} · ${v.shpaly === 'zhb' ? 'Ж/б шпалы, КБ' : 'Деревянные шпалы, костыльное скрепление'}`
  const settings = [
    v.condition === 'used' ? 'Старогодные материалы' : 'Новые материалы',
    v.shpalSvoi === undefined ? `Эпюра ${fmt(v.epura)} шт./км` : `${fmt(v.shpalSvoi)} шпал вручную`,
    jointLabels[v.ends ?? 1], `Стыков — ${fmt(joints)}`,
  ].join(' · ')
  const withoutMass = rows.filter(r => r.tonny === null).map(r => r.name[0].toLowerCase() + r.name.slice(1))
  const massNote = `Расчётная масса — ${fmtMass(mass)} т.` + (withoutMass.length ? ` ${withoutMass.length === 1 ? 'Не учтена' : 'Не учтены'} ${withoutMass.join(' и ')}.` : '')
  const notes = [
    massNote,
    ...rows.filter(r=>r.primechanie?.includes('· принято')).map(r=>r.name+' · '+r.primechanie?.split('· ')[1]),
    `Число целых рельсов на каждую нить — ${fmt(rows[0].sht / 2)}. Остаток по длине на обе нити — ${fmt(rest)} м.`,
    ...(v.condition === 'used' ? ['Для старогодных материалов принята номинальная масса без учёта износа.'] : []),
    limits, estimateNote,
  ]
  const text = [tekstVedomosti(v, rows), summary,
    ...priced.map(row => `${row.product!.sku} · ${row.product!.title} — ${money(row.sum!)}`),
    ...notes.slice(1)].join('\n')
  return { rows, count, title, settings, mass, notes, text, summary, total, joints, rest, pricedCount: priced.length }
}

export type Estimate = ReturnType<typeof estimate>
