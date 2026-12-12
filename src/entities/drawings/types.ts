export type Dimension = [label: string, value: string]

export interface Sheet {
  id: string
  label: string
  point: string
  note: string
  rows: Dimension[]
  more?: Dimension[]
}

export interface Drawing {
  slug: string
  group: 'Профили' | 'Отверстия' | 'Накладки' | 'Болты' | 'Гайки'
  code: string
  kind: string
  subtitle: string
  heading: string
  family?: 'Магистральные' | 'Крановые' | 'Рудничные' | 'Узкоколейные'
  series?: 'A' | 'CR' | 'QU'
  aliases?: string[]
  mass?: number
  norm: string
  standard: string
  calculator?: string
  sheets: Sheet[]
}
