import { useState } from 'react'
import { FiLayers, FiSettings, FiRepeat } from 'react-icons/fi'
import { Breadcrumbs } from '../../shared/ui/Breadcrumbs'
import { Container } from '../../shared/ui/Container'
import { Layout } from '../../widgets/Layout'
import { RelsyTab } from '../../features/kalkulyator/ui/RelsyTab'
import { IzdeliyaTab } from '../../features/kalkulyator/ui/IzdeliyaTab'
import { PutTab } from '../../features/kalkulyator/ui/PutTab'
import './calculator.css'

const tabs = [
  { title: 'Конструктор пути', Icon: FiLayers, Panel: PutTab },
  { title: 'Рельсы', Icon: FiRepeat, Panel: RelsyTab },
  { title: 'Крепёж и детали', Icon: FiSettings, Panel: IzdeliyaTab },
]

export function CalculatorPage() {
  const [current, select] = useState(0)
  return (
    <Layout>
      <Container className="calculator py-6 md:py-8" data-kalkulyator="traer.ru · ИНВИА · 2026">
        <Breadcrumbs items={[{ label: 'Главная', href: '/' }, { label: 'Калькулятор' }]} />
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Калькулятор материалов ВСП</h1>
        <div className="calc-tabs" role="tablist" aria-label="Вид расчёта">
          {tabs.map(({ title, Icon }, i) => <button key={title} type="button" role="tab" id={`calc-tab-${i}`}
            aria-controls={`calc-panel-${i}`} aria-selected={current === i} tabIndex={current === i ? 0 : -1}
            onClick={() => select(i)}
            onKeyDown={event => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
              const next = (i + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
              select(next)
              document.getElementById('calc-tab-' + next)?.focus()
            }}><Icon aria-hidden />{title}</button>)}
        </div>
        {tabs.map(({ title, Panel }, i) => (
          <div key={title} role="tabpanel" hidden={current !== i} aria-labelledby={`calc-tab-${i}`} id={`calc-panel-${i}`}>
            <Panel />
          </div>
        ))}
        <p className="mt-6 text-sm text-muted-foreground">
          Справочные массы подготовлены ИНВИА по ГОСТам. Расчёт носит справочный характер, окончательную спецификацию определяет проект.
        </p>
      </Container>
    </Layout>
  )
}
