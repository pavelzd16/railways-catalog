import { CalculatorDrawing } from '@/entities/drawings/Related'
import { useSearchParams } from 'react-router'
import { PathViewer } from './PathViewer'
import { initialPath, previewGeometry, withUnitMass } from '../model/path'
import { OTVERSTIYA } from '../model/raschet'
import { useState } from 'react'
import { FiChevronDown, FiRotateCcw, FiSliders } from 'react-icons/fi'
import { Input } from '@/shared/ui/Input'
import { DLINY_RELSA, izdelie } from '../model/dannye.ts'
import { DLYA_RELSA, maxSpikes, proveritPut, rasschitatPut, type PutRels, type VvodPuti } from '../model/raschet.ts'
import { estimate, jointLabels, money } from '../model/smeta.ts'
import { chislo, fmt, fmtMass } from '../model/format.ts'
import { Pole } from './common'
import { usePrices } from './usePrices'
import { TrackView } from './TrackView'
import { Statement } from './Statement'

const spikes = ['k-16-165', 'k-16-205', 'k-16-230', 'k-16-280']
const initial = {
  woodKg:'85', concreteKg:'270', nutKg:'0,126',
  length: '100', rail: 'R65' as PutRels, size: 12.5, wood: false, used: false,
  density: '1840', manual: false, sleepers: '', joint: 'nakl-r65-1', bolt: 'bs-m27-160',
  concretePlate: 'p-2kb65', woodPlate: 'p-d65', spike: spikes[0], spikes: '5', ends: 1 as 0 | 1 | 2,
}

function Options({ label, labels, selected, onSelect }: {
  label: string; labels: string[]; selected: number; onSelect: (i: number) => void
}) {
  return <fieldset className="min-w-0">
    <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
    <div className="track-choice">
      {labels.map((value, i) => <button key={value} type="button" aria-pressed={i === selected} onClick={() => onSelect(i)}>{value}</button>)}
    </div>
  </fieldset>
}

function Part({ label, ids, value, onChange }: { label: string; ids: string[]; value: string; onChange: (id: string) => void }) {
  return <Pole label={label}>
    <select value={value} onChange={event => onChange(event.target.value)}>
      {ids.map(id => <option key={id} value={id}>{izdelie(id).name}</option>)}
    </select>
  </Pole>
}

export function PutTab() {
  const [params]=useSearchParams()
  const [form,set]=useState(()=>{
    const defaults=initialPath(params.get('rail')==='R50'?'R50':'R65',params.get('base')==='wood')
    return {...initial,rail:defaults.relsId,wood:defaults.shpaly==='der',
      joint:params.get('joint')==='2' && defaults.relsId==='R65'?'nakl-r65-2':defaults.nakladkaId,
      bolt:defaults.boltId,woodPlate:defaults.podkladkaDerId,concretePlate:defaults.podkladkaZhbId}
  })
  const update = (patch: Partial<typeof form>) => set(prev => ({ ...prev, ...patch }))
  const options = DLYA_RELSA[form.rail]
  const profiles: PutRels[] = ['R50', 'R65', 'R75']
  function changeRail(rail: PutRels) {
    if (form.rail === rail) return
    const next = DLYA_RELSA[rail]
    update({
      rail, joint: next.nakladki[0], bolt: rail === 'R50' ? 'bs-m24-150' : 'bs-m27-160',
      concretePlate: next.podkladkiZhb.at(-1) ?? '', woodPlate: next.podkladkiDer[0],
      wood: form.wood || rail === 'R75',
    })
  }
  const v: VvodPuti = {
    dlinaM: chislo(form.length), relsId: form.rail, dlinaRelsa: form.size, shpaly: form.wood ? 'der' : 'zhb',
    epura: chislo(form.density), shpalSvoi: form.manual ? chislo(form.sleepers) : undefined,
    nakladkaId: form.joint, boltId: form.bolt, podkladkaZhbId: form.concretePlate,
    podkladkaDerId: form.woodPlate, kostylId: form.spike, kostyleyNaPodkladku: chislo(form.spikes),
    condition: form.used ? 'used' : 'new', ends: form.ends,
  }
  const errors = proveritPut(v)
  const sleeperKg=chislo(form.wood?form.woodKg:form.concreteKg)
  const nutKg=chislo(form.nutKg)
  if(!(sleeperKg>0 && sleeperKg<=2000)||(!form.wood && !(nutKg>0 && nutKg<=10)))errors.push('Проверьте массу в разделе «Масса для расчёта»')
  const rows = errors.length ? [] : withUnitMass(rasschitatPut(v),sleeperKg,nutKg)
  const prices = usePrices(v, rows)
  const data = rows.length ? estimate(v, prices.items) : null
  return <>
    <div className="track-builder">
      <section className="track-form">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-bold"><FiSliders className="text-primary" />Параметры пути</h2>
          <button type="button" className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary" onClick={() => set(initial)}><FiRotateCcw />Сбросить</button>
        </div>
        <div className="track-pair">
          <Pole label="Длина участка, м">
            <Input inputMode="decimal" value={form.length} onChange={e => update({length:e.target.value})} error={!(v.dlinaM >= 1 && v.dlinaM <= 500000)} />
          </Pole>
          <Options label="Длина рельса" labels={DLINY_RELSA.map(n => fmt(n)+' м')} selected={DLINY_RELSA.indexOf(form.size)} onSelect={i => update({ size: DLINY_RELSA[i] })} />
        </div>
        <Options label="Тип рельса" labels={profiles.map(id => id.replace('R','Р'))} selected={profiles.indexOf(form.rail)} onSelect={i => changeRail(profiles[i])} />
        <Options label="Шпалы и скрепление" labels={form.rail === 'R75' ? ['Деревянные · костыльное'] : ['Ж/б · КБ', 'Деревянные · костыльное']} selected={form.rail === 'R75' ? 0 : Number(form.wood)} onSelect={i => update({wood:form.rail === 'R75' || i === 1})} />
        {form.rail === 'R75' && <p className="text-xs text-muted-foreground">Для Р75 в конструкторе доступны только деревянные шпалы.</p>}
        <div className="track-pair">
          <Pole label="Расчёт шпал">
            <select value={form.manual ? 'manual' : 'density'} onChange={e => update({ manual:e.target.value === 'manual', sleepers:form.sleepers || String(rows[1]?.sht ?? '') })}>
              <option value="density">По эпюре</option><option value="manual">Вручную</option>
            </select>
          </Pole>
          {form.manual ? <Pole label="Всего шпал, шт.">
            <Input inputMode="numeric" value={form.sleepers} onChange={e => update({sleepers:e.target.value})} error={errors.some(s => s.startsWith('Число шпал'))} />
          </Pole> : <Pole label="Эпюра, шт./км">
            <Input inputMode="numeric" value={form.density} onChange={e => update({density:e.target.value})} error={errors.some(s => s.startsWith('Эпюра'))} />
          </Pole>}
        </div>
        <Options label="Состояние материалов" labels={['Новые', 'Старогодные']} selected={Number(form.used)} onSelect={i => update({ used:!!i })} />
        <details className="track-settings">
          <summary>Стыки и крепёж <FiChevronDown /></summary>
          <div className="grid gap-3 pt-3">
            <Pole label="Какие стыки учесть">
              <select value={form.ends} onChange={e => update({ ends:Number(e.target.value) as 0 | 1 | 2 })}>
                {jointLabels.map((s, i) => <option key={s} value={i}>{s}</option>)}
              </select>
            </Pole>
            <Part label="Накладка" ids={options.nakladki} value={form.joint} onChange={joint => update({joint})} />
            <Part label="Стыковой болт по проекту" ids={options.bolty} value={form.bolt} onChange={bolt => update({bolt})} />
            {form.wood ? <>
              <Part label="Подкладка" ids={options.podkladkiDer} value={form.woodPlate} onChange={woodPlate => update({woodPlate})} />
              <Part label="Костыль" ids={spikes} value={form.spike} onChange={spike => update({spike})} />
              <Pole label="Костылей на подкладку" hint={`Укажите по проекту, до ${maxSpikes(form.woodPlate)} шт.`}>
                <Input inputMode="numeric" value={form.spikes} onChange={e => update({spikes:e.target.value})} />
              </Pole>
            </> : <Part label="Подкладка" ids={options.podkladkiZhb} value={form.concretePlate} onChange={concretePlate => update({concretePlate})} />}
          </div>
        </details>
        <details className="track-settings">
          <summary>Масса для расчёта <FiChevronDown /></summary>
          <div className="grid gap-3 pt-3">
            <Pole label="Масса шпалы, кг" hint={form.wood?'В TM-0024 указаны 85 и 86,8 кг. Уточните по партии.':'Ориентир по Ш1-1 из TM-0005. Уточните по партии.'}>
              <Input inputMode="decimal" value={form.wood?form.woodKg:form.concreteKg} onChange={e=>update(form.wood?{woodKg:e.target.value}:{concreteKg:e.target.value})}/>
            </Pole>
            {!form.wood && <Pole label="Масса гайки М22, кг" hint="Ориентир по TM-0015. Уточните исполнение по проекту.">
              <Input inputMode="decimal" value={form.nutKg} onChange={e=>update({nutKg:e.target.value})}/>
            </Pole>}
          </div>
        </details>
        {errors.length > 0 && <div role="alert" className="text-sm text-primary">{errors.map(msg => <p key={msg}>{msg}</p>)}</div>}
      </section>
      {!data && <div className="track-preview" aria-hidden><div className="track-figure grid aspect-[2] place-items-center text-sm text-muted-foreground">Проверьте параметры пути</div></div>}
      {data && <div className="track-preview">
        <PathViewer options={{rail:v.relsId,wood:form.wood,used:form.used,holes:data.joints?OTVERSTIYA[v.nakladkaId]:0,
          longPlate:v.nakladkaId==='nakl-r65-4', spikes:v.kostyleyNaPodkladku,...previewGeometry(v,rows[1].sht)}}
          caption={fmt(v.dlinaM)+' м · '+(form.wood?'костыльное':'КБ')+' · '+(form.used?'старогодные':'новые')}
          fallback={<TrackView v={v} sleepers={rows[1].sht} joints={data.joints}/>}/>
        <dl className="track-counts">
          {[['Рельсы, шт.', rows[0].sht], ['Шпалы, шт.', rows[1].sht], ['Стыки, шт.', data.joints]].map(([label, n]) =>
            <div key={label}><dt>{label}</dt><dd>{fmt(Number(n))}</dd></div>)}
        </dl>
        <p className="px-5 pt-3 text-sm">Расчётная масса <strong>{fmtMass(data.mass)} т</strong> · шпала {fmt(sleeperKg)} кг{!form.wood && ' · гайка М22 '+fmt(nutKg)+' кг'}</p>
        <CalculatorDrawing id={form.rail} />
        <div className="track-cost">
          <div aria-live="polite">
            <p className="text-sm text-muted-foreground">Предварительная стоимость</p>
            <strong>{prices.loading ? 'Считаем…' : data.total === null ? 'По запросу' : money(data.total)}</strong>
            <p className="text-xs">{prices.loading ? 'Сверяем цены с каталогом' : `В сумме учтено ${data.pricedCount} из ${data.rows.length} позиций · без доставки`}</p>
          </div>
          <a href="#vedomost">К ведомости <FiChevronDown /></a>
        </div>
      </div>}
    </div>
    {data && <Statement data={data} loading={prices.loading} error={prices.error} refresh={prices.refresh} />}
  </>
}
