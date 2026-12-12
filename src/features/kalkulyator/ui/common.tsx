import type { ReactNode } from 'react'
import type { Istochnik } from '../model/dannye.ts'

export function Select({ value, options, onChange }: {
  value: string
  options: { value: string; label: string }[]
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void
}) {
  return <select value={value} onChange={onChange} className="h-11 w-full min-w-0 rounded-lg border bg-white px-2 text-sm">
    {options.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
  </select>
}

export function Pole({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm font-semibold text-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

export function Ssylka({ istochnik }: { istochnik: Istochnik }) {
  const slug = istochnik.doc.replace('ГОСТ Р ', 'gost-r-').replace('ГОСТ ', 'gost-')
  return (
    <span className="text-xs text-muted-foreground">
      {istochnik.doc === 'ГОСТ 7173-54' ? istochnik.doc : (
        <a className="underline underline-offset-2 hover:text-primary" href={`/normativ/${slug}`} target="_blank" rel="noopener noreferrer">{istochnik.doc}</a>
      )}, {istochnik.mesto}
    </span>
  )
}

export function Itog({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold tracking-tight text-foreground [overflow-wrap:anywhere]">{value}</div>
    </div>
  )
}
