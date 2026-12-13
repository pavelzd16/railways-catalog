import { useRef } from 'react'
import { FiStar, FiX } from 'react-icons/fi'
import type { CommentKind } from './comments'
import './comment-rating.css'

const scores = [1, 2, 3, 4, 5]
const labels = { news: 'Оценка новости', product: 'Оценка товара' }

export function CommentRating({ kind, rating }: { kind: CommentKind; rating: number | null }) {
  if (!rating) return null
  return (
    <span className="prn-score" role="img" aria-label={labels[kind] + ' — ' + rating + ' из 5'}>
      {scores.map(score => <FiStar aria-hidden key={score} data-filled={score <= rating} />)}
    </span>
  )
}

export function RatingInput({ kind, value, onChange, disabled }: {
  kind: CommentKind
  value?: number
  onChange: (value?: number) => void
  disabled: boolean
}) {
  const first = useRef<HTMLInputElement>(null)
  return (
    <fieldset className="prn-rating" disabled={disabled}>
      <legend>{labels[kind]} <span>необязательно</span></legend>
      <div className="prn-rating-row">
        <div className="prn-stars">
          {scores.map(score => (
            <label key={score}>
              <input type="radio" name="rating" value={score} aria-label={score + ' из 5'}
                ref={score === 1 ? first : undefined} checked={value === score} onChange={() => onChange(score)} />
              <FiStar aria-hidden data-filled={score <= (value ?? 0)} />
            </label>
          ))}
        </div>
        {value && <button type="button" aria-label="Сбросить оценку" onClick={() => {
          onChange()
          first.current?.focus()
        }}><FiX aria-hidden /><span>Сбросить</span></button>}
      </div>
    </fieldset>
  )
}
