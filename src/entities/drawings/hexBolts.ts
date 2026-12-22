import type { Drawing } from './types.ts'

// ГОСТ 7798-70, таблица 1. Крупный шаг, под ключ, высота, минимумы e и dw.
const heads: Record<number, number[]> = {
  16: [2, 24, 10, 26.2, 22],
  20: [2.5, 30, 12.5, 33, 27.7],
  22: [2.5, 34, 14, 37.3, 31.4],
  24: [3, 36, 15, 39.6, 33.2],
  30: [3.5, 46, 18.7, 50.9, 42.7],
}

// Длина резьбы по таблице 2 зависит и от диаметра, и от длины болта.
export const hexBolts = [
  [792, 16, 70, 38], [793, 20, 90, 46], [794, 22, 110, 50],
  [795, 24, 90, 54], [796, 24, 100, 54], [797, 24, 110, 54],
  [798, 24, 120, 54], [799, 24, 140, 60], [800, 30, 120, 66],
  [801, 30, 130, 72], [802, 30, 170, 72], [803, 20, 80, 46],
].map(([id, d, l, b]) => {
  const accurate = id === 803
  const [p, s, k, e, dw] = accurate ? [2.5, 30, 12.5, 33.5, 28.2] : heads[d]
  const standard = accurate ? 'ГОСТ 7805-70' : 'ГОСТ 7798-70'
  const grade = accurate ? 'A' : 'B'
  const code = 'М' + d + '×' + l
  const slug = 'hex-m' + d + 'x' + l
  const drawing: Drawing = {
    sku: 'TM-0' + id, slug, code, standard, group: 'Болты', norm: '',
    kind: 'Болт', subtitle: 'Класс точности ' + grade,
    heading: 'Болт ' + code + ' с шестигранной головкой',
    sheets: [{
      id: slug, label: code, point: 'Таблицы 1 и 2',
      note: 'Показано исполнение 1 с крупным шагом и неполной резьбой. Класс прочности и покрытие уточняйте при заказе.',
      rows: [['Резьба', 'М' + d], ['Длина', String(l)], ['Длина резьбы', String(b)], ['Шаг', String(p).replace('.', ',')]],
    }],
  }
  return { d, l, b, p, s, k, e, dw, grade, drawing }
})
