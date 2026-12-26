import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { FiChevronDown, FiGrid } from 'react-icons/fi'
import { getCategoryUrl, getSubcategoryUrl } from '@/shared/lib'
import { useCatalogMegaMenu } from '../model/use-catalog-mega-menu'

export function CatalogMegaMenu() {
  const { categories, loading, error } = useCatalogMegaMenu()
  const root = useRef<HTMLDetailsElement>(null)
  const { key } = useLocation()
  // Первый ряд сохраняет приоритет каталога. Остальные списки стоят рядом с близкими по длине.
  const menuCategories = [
    ...categories.slice(0, 3),
    ...categories.slice(3).sort((a, b) => (b.subcategories?.length ?? 0) - (a.subcategories?.length ?? 0)),
  ]
  useEffect(() => {
    const menu = root.current
    if (!menu) return
    menu.open = false
    const outside = (event: PointerEvent) => {
      if (menu.open && !menu.contains(event.target as Node)) menu.open = false
    }
    const escape = (event: KeyboardEvent) => {
      if (menu.open && event.key === 'Escape') {
        menu.open = false
        menu.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [key])
  return (
    <details ref={root} className="group/menu">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-lg bg-accent px-4 font-bold text-accent-foreground hover:bg-[#E85E14] [&::-webkit-details-marker]:hidden">
        <FiGrid />
        Каталог
        <FiChevronDown className="transition-transform group-open/menu:rotate-180" />
      </summary>
      <div
        id="catalog-panel"
        aria-label="Категории каталога"
        className="panel-enter absolute inset-x-6 top-full max-h-[70dvh] overflow-y-auto rounded-lg border border-border bg-white p-6 text-foreground shadow-lg xl:inset-x-8"
      >
        {loading ? (
          <p role="status">Загрузка категорий…</p>
        ) : error ? (
          <p role="alert">
            Не удалось загрузить каталог.{' '}
            <Link to="/catalog" className="text-primary underline">
              Открыть каталог
            </Link>
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {menuCategories.map((category) => (
              <div key={category.slug} className="min-w-0 rounded-lg border border-border bg-muted/50 p-3 xl:p-4">
                <Link
                  to={getCategoryUrl(category.slug)}
                  className="flex items-start gap-2 rounded-md px-2 py-1 font-bold leading-snug hover:bg-white hover:text-primary"
                >
                  <FiGrid aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                  {category.name}
                </Link>
                {!!category.subcategories?.length && (
                  <ul className="mt-1 text-sm leading-5 text-muted-foreground">
                    {category.subcategories.map((item) => (
                      <li key={item.slug}>
                        <Link
                          to={getSubcategoryUrl(category.slug, item.slug)}
                          className="block rounded-md px-2 py-0.5 hover:bg-white hover:text-primary"
                        >
                          {item.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </details>
  )
}
