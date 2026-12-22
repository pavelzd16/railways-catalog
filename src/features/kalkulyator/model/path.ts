import type { VvodPuti, Stroka } from './raschet.ts'

export function initialPath(rail: 'R50' | 'R65', wood: boolean): VvodPuti {
  const small = rail === 'R50'
  return {
    relsId: rail,
    shpaly: wood ? 'der' : 'zhb',
    dlinaM: 100,
    dlinaRelsa: 12.5,
    epura: 1840,
    nakladkaId: small ? 'nakl-r50-1' : 'nakl-r65-1',
    boltId: small ? 'bs-m24-150' : 'bs-m27-160',
    podkladkaZhbId: small ? 'p-kb50' : 'p-2kb65',
    podkladkaDerId: small ? 'p-d50' : 'p-d65',
    kostylId: 'k-16-165',
    kostyleyNaPodkladku: 5,
    ends: 1,
    condition: 'new',
  }
}

export function previewGeometry(v: VvodPuti, sleepers: number) {
  const density = v.shpalSvoi === undefined ? v.epura / 1000 : sleepers / v.dlinaM
  const spacing = Math.max(0.34, Math.min(0.85, 1 / density))
  const count = Math.max(1, Math.min(sleepers, 2 * Math.floor(1.95 / spacing + 0.5)))
  return { spacing, count }
}

// Массы вне нормативного расчёта задаются отдельно, их можно уточнить по паспорту партии.
export function withUnitMass(rows: Stroka[], sleeperKg: number, nutKg: number) {
  return rows.map((row) => {
    if (row.tonny !== null) return row
    const kg = row.id === 'g-m22-kb' ? nutKg : ['der', 'zhb'].includes(row.id) ? sleeperKg : 0
    if (!Number.isFinite(kg) || kg <= 0) return row
    return {
      ...row,
      tonny: (kg * row.sht) / 1000,
      primechanie:
        (row.primechanie ?? '').split(';')[0] + ' · принято ' + String(kg).replace('.', ',') + ' кг/шт.',
    }
  })
}
