import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiFileText, FiPaperclip } from 'react-icons/fi'
import { HomeCategoriesSidebar } from '@/widgets/home-categories-sidebar/HomeCategoriesSidebar'
import { POSITIONS_CAPTION, positionsValue } from '@/shared/lib/positions-count'
import './hero-facts.css'

const facts = [
  { value: positionsValue(), label: POSITIONS_CAPTION },
  { value: '16+', label: 'лет на рынке' },
  { value: '3', unit: 'года', label: 'гарантии по договору' },
  { prefix: 'до', value: '48', unit: 'ч', label: 'отгрузка со склада после подтверждения' },
]

export function Hero({ onOpenFeedback, onAttach }: { onOpenFeedback: () => void; onAttach: () => void }) {
  const sectionRef = useRef<HTMLElement>(null)
  useEffect(() => {
    // The hero fills the first screen below the header. Measure only at the
    // top of the page, where the header still has its full height.
    const measure = () => {
      const section = sectionRef.current
      if (!section || window.scrollY > 0) return
      const top = Math.round(section.getBoundingClientRect().top)
      section.style.setProperty('--hero-top', `${top}px`)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  return (
    <section
      ref={sectionRef}
      className="hero-section relative flex overflow-hidden bg-foreground text-white"
    >
      {/* Фон — <img>, а не CSS-фон: браузер находит его в HTML сразу и грузит первым (fetchPriority).
          На телефоне видна только середина кадра, поэтому ему отдаётся вертикальная вырезка 720×1152 (~60 КБ)
          вместо целого 2048×1152 JPEG (314 КБ); на широких экранах — WebP 1280 или 1920 px. */}
      <picture className="hero-photo absolute inset-0" aria-hidden="true">
        <source media="(max-width: 767px)" srcSet="/hero-fon-m.webp" type="image/webp" />
        <source srcSet="/hero-fon-1280.webp 1280w, /hero-fon-1920.webp 1920w" sizes="100vw" type="image/webp" />
        <img
          src="/hero-fon.jpg"
          alt="Железнодорожный путь: рельсы на железобетонных шпалах"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      </picture>
      <div
        className="absolute inset-0 bg-linear-to-r from-[#1C1F22]/95 via-[#1C1F22]/80 to-[#1C1F22]/50 xl:to-[#1C1F22]/25"
        aria-hidden="true"
      />
      <div className="hero-content container relative mx-auto grid content-center gap-4 px-4 pt-4 sm:gap-6 sm:px-6 sm:pt-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:items-center lg:gap-10 lg:pt-8 xl:gap-12 xl:px-8">
        <HomeCategoriesSidebar />
        <div className="hero-copy @container min-w-0 lg:self-center">
          <p className="hero-enter mb-5 hidden text-sm font-bold tracking-[.035em] text-white/85 sm:block">
            ПроРельс — торговая площадка ООО «ИНВИА»
          </p>
          <h1 className="hero-title hero-enter hero-delay-1">
            <span className="block">Производство, комплексные поставки.</span>{' '}
            <span className="block">Рельсы, шпалы, накладки и скрепления.</span>
          </h1>
          <p className="hidden sm:block hero-enter hero-delay-2 mt-3 max-w-2xl text-base leading-normal text-balance text-white/95 sm:mt-6 sm:leading-relaxed md:text-lg">
            Материалы верхнего строения железнодорожного пути.
          </p>
          <div className="hero-enter hero-delay-2 mt-4 flex flex-col gap-2 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={onOpenFeedback}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent px-2 py-3 text-sm font-bold text-accent-foreground transition-colors hover:bg-[#E85E14] min-[380px]:text-base sm:min-h-14 sm:gap-3 sm:px-6"
            >
              <FiFileText size={20} aria-hidden="true" />
              Получить расчёт стоимости
            </button>
            <Link
              to="/catalog"
              className="inline-flex min-h-12 items-center justify-center gap-3 rounded-lg border border-white/65 bg-black/25 px-6 py-3 font-bold text-white transition-colors hover:bg-white hover:text-foreground sm:min-h-14"
            >
              Открыть каталог
              <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          <button type="button" onClick={onAttach} aria-haspopup="dialog"
            className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white underline underline-offset-4">
            <FiPaperclip aria-hidden="true" /> Прикрепить смету или ТЗ
          </button>
          {/* Четыре цифры: на телефоне — два на два, с 640 px — в один ряд. */}
          <dl className="hero-facts hero-enter hero-delay-3 mt-4 grid max-w-3xl grid-cols-2 gap-x-4 gap-y-4 border-t border-white/25 pt-4 sm:mt-10 sm:grid-cols-4 sm:pt-7 md:gap-x-8">
            {facts.map(({ value, label, prefix, unit }) => (
              <div key={label} className="flex flex-col max-sm:nth-last-[-n+2]:order-first">
                <dt className="mt-1 sm:mt-2">
                  {label}
                </dt>
                <dd className="-order-1 whitespace-nowrap text-accent">
                  {prefix && <span>{prefix} </span>}
                  {value.endsWith('+') ? <>{value.slice(0, -1)}<sup>+</sup></> : value}
                  {unit && <span> {unit}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
