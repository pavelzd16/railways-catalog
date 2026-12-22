import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { FiBox } from 'react-icons/fi'
import { productApi } from '@/entities/product'
import { collectProducts, hasSelection, selectionOptions } from '@/shared/lib/catalog-selection'

const cache = new Map<string, Promise<ReturnType<typeof selectionOptions>>>()
export function Selection({
  values,
  change,
}: {
  values: Record<string, string>
  change: (k: string, v: string) => void
}) {
  const { categorySlug: category = '', subcategorySlug: subcategory } = useParams()
  const scope = category + '/' + subcategory
  const [loaded, set] = useState<{ scope: string; options: ReturnType<typeof selectionOptions> }>()
  const [attempt, retry] = useState(0)
  const [failed, fail] = useState('')
  useEffect(() => {
    if (!hasSelection(category)) return
    let active = true
    const request =
      cache.get(scope) ??
      collectProducts({ category, subcategory }, productApi.getAll).then((items) =>
        selectionOptions(category, items),
      )
    cache.set(scope, request)
    request
      .then((options) => {
        if (active) set({ scope, options })
      })
      .catch(() => {
        cache.delete(scope)
        if (active) fail(scope)
      })
    return () => {
      active = false
    }
  }, [category, subcategory, scope, attempt])
  return (
    <>
      <button
        type="button"
        aria-pressed={values['pick-model'] === 'yes'}
        className="inline-flex h-11 items-center gap-1.5 rounded-md border border-border bg-white px-3 text-sm font-semibold aria-pressed:border-accent aria-pressed:bg-orange-50 aria-pressed:text-primary md:h-9"
        onClick={() => change('pick-model', values['pick-model'] === 'yes' ? 'all' : 'yes')}
      >
        <FiBox aria-hidden className="text-primary" />С 3D-моделью
      </button>
      {loaded?.scope === scope &&
        loaded.options.map(({ key, label, options }) => (
          <select
            key={key}
            aria-label={label}
            value={values[key] ?? 'all'}
            onChange={(e) => change(key, e.target.value)}
            className="h-11 max-w-full min-w-0 rounded-md border border-border bg-white px-2 text-sm sm:max-w-52 md:h-9"
          >
            <option value="all">{label}</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {label} · {o.label}
              </option>
            ))}
          </select>
        ))}
      {failed === scope && (
        <button
          type="button"
          className="text-sm underline"
          onClick={() => {
            fail('')
            retry((n) => n + 1)
          }}
        >
          Повторить загрузку параметров
        </button>
      )}
    </>
  )
}
