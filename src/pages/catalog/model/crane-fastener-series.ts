export const fastenerTypes = {
  welded: { label: 'Прижим с приварным основанием', slug: 'privarnye-prizhimy' },
  bolted: { label: 'Болтовой прижим', slug: 'boltovye-prizhimy' },
  pad: { label: 'Подрельсовая прокладка', slug: 'podrelsovye-prokladki' },
} as const

export type FastenerType = keyof typeof fastenerTypes
const fastenerBrands = ['Gantrex', 'Valex', 'Beket', 'Gantrail', 'Sinchold', 'Bemo Rail', 'Molyneux'] as const
export type FastenerBrand = typeof fastenerBrands[number]
