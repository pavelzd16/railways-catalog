type Layout = 'single' | 'symmetric' | 'curved' | 'diamond' | 'slip' | 'scissors' | 'crossover' | 'trap' | 'stub'
type Foundation = 'wood' | 'concrete' | 'example'
type Profile = 24 | 33 | 50 | 65

// Размеры для иллюстрации в метрах. У вариантов без подтверждённых размеров
// длина и раскладка условны и в качестве характеристик товара не выводятся.
// МСЗ, каталог 2015, с. 18–64, 100–122, 170–232. НСЗ, проекты 1623, 1581, 2968.
// https://oaomsz.ru/wp-content/uploads/2023/04/kat_prod.pdf
// https://nsznsk.ru/product/2968-00-000/ • https://r65.ru/storage/files/str_perevody.pdf
function project(profile: Profile, mark: number, code: string, length: number, blade: number,
                 foundation: Foundation, gauge = 1.52, layout: Layout = 'single', note = '') {
  return { profile, mark, code, length, blade, foundation, gauge, layout, note }
}
export type Project = ReturnType<typeof project>

function industrial(code: string, length: number, blade: number, mark = 9, profile: Profile = 65) {
  return project(profile, mark, 'ЛПТП.665121.' + code, length, blade, 'wood', 1.524)
}

const narrow = project(33, 5, '9335.000.00', 10.063, 2.75, 'wood', .9)
const projects: Record<string, Project> = {
  'TM-0903': project(50, 9, '', 29, 0, 'example', 1.52, 'diamond', 'Угол пересечения условный. Марку и проект выбирают по заявке.'),
  'TM-0257': project(65, 11, '1683.00.000', 34.364, 0, 'wood', 1.52, 'diamond'),
  'TM-0289': project(65, 9, '1580.00.000', 47.653, 6.515, 'wood', 1.52, 'slip'),
  'TM-0266': project(65, 9, '2999.00.000', 78.146, 8.3, 'concrete', 1.52, 'scissors'),
  'TM-0728': project(65, 0, '2663.00.000', 7.005, 5.35, 'wood', 1.52, 'trap', 'Показан вариант длиной 7005 мм. Есть исполнение 8000 мм. Брусья заказывают отдельно.'),
  'TM-0250': project(65, 0, '2884.00.000', 8, 5.35, 'concrete', 1.52, 'trap', 'Брусья показаны для наглядности и заказываются отдельно.'),
  'TM-0249': project(24, 4, '6244.000.00', 7.027, 2.5, 'wood', .6),
  'TM-0251': project(24, 4, '9244.000.00', 8.236, 2.5, 'wood', .9),
  'TM-0248': project(24, 5, '6245.000.00', 8.251, 2.5, 'wood', .6),
  'TM-0260': project(33, 4, '7334.000.00', 8.484, 2.75, 'wood', .75),
  'TM-0892': { ...narrow, code: '9335', note: 'Показано правое исполнение. Возможны левое и симметричное.' },
  'TM-0246': narrow,
  'TM-0258': project(50, 11, '2497/2642', 33.36, 8.3, 'wood'),
  'TM-0244': project(50, 5, '2673.000.00', 9.297, 3.245, 'wood', .75),
  'TM-0253': project(50, 6, '1581', 17.542, 5.35, 'wood', 1.52, 'symmetric'),
  'TM-0255': project(50, 9, '1623.00.000', 47.653, 6.515, 'wood', 1.52, 'slip', 'Показан двойной перекрёстный перевод по проекту 1623 МСЗ. Длину уточняйте по чертежу изготовителя.'),
  'TM-0256': project(50, 9, '2498', 31.057, 6.515, 'wood'),
  'TM-0899': project(50, 9, '2891', 31.057, 6.515, 'example', 1.52, 'single', 'Показана путевая часть для метро без контактного рельса.'),
  'TM-0284': industrial('105', 26.039, 6.515, 9, 50),
  'TM-0254': project(65, 11, '1740', 33.367, 8.3, 'concrete'),
  'TM-0252': project(65, 11, '2433', 33.363, 8.3, 'wood'),
  'TM-0265': project(65, 11, '2726.00.000', 39.063, 13.32, 'concrete'),
  'TM-0262': project(65, 11, '2750.00.000', 34.858, 10.75, 'concrete'),
  'TM-0264': project(65, 11, '2759.00.000', 33.35, 8.3, 'wood', 1.52, 'curved'),
  'TM-0261': project(65, 11, '2764', 33.363, 8.3, 'wood'),
  'TM-0263': project(65, 11, '2768', 33.363, 8.3, 'concrete'),
  'TM-0259': project(65, 11, '2882.00.000', 34.858, 10.75, 'concrete'),
  'TM-0268': project(65, 11, '2968.00.000', 74.673, 13.32, 'concrete', 1.52, 'crossover', 'Показан одиночный съезд по проекту 2968. Для примера выбрано исполнение 06 с междупутьем 4232 мм.'),
  'TM-0898': project(65, 6, '', 18, 5.35, 'example', 1.52, 'single', 'Показан обыкновенный перевод. Возможен симметричный.'),
  'TM-0282': industrial('103', 22.425, 5.1, 7),
  'TM-0276': industrial('103М', 22.425, 5.1, 7),
  'TM-0247': industrial('002', 29.643, 7.2),
  'TM-0273': project(65, 9, '2215', 31.035, 8.3, 'concrete'),
  'TM-0270': project(65, 9, '2244.00.000', 30.02, 10.75, 'wood'),
  'TM-0271': project(65, 9, '2434', 31.035, 8.3, 'wood'),
  'TM-0269': project(65, 9, '2721', 31.035, 10.75, 'wood'),
  'TM-0897': project(65, 9, '2766', 31.035, 8.3, 'wood', 1.52, 'single', 'Показан вариант на дереве. В карточке также указано железобетонное основание.'),
  'TM-0267': project(65, 9, '2766', 31.035, 8.3, 'wood'),
  'TM-0272': project(65, 9, '2769.00.000', 31.035, 8.3, 'concrete'),
  'TM-0281': project(65, 9, 'БК 53108.00.000', 33.943, 7.2, 'wood', 1.524),
  'TM-0288': project(65, 9, 'ВСП07.00.000', 29.643, 7.2, 'example', 1.524),
  'TM-0280': industrial('100', 31.267, 6.515),
  'TM-0243': industrial('100А', 31.271, 6.515),
  'TM-0283': industrial('101', 29.643, 7.2),
  'TM-0279': industrial('101М', 29.643, 7.2),
  'TM-0277': industrial('102', 26.039, 6.515),
  'TM-0278': industrial('102М', 26.039, 6.515),
  'TM-0275': industrial('107', 26.039, 5.1),
  'TM-0274': project(65, 9, 'ЛПТП.665129.004', 24.225, 6, 'wood', 1.524, 'stub', 'Для проекта ЛПТП.665129.004 показан безостряковый узел с двойными передвижными рельсами.'),
}

export function projectFor(sku: string) {
  if (!Object.hasOwn(projects, sku)) throw new Error('Проект перевода не найден')
  return projects[sku]
}
