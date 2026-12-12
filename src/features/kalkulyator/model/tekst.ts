import { izdelie, rels } from './dannye.ts'
import { fmt, fmtMass } from './format.ts'
import { itogoTonn, type Stroka, type VvodPuti } from './raschet.ts'

/**
 * Текст расчёта — он же уходит в буфер по кнопке «Скопировать» и в комментарий
 * заявки. Первая строка всегда называет источник: это заодно метка авторства
 * (см. reference/kalkulyator/METKI.md).
 */
const NACHALO = 'Расчёт с калькулятора prorelsa.ru'

export function tekstRelsov(
  relsId: string,
  dlinaRelsa: number,
  itog: { metry: number; tonny: number; relsov: number; massaPartii: number },
): string {
  const r = rels(relsId)
  return [
    `${NACHALO}: рельс ${r.name}.`,
    `— ${fmt(itog.metry, 6)} пог. м`,
    `— ${fmtMass(itog.tonny)} т`,
    `— ${fmt(itog.relsov, 0)} шт. по ${fmt(dlinaRelsa, 6)} м, масса целых рельсов — ${fmtMass(itog.massaPartii)} т`,
    `Масса 1 м — ${fmt(r.kgNaM)} кг (${r.istochnik.doc}, ${r.istochnik.mesto}).`,
  ].join('\n')
}

export function tekstIzdeliya(id: string, itog: { sht: number; kg: number }): string {
  const item = izdelie(id)
  const massa = itog.kg >= 1000 ? `${fmt(itog.kg / 1000, 6)} т` : `${fmt(itog.kg)} кг`
  return [
    `${NACHALO}: ${item.name}.`,
    `— ${fmt(itog.sht, 0)} шт.`,
    `— ${massa}`,
    `Масса одной штуки — ${fmt(item.kgNaSht)} кг (${item.istochnik.doc}, ${item.istochnik.mesto}).`,
  ].join('\n')
}

export function tekstVedomosti(v: VvodPuti, rows: Stroka[]): string {
  return [
    `${NACHALO}: ${fmt(v.dlinaM)} м пути, рельсы ${v.relsId.replace('R', 'Р')}, ` +
      `${v.shpaly === 'zhb' ? 'ж/б' : 'деревянные'} шпалы, ` +
      (v.shpalSvoi === undefined ? `эпюра ${v.epura} шт/км.` : `число шпал задано вручную.`),
    `Материалы — ${v.condition === 'used' ? 'старогодные' : 'новые'}. Скрепление — ${v.shpaly === 'zhb' ? 'КБ' : 'костыльное'}. Концов с примыканием — ${v.ends ?? 1}.`,
    ...rows.map((row) => `— ${row.name}: ${fmt(row.sht, 0)} шт.${row.tonny === null ? '' : `, ${fmtMass(row.tonny)} т`}`),
    `Итого по позициям с массой: ${fmtMass(itogoTonn(rows))} т.`,
  ].join('\n')
}
