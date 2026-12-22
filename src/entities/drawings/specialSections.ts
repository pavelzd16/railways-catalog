import type { Drawing, Dimension } from './types.ts'

function section(sku: string, slug: string, code: string, heading: string, standard: string, point: string, note: string, rows: Dimension[]): Drawing {
  return {
    sku, slug, code, heading, standard, group: 'Профили', kind: 'Фасонный профиль',
    subtitle: 'Поперечное сечение', norm: '',
    sheets: [{ id: slug, label: code, point, note, rows }],
  }
}

// Карточки не определяют стандарт поставляемой партии. Показываем только справочный вариант.
export const specialSections = [
  section('TM-0928', 'sp850-blank', 'СП850', 'Заготовка под контррельсовый уголок',
    'ГОСТ Р 55497-2013', 'Рис. 4 · Табл. А.1',
    'Показано сечение уголка СП850. Длину заготовки выбирают по проекту стрелочного перевода.',
    [['Ширина', '72'], ['Высота', '93'], ['Стенка', '20'], ['Утолщение', '26']]),
  section('TM-0930', 'retarder-strip', 'Тормозная шина', 'Шина вагонного замедлителя',
    'ТУ 14-1-3188-10', 'Сечение с буртиком',
    'Показан горячекатаный профиль с буртиком по ТУ 14-1-3188-10. Исполнение, длину и сверление уточняют по типу замедлителя.',
    [['Ширина', '129'], ['Высота', '65'], ['Край полки', '25']]),
]
