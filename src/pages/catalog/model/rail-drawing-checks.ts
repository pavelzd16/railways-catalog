import { fitDocuments, searchKey } from './crane-fastener-markings.ts'

// Ключи документов — названия техлистов, а не порядковые номера в выгрузке.
// Сверены высота, ширина головки b и ширина подошвы. Для КР70 есть также
// два прямых указания в приложении Ц к РД 24.090.120-07.
const beket = (...models: string[]) => models.map(model => 'Beket · ' + model)
const sinchold = (...models: string[]) => models.map(model => 'Sinchold ' + model + ' · паспорт исполнения')
const checked = new Map<string, string[]>([
  ['kp70', [
    ...beket('415','106','107','205','K-16','K-24'),
    'РД 24.090.120-07 · рис. Ц.4 и табл. Ц.2', 'РД 24.090.120-07 · табл. Ц.1',
  ]],
  ['kp80', beket('415','105','107','205','K-16','K-24')],
  ['kp100', beket('415','416','418 M20','418 M24','107','205','206','K-16','K-24')],
  ['kp120', [...beket('415','416','418 M20','418 M24','206','K-16','K-24'), ...sinchold('3222/17/44','7116/20/43')]],
  ['kp140', [...beket('206'), 'Gantrail 9220/30']],
  ['p43', [
    ...beket('414','521','105','107','205','K-12'),
    'Gantrex B10 · GSBE / FR · 2017-10 R1.0', 'Gantrex BG10 · GSBE / FR · 2017-10 R2.1',
    'Sinchold 7116/09/39 · прежняя редакция техлиста',
    ...sinchold('3120/17/38','7116/20/38','7120/21/42','9120/15/38','9216/08/40'),
  ]],
])

export const hasDomesticReference = (code: string) => checked.has(searchKey(code))

// Расхождение относится к паре «обозначение + документ». У другой модели
// того же изготовителя под той же маркой могут быть правильные габариты.
const differences = new Map<string, Map<string, string>>()
function record(key: string, titles: string[], message: string) {
  const sources = differences.get(key) ?? new Map<string, string>()
  for (const title of titles) sources.set(title, message)
  differences.set(key, sources)
}
const b30 = ['Gantrex B30 · GSBE / FR · 2017-12 R2.0', 'Gantrex B30 · GSDE / DE · 2019-05 R2.0']
record('kp70', beket('105'), 'Ширина головки в техлисте 72 мм. У КР70 по ГОСТ размер b равен 70 мм.')
record('kp100', b30, 'Высота в техлисте 151,8 мм, у КР100 по ГОСТ — 150 мм.')
record('kp120', b30, 'Высота в техлисте 172 мм, у КР120 по ГОСТ — 170 мм.')
record('kp140', [...b30, 'Gantrex W30 · GSBE / FR · 2017-10 R3.1'], 'Высота в техлисте 172,5 мм, у КР140 по ГОСТ — 170 мм.')
record('kp140', sinchold('9220/20/50'), 'Уточните уровень замера головки. В техлисте указано 150 мм, у КР140 по ГОСТ b = 140 мм, b₁ = 150 мм.')
record('s33', beket('101','417','4018','4021','4023','4025'), 'Высота в техлисте 145 мм, у S33 (33E1) на чертеже — 134 мм.')
record('s33', beket('K-12'), 'Ширина головки в техлисте 68 мм, у S33 (33E1) на чертеже — 58 мм.')
record('s30', ['Gantrail 1112/10','Gantrail 9112/08'], 'Ширина подошвы в техлисте 180 мм, на чертеже — 108 мм.')
record('s49', ['Gantrail 9120/20'], 'Высота в техлисте 125 мм, на чертеже — 149 мм.')
record('54e1uic54', ['Gantrex B17 · GSBE / FR · 2018-07 R2.1','Gantrex B17 · GSDE / DE · 2019-05 R2.0'],
  'Ширина головки в техлисте 140 мм, на чертеже — 70 мм.')
record('asce60', beket('414'), 'Ширина подошвы в техлисте 100 мм, на чертеже — 107,95 мм.')
record('asce60', ['Gantrail 9112/08'], 'Ширина подошвы в техлисте 98 мм, на чертеже — 107,95 мм.')
record('cr100', beket('206'), 'Высота в техлисте 131,8 мм, на чертеже — 150 мм.')
const gantrail25 = ['Gantrail 2520/24 · 25657','Gantrail 2520/24 · 62497','Gantrail 2524/20','Gantrail 2530/14']
record('cr100', gantrail25, 'Высота в техлисте 135 мм, на чертеже — 150 мм.')
record('qu120', gantrail25, 'Высота в техлисте 150 мм, на чертеже — 170 мм.')
record('qu100', ['Gantrail 9120/20'], 'Ширина головки в техлисте 102 мм, на чертеже — 100 мм.')
record('qu80', ['Gantrail 4120/15'], 'Ширина головки в техлисте 82 мм, на чертеже — 80 мм.')

// У этих обозначений нет однозначной привязки к российскому исполнению.
const ambiguous = new Map([
  ['p24', 'Высота в таблицах 107 мм, у Р24 по ГОСТ 6368-82 — 108 мм.'],
  ['p38', 'Высота в таблицах 134 мм, у Р38 по ГОСТ 30165-94 — 135 мм.'],
  ['p50', 'Уточните исполнение. Ширина головки у Р50 по ГОСТ Р 51685-2022 равна 71,59 мм.'],
  ['p65', 'Уточните исполнение. Ширина головки у Р65 по ГОСТ Р 51685-2022 равна 74,59 мм.'],
  ['p75', 'В таблицах ширина головки 75 мм, у Р75 по ГОСТ Р 51685-2022 — 74,59 мм. Уточните исполнение.'],
])

export function drawingCaution(label: string, doc: number) {
  const key = searchKey(label)
  const title = fitDocuments[doc]?.title
  const difference = differences.get(key)?.get(title) ?? ambiguous.get(key)
  if (difference) return difference
  const verified = checked.get(key)
  if (verified && !verified.includes(title)) return 'Соответствие чертежу по ГОСТ не подтверждено.'
}
