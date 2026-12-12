import { useState } from 'react'
import { FiBookmark, FiCheck, FiLink } from 'react-icons/fi'
import type { Drawing } from './types'
import { toggleSaved } from './saved'

export function Bookmark({ drawing, saved, full }: { drawing: Drawing; saved: boolean; full?: boolean }) {
  const label = saved ? 'Убрать из избранного' : 'В избранное'
  return <button type="button" className={full ? 'doc-action' : 'keep-drawing'} onClick={() => toggleSaved(drawing.slug)}
    title={label} aria-pressed={saved} aria-label={label + ' · ' + drawing.kind + ' ' + drawing.code}>
    <FiBookmark aria-hidden fill={saved ? 'currentColor' : 'none'} />{full && (saved ? 'В избранном' : label)}
  </button>
}
export function ShareLink() {
  const [copied, mark] = useState('')
  async function copy() {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      mark(url)
      window.setTimeout(() => mark(''), 2200)
    } catch { window.prompt('Скопируйте ссылку', url) }
  }
  return <button type="button" className="doc-action" onClick={copy} aria-live="polite">
    {copied ? <><FiCheck aria-hidden />Скопировано</> : <><FiLink aria-hidden />Ссылка</>}
  </button>
}
