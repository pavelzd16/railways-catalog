import { useState } from 'react'
import { Link } from 'react-router'
import { clipFor } from '@/features/connections/crane-options'
import { drawingPath, modelPath } from '@/entities/drawings/library'
import type { Drawing } from '@/entities/drawings/types'
import { drawingFittings, fittingsFor, railDrawing } from '../model/rail-drawings'
import { drawingCaution } from '../model/rail-drawing-checks'
import { productPath } from '@/shared/seo/route-data'
import { craneFastenerNativeSlug } from '@/shared/seo/crane-fastener-draft'
import { Button } from '@/shared/ui/Button'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import { fitDocuments, searchKey } from '../model/crane-fastener-markings'
import { compareFastenerLabels, fitConditionLabel, railFitProfiles } from '../model/crane-fastener-profile-fit'
import { fastenerTypes } from '../model/crane-fastener-series'

const control = 'min-h-11 w-full min-w-0 rounded-md border border-border bg-white px-3'

const mountOptions = [
  ['', 'Все условия'],
  ['with', 'С прокладкой'],
  ['without', 'Без прокладки'],
  ['rail', 'Подрельсовая прокладка'],
] as const

function matchesMount(condition: string, mount: string) {
  const installation = condition.split(' ')[0]
  return !mount || installation === mount || (mount === 'with' && (installation === 'with6' || installation === 'with7'))
}

export function RailProfileMatches({ drawing }: { drawing?: Drawing } = {}) {
  const [type, setType] = useState('')
  const [marking, setMarking] = useState('')
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState('')
  const [brand, setBrand] = useState('')
  const [mount, setMount] = useState('')
  const [requestProfile, setRequestProfile] = useState('')
  const key = searchKey(query)
  const profiles = railFitProfiles.filter(profile => profile.key.includes(key))
  const profile = profiles.find(option => option.key === (selection || key))
  const items = drawing ? drawingFittings(drawing) : fittingsFor(profile ? [profile] : [])
  const brands = [...new Set(items.map(({ item }) => item.brand))].sort(compareFastenerLabels)
  const pads = items.filter(({ item }) => item.type === 'pad').length
  const filter = searchKey(marking)
  const rows = items
    .filter(({ item }) => (!brand || item.brand === brand) && (!type || item.type === type)
      && searchKey(item.brand + item.code).includes(filter))
    .map(({ item, sources }) => ({
      item,
      sources: sources
        .map(source => ({ ...source, conditions: source.conditions.filter(condition => matchesMount(condition, mount)) }))
        .filter(({ conditions }) => conditions.length),
    }))
    .filter(({ sources }) => sources.length)
    .sort((a, b) => compareFastenerLabels(a.item.brand, b.item.brand) || compareFastenerLabels(a.item.code, b.item.code))

  const linked = profile && rows.length ? railDrawing(profile.key, rows.flatMap(row => row.sources.map(s => s.doc))) : undefined
  return (
    <div className="mt-4">
      {drawing && <p className="mb-4 text-sm leading-6">
        Прижимов — {items.length - pads}. {pads ? 'Подрельсовых прокладок — ' + pads + '.' : 'В таблицах нет отдельных марок прокладок для этого профиля.'}
        {' '}Для каждой позиции приведены условия из её техлиста. Перед заказом сверьте исполнение рельса и узла крепления с проектом.
        {!drawing.series && ' Для сравнения использованы обозначение и основные размеры профиля либо прямое указание в технической документации.'}
      </p>}
      <div className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
        {drawing ? <>
          <label className="grid gap-1">
            Поиск по маркировке
            <input type="search" value={marking} placeholder="Марка или код" className={control} onChange={event => setMarking(event.target.value)} />
          </label>
          <label className="grid gap-1">
            Вид крепления
            <select className={control} value={type} onChange={event => { setType(event.target.value); setMount('') }}>
              <option value="">Все виды</option>
              {Object.entries(fastenerTypes).filter(([id]) => items.some(({ item }) => item.type === id))
                .map(([id, value]) => <option key={id} value={id}>{value.label}</option>)}
            </select>
          </label>
        </> : <>
          <label className="grid gap-1">
            Найти профиль
            <input type="search" value={query} placeholder="Например, A100 или QU120" className={control} onChange={event => {
              setQuery(event.target.value)
              setSelection('')
              setBrand('')
            }} />
          </label>
          <label className="grid gap-1">
            Профиль рельса
            <select className={control} value={profile?.key ?? ''} onChange={event => {
              setSelection(event.target.value)
              setBrand('')
            }}>
              <option value="">{profiles.length ? 'Выберите профиль' : 'Профиль не найден'}</option>
              {profiles.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
            </select>
          </label>
        </>}
        <label className="grid gap-1">
          Марка
          <select className={control} value={brand} disabled={!drawing && !profile} onChange={event => setBrand(event.target.value)}>
            <option value="">Все марки</option>
            {brands.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="grid gap-1">
          Условия монтажа
          <select className={control} value={mount} disabled={(!drawing && !profile) || type === 'pad'} onChange={event => setMount(event.target.value)}>
            {mountOptions.filter(([value]) => !drawing || value !== 'rail').map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
      </div>
      {(drawing || profile) && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" role="status">{drawing?.code ?? profile?.label} · найдено позиций: {rows.length}</p>
            {!drawing && linked && <Link className="font-semibold text-primary hover:underline" to={drawingPath(linked)}>Чертёж {linked.code} →</Link>}
            {drawing && (type || brand || marking || mount) && <button type="button" className="font-bold text-primary hover:underline"
              onClick={() => { setType(''); setMarking(''); setMount(''); setBrand('') }}>Сбросить фильтры</button>}
            {!drawing && profile && <Button type="button" onClick={() => setRequestProfile(profile.label)}>Запросить подбор</Button>}
          </div>
          {rows.length ? (
            <ul aria-label="Результаты подбора" className="max-h-[34rem] divide-y divide-border overflow-auto rounded-lg border border-border">
              {rows.map(({ item, sources }) => {
                const type = fastenerTypes[item.type]
                const marking = item.code.toLowerCase().startsWith(item.brand.toLowerCase() + ' ') ? item.code : `${item.brand} ${item.code}`
                const rail = drawing ?? (profile && railDrawing(profile.key, sources.map(s => s.doc)))
                const scene = rail && clipFor(rail.slug, item.slug, mount)
                const href = productPath({ categorySlug: craneFastenerNativeSlug, subcategorySlug: type.slug, slug: item.slug })
                return (
                  <li key={`${item.brand}|${item.code}`} className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <div className="min-w-0">
                      <Link className="font-semibold text-primary underline-offset-2 hover:underline" to={href}>{marking}</Link>
                      <p className="mt-1 text-xs text-muted-foreground">{type.label}</p>
                      {!drawing && !linked && rail && <Link className="mt-2 inline-flex font-semibold text-primary hover:underline"
                        to={drawingPath(rail)}>Чертёж {rail.code} →</Link>}
                      {rail && scene && <Link className="mt-2 inline-flex font-semibold text-primary hover:underline"
                        to={modelPath(rail, rail.slug, 'kreplenie') + '&uzel=' + scene.id}>Крепление в 3D →</Link>}
                    </div>
                    <ul className="min-w-0 space-y-2">
                      {sources.map(({ label, doc, conditions }) => (
                        <li key={label + '|' + doc}>
                          <p>{conditions.sort(compareFastenerLabels).map(fitConditionLabel).join('; ')}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{drawing && <b>{label} · </b>}{fitDocuments[doc].title}</p>
                          {!drawing && <p className="text-xs leading-5 text-amber-900">{drawingCaution(label, doc)}</p>}
                        </li>
                      ))}
                    </ul>
                  </li>
                )
              })}
            </ul>
          ) : <p className="rounded-md bg-muted px-4 py-3 text-sm">Для выбранных условий совпадений нет.</p>}
        </div>
      )}
      <RequestFormModal
        open={Boolean(requestProfile)}
        onOpenChange={open => { if (!open) setRequestProfile('') }}
        title="Запрос на подбор крепления"
        description=""
        productName={requestProfile ? `Профиль рельса ${requestProfile}` : undefined}
        fastenerRequest={{ profile: requestProfile }}
        attachments={false}
        submitLabel="Отправить запрос"
      />
    </div>
  )
}
