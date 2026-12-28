import { useState, type ReactNode } from 'react'
import { FiFileText } from 'react-icons/fi'
import { Link } from 'react-router'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { Dialog } from '@/shared/ui/Dialog'
import { StatCard } from '@/shared/ui/StatCard'
import { Layout } from '@/widgets/Layout'
import { Requisites } from '@/widgets/requisites/Requisites'
import { WarehouseGallery } from '@/widgets/warehouse-gallery/WarehouseGallery'
import { LeadForm, LeadFormFields, QUOTE_DESCRIPTION, QUOTE_TITLE } from '@/widgets/lead-form/LeadForm'

const inlineLink = 'text-primary underline underline-offset-4 hover:no-underline'
const shortcut = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-2 py-2 text-sm font-semibold hover:border-primary sm:px-4 sm:text-base'

const STATS = [
  { value: '16+', label: 'Лет на рынке' },
  { value: '5000+', label: 'Довольных партнёров' },
  { value: '100%', label: 'Наличие по ключевым позициям' },
  { value: '3 года', label: 'Гарантия на все материалы' },
]

export function AboutPage() {
  const breadcrumbs = [
    { label: 'Главная', href: '/' },
    { label: 'О компании', href: undefined },
  ]

  return (
    <Layout>
      <div className="about-copy container mx-auto px-4 py-6 sm:px-6 sm:py-10 xl:px-8">
        <Breadcrumbs items={breadcrumbs} />

        <div className="mb-10 grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
          <div>
            <h1 className="page-title mb-5">О компании ПроРельс</h1>
            <p className="leading-relaxed text-muted-foreground xl:text-lg">
              ПроРельс - торговая площадка ООО «ИНВИА». Мы поставляем <Link className={inlineLink} to="/catalog">материалы</Link> для строительства, ремонта и содержания железнодорожных и крановых путей. Работаем и с короткими заявками на одну деталь, и с ведомостями на весь объект. Отгружаем со складов в Зеленодольске и Екатеринбурге.
            </p>
            <div className="mt-5 grid gap-2 min-[380px]:flex min-[380px]:flex-wrap sm:gap-3">
              <Link to="/proizvodstvo" className={shortcut}>Наше производство →</Link>
              <Link to="/postavki" className={shortcut}>Наши поставки →</Link>
            </div>
          </div>
          <div className="aspect-[1280/595] overflow-hidden rounded-xl bg-muted">
            <picture className="contents">
              <source
                type="image/webp"
                srcSet="/about-building-640.webp 640w, /about-building-1280.webp 1280w"
                sizes="(min-width: 1536px) 716px, (min-width: 1024px) 47vw, 100vw"
              />
              <img
                src="/about-building.png"
                alt="Вход в здание на Московской улице в Зеленодольске"
                className="h-full w-full object-cover"
              />
            </picture>
          </div>
        </div>

        <div className="mb-12 grid gap-8 lg:grid-cols-2 lg:gap-10">
          <TextSection title="Что поставляем">
            В нашем каталоге есть железнодорожные и крановые рельсы, шпалы, переводной брус, стрелочные переводы и детали скреплений. Новые и <Link className={inlineLink} to="/catalog/starogodnye-materialy-vsp">старогодные материалы</Link> показываем раздельно. Если в ведомости указаны только профиль и общий метраж, при расчёте согласуем длину отдельных рельсов, их количество и состояние.
          </TextSection>
          <TextSection title="Как комплектуем заказ">
            Для расчёта можно прислать ведомость, чертёж или перечень позиций. Сначала сверим маркировку, исполнение и единицы измерения. Например, <Link className={inlineLink} to="/services">для подкранового пути</Link> отдельно укажем рельсы, прижимы, стыковые детали и упоры. Так при сравнении предложений видно, что входит в комплект, а что оплачивается отдельно.
          </TextSection>
          <TextSection title="Наше производство">
            Изготавливаем детали <Link className={inlineLink} to="/proizvodstvo">по чертежам заказчика</Link> и обрабатываем рельсы по заданным размерам. В заявке на изготовление укажите номер и редакцию чертежа, количество деталей и требования к документации. Если предлагается замена, согласуем её до комплектации.
          </TextSection>
          <TextSection title="Пример поставки">
            Заказчику из Калуги требовались эластичные прижимные крепления для крановых рельсов. Мы предложили вариант Sinchold взамен Gantrex. После согласования с проектировщиком скомплектовали и упаковали заказ. Другие примеры собрали в разделе «<Link className={inlineLink} to="/postavki">Наши поставки</Link>».
          </TextSection>
          <TextSection title="Как организуем доставку">
            Наша группа компаний работает с 2010 года. В 2020 году грузовые перевозки и логистика стали отдельным направлением. Поставляем материалы по России и в страны СНГ автомобильным и железнодорожным транспортом. <Link className={inlineLink} to="/delivery">Для расчёта маршрута</Link> нужны адрес объекта или станция назначения, длина груза и условия приёмки. Срок подготовки партии и время в пути укажем раздельно.
          </TextSection>
          <SpecificationRequest />
        </div>

        <div className="mb-12 grid grid-cols-2 gap-4 md:grid-cols-4">
          {STATS.map((stat) => (
            <StatCard key={stat.label} value={stat.value} label={stat.label} />
          ))}
        </div>

        <WarehouseGallery />
        <Requisites titleClassName="text-2xl font-bold text-foreground" />
      </div>
      <LeadForm source="О компании" />
    </Layout>
  )
}

function TextSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-5">
      <h2 className="mb-3 font-bold tracking-tight text-foreground">{title}</h2>
      <p className="leading-relaxed text-muted-foreground">{children}</p>
    </section>
  )
}

function SpecificationRequest() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col items-start justify-center gap-5 rounded-xl bg-[#151d25] bg-size-[3rem_auto] bg-right-bottom bg-no-repeat p-5 text-white min-[380px]:bg-[url('/price-mark.svg')] sm:bg-size-[9rem_auto] sm:py-8 sm:pr-36 sm:pl-8">
      <p className="leading-relaxed text-pretty">
        Пришлите спецификацию и укажите, где и когда планируете принять материалы. Подготовим предложение с разбивкой по позициям, единицам продажи, объёму партии и доставке.
      </p>
      <a
        href="/contacts"
        aria-haspopup="dialog"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent px-3 py-3 text-center text-sm font-semibold text-accent-foreground hover:bg-[#E85E14] sm:px-4 sm:text-base"
        onClick={(event) => {
          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          setOpen(true)
        }}
      >
        <FiFileText aria-hidden className="size-5 shrink-0" />
        Отправить спецификацию
      </a>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={QUOTE_TITLE}
        description={QUOTE_DESCRIPTION}
        className="quote-dialog max-w-[42rem]!"
      >
        <LeadFormFields source="О компании, окно заявки" quote />
      </Dialog>
    </div>
  )
}
