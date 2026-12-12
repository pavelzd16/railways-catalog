/** Число из поля ввода: принимает запятую и пробелы-разделители. NaN — если не число. */
export function chislo(value: string): number {
  const cleaned = value.trim().replace(',', '.')
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:\.\d{0,6})?$/.test(cleaned)) return NaN
  const n = Number(cleaned.replace(/\s/g, ''))
  return Number.isFinite(n) ? n : NaN
}

export function validQuantity(n: number, unit: string) {
  return n > 0 && n <= 1e9 && (unit !== 'sht' || Number.isInteger(n))
}

/** Малая положительная масса не должна превращаться в «0 т». */
export function fmtMass(tonnes: number) {
  return tonnes > 0 && tonnes < 0.000001 ? '< 0,000001' : fmt(tonnes, 6)
}

export function fmt(value: number, digits = 3): string {
  return value.toLocaleString('ru-RU', { maximumFractionDigits: digits })
}
