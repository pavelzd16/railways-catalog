import { useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiArrowUpRight } from 'react-icons/fi'
import { examples, part } from '@/features/kalkulyator/model/sets'
import { PathViewer } from '@/features/kalkulyator/ui/PathViewer'
import { TrackView } from '@/features/kalkulyator/ui/TrackView'
import { initialPath } from '@/features/kalkulyator/model/path'
import { productPath } from '@/shared/seo/route-data'
import './path-showcase.css'

const labels = ['Рельс', 'Шпала', 'Подкладка', 'Крепёж', 'Накладка', 'Стыковой болт']
export function PathShowcase() {
  const [selected, pick] = useState(-1)
  const [variant, setVariant] = useState(0)
  const { rail, wood, items } = examples[variant]
  const index = Math.max(0, selected)
  const item = part(items[index])
  return (
    <section
      id="put-3d"
      className="scroll-mt-24 container mx-auto px-4 py-8 md:px-8"
      aria-labelledby="path-showcase"
    >
      <div className="path-showcase grid items-center gap-6 rounded-2xl bg-[#151d25] p-4 sm:p-7 lg:grid-cols-[2fr_3fr] lg:p-9">
        <div className="min-w-0 text-white">
          <div aria-hidden className="mb-4 h-10 w-10 sm:h-14 sm:w-14 bg-[url('/price-mark.svg')] bg-cover bg-bottom" />
          <h2 id="path-showcase" className="text-[clamp(21px,6.6vw,30px)] leading-tight font-bold break-words sm:text-4xl">
            Железнодорожный путь в 3D
          </h2>
          <p className="mt-3 mb-5 text-sm leading-6 text-slate-300">
            Разберите участок пути и откройте нужную деталь в каталоге.
          </p>
          <div className="mb-5 flex flex-wrap gap-2">
            {examples.map((set, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={i === variant}
                onClick={() => setVariant(i)}
                className="min-h-10 rounded-lg border border-white/25 px-3 text-sm font-semibold aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-black"
              >
                {set.rail.replace('R', 'Р')} · {set.wood ? 'дерево' : 'ж/б'}
              </button>
            ))}
          </div>
          <Link
            className="inline-flex min-h-10 items-center gap-2 font-semibold text-orange-300 hover:underline"
            to={'/calculator?rail=' + rail + '&base=' + (wood ? 'wood' : 'concrete')}
          >
            Рассчитать материалы <FiArrowRight />
          </Link>
        </div>
        <div className="min-w-0 rounded-xl bg-white">
          <PathViewer
            pick={pick}
            selected={selected}
            options={{ rail, wood, used: false, count: 8, spacing: 0.5, holes: 6, spikes: 5 }}
            fallback={<TrackView v={initialPath(rail, wood)} sleepers={184} joints={16} />}
          />
          <div className="flex flex-wrap gap-1 px-3 pt-3">
            {labels.map((name, i) => (
              <button
                key={i}
                type="button"
                className="min-h-9 rounded-md px-2 text-sm font-semibold hover:bg-muted aria-pressed:bg-orange-50 aria-pressed:text-primary"
                aria-pressed={index === i}
                onClick={() => pick(i)}
              >
                {name}
              </button>
            ))}
          </div>
          <Link
            to={productPath(item)}
            aria-live="polite"
            className="m-3 flex min-h-12 items-center justify-between gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold hover:text-primary"
          >
            <span>
              {item.title} <small className="font-normal text-muted-foreground">{items[index]}</small>
            </span>
            <FiArrowUpRight className="shrink-0 text-primary" size={18} />
          </Link>
        </div>
      </div>
    </section>
  )
}
