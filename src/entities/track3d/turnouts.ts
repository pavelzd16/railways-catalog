import type { TrackDesign, TrackItem } from './types.ts'
import { projectFor } from './turnoutProjects.ts'
import { makePlan } from './turnoutPlan.ts'
import { buildModel, changeRoute } from './turnoutModel.ts'

export function turnoutDesign(item: TrackItem): TrackDesign {
  if (item.condition !== 'new' || item.family !== 'turnout') throw new Error('Требуется новый перевод')
  const p = projectFor(item.sku)
  const facts: TrackDesign['facts'] = [['Рельс', 'Р' + p.profile]]
  if (p.code) facts.push(['Проект', p.code])
  if (p.mark) {
    const numerator = p.layout === 'diamond' || p.layout === 'scissors' ? 2 : 1
    facts.push(['Марка', p.code || p.layout !== 'diamond' ? numerator + '/' + p.mark : 'По заявке'])
  }
  if (p.gauge < 1) facts.push(['Колея', p.gauge * 1000 + ' мм'])
  if (p.layout === 'scissors') facts.push(['Междупутье', '5,3 м'])
  if (p.layout === 'trap') facts.push(['Колея', '1520 мм'])
  facts.push(['Брусья', p.foundation === 'concrete' ? 'Железобетонные' :
    p.foundation === 'wood' ? 'Деревянные' : 'Для примера'])
  const note = [p.note, 'Схема условная. Длины, кривые, раскладка и крепления показаны упрощённо.'].filter(Boolean).join(' ')
  const plan = makePlan(p)
  const diamond = p.layout === 'diamond'
  const slip = p.layout === 'slip'
  const trap = p.layout === 'trap'
  const stub = p.layout === 'stub'
  const scissors = p.layout === 'scissors'
  const moving = p.code === '2726.00.000' || p.layout === 'crossover'
  const symmetric = p.layout === 'symmetric'
  const focus = plan.toe
  const span = p.gauge < 1 ? 1.15 : 2
  const action = diamond ? undefined : {
    start: trap ? 'Прижать остряк' : symmetric ? 'Вправо' : 'На боковой путь',
    end: trap ? 'Отвести остряк' : symmetric ? 'Влево' : 'На основной путь',
    apply: changeRoute,
  }
  const views: TrackDesign['views'] = [
    { action, title: 'Общий вид', description: diamond ? 'Два пути пересекаются без перехода с одного пути на другой.'
      : 'Оранжевая линия показывает выбранный маршрут.', camera: [-1, .69, .65],
      build: () => buildModel(p, plan, { start: 0, end: p.length }) },
  ]
  if (action) views.push({
    action, title: trap ? 'Остряк' : stub ? 'Рельсы' : 'Остряки',
    description: trap ? 'Один остряк у рамного рельса. Крестовины здесь нет.'
      : stub ? 'Двойные рельсы сдвигаются вместе и меняют направление пути.'
      : slip ? 'Две пары остряков на одном конце перекрёстного перевода.'
      : 'Тяга перемещает остряки между рамными рельсами.', camera: [-.32, 1, .53],
    build: () => buildModel(p, plan, { start: focus - span * .57, end: focus + span * 1.43 }, focus),
  })
  const frog = scissors ? p.length / 2 : plan.frog
  if (!trap) views.push({
    action: moving ? action : undefined,
    title: scissors ? 'Пересечение' : 'Крестовина', description: scissors ? 'Пересечение двух диагоналей съезда.'
      : moving ? 'Подвижный сердечник меняет положение вместе с остряками.'
      : 'Носик сердечника и отогнутые усовики.', camera: [-.36, 1, .52],
    build: () => buildModel(p, plan, { start: frog - span, end: frog + span }),
  })
  if (diamond) views.push({
    title: 'Середина', description: 'Две тупые крестовины в центре пересечения.', camera: [-.56, 1, .9],
    build: () => buildModel(p, plan, { start: p.length / 2 - 2, end: p.length / 2 + 2 }),
  })
  return { facts, note, views }
}
