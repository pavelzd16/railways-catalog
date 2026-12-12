import { useRef } from 'react'
import { FiChevronDown } from 'react-icons/fi'
import { NavLink } from 'react-router'
import { references } from '../model/references'

export function ReferenceMenu() {
  const box = useRef<HTMLDetailsElement>(null)
  function close() {
    if (box.current) box.current.open = false
  }
  return (
    <details ref={box} className="relative px-2.5" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) close()
    }} onKeyDown={e => {
      if (e.key === 'Escape') {
        close()
        box.current?.querySelector('summary')?.focus()
      }
    }}>
      <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold leading-none text-primary hover:underline">
        Справочник <FiChevronDown aria-hidden />
      </summary>
      <div className="absolute top-full left-0 z-50 mt-2 grid w-60 rounded-xl border border-border bg-white p-2 text-sm text-foreground shadow-lg">
        {references.map(([label, to]) => <NavLink key={to} to={to} onClick={close}
          className="rounded-lg px-3 py-3 font-semibold hover:bg-muted aria-[current=page]:text-primary">{label}</NavLink>)}
      </div>
    </details>
  )
}
