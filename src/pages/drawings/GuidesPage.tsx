import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { FiArrowRight, FiBox } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { ShareLink } from '@/entities/drawings/Bookmarks'
import { catalogLink, drawingPath, measurement, modelPath, profiles, trail } from '@/entities/drawings/library'
import { clipSlug } from '@/entities/drawings/crane-mounts'
import { atlasPath, fastenings } from '@/features/fastenings/registry'
import { ConnectionView } from '@/features/connections/ConnectionView'
import type { Connection } from '@/features/connections/options'
import { findGuide, guides, guidePath, guideLink, picture, variantName, type Guide } from '@/features/connections/guide'
import { EstimatePanel } from '@/features/connections/EstimatePanel'
import { productPath } from '@/shared/seo/route-data'
import { craneFastenerNativeSlug } from '@/shared/seo/crane-fastener-draft'
import { fastenerTypes } from '../catalog/model/crane-fastener-series'
import { RailProfileMatches } from '../catalog/ui/RailProfileMatches'
import { NotFoundPage } from '../not-found/NotFoundPage'
import { AssemblyImages, EngineeringQuestions, SimilarProfiles } from './EngineeringLinks'

const section = 'Крепления и стыки'
const groups = [
  ['plates','Планки для крановых рельсов'],
  ['joint','Болтовые стыки'],
  ['clip','Эластичные прижимы'],
] as const

function GuideCards({items}:{items:Guide[]}) {
  return <div className="kit-grid">{items.map(g=><Link key={g.path} to={g.path}>
    <img width="1200" height="800" loading="lazy" src={picture(g.first.id,'assembly')} alt={g.title+' · '+g.detail} />
    <strong>{g.d.code} <FiArrowRight /></strong><span>{g.detail}</span>
  </Link>)}</div>
}

export function GuidesPage() {
  const [selected,setSelected] = useState('rels-kr70')
  return <Layout><div className="kit-page container mx-auto">
    <Breadcrumbs items={[...trail,{label:section}]} />
    <div className="kit-head"><h1>Крепления и стыки рельсов</h1>
      <p>Выберите профиль, разберите узел в 3D и рассчитайте количество крепежа. Спецификацию можно сохранить в PDF.</p>
    </div>
    <nav className="kit-related" aria-label="Быстрый переход к подбору">
      <a href="#plates">Планки</a><a href="#joint">Стыки</a><a href="#clip">Эластичные прижимы</a>
      <a href="#sleepers">На шпале</a><a href="#analogues">Аналоги по размерам</a>
      <a href="#clips">Подобрать прижим</a><a href="#questions">Вопросы и ответы</a>
    </nav>
    {groups.map(([kind,name])=><section className="kit-section" id={kind} key={kind}>
      <h2>{name}</h2><GuideCards items={guides.filter(g=>g.first.kind===kind)} />
    </section>)}
    <section className="kit-section" id="sleepers">
      <h2>Скрепления на шпале</h2>
      <p>Для расчёта по длине пути и скачивания спецификации откройте нужное скрепление.</p>
      <div className="kit-related">{fastenings.map(f=><Link key={f.slug} to={'/chertezhi/rels-r'+f.rail.slice(1)+'?vid=kreplenie&uzel='+f.slug}>
        <FiBox />{f.name} · {f.rail}</Link>)}</div>
      <Link className="kit-more" to={atlasPath(fastenings[0])}>Атлас скреплений <FiArrowRight /></Link>
    </section>
    <section className="kit-section" id="analogues">
      <h2>Поиск аналогов по размерам</h2>
      <label className="kit-select">Исходный профиль
        <select value={selected} onChange={e=>setSelected(e.target.value)}>
          {profiles.filter(d=>['Крановые','Лёгкие','Рудничные','Узкоколейные'].includes(d.family!)).map(d=>
            <option key={d.slug} value={d.slug}>{d.code} · {d.standard}</option>)}
        </select>
      </label>
      <SimilarProfiles drawing={profiles.find(d=>d.slug===selected)!}/>
    </section>
    <section className="kit-section" id="clips">
      <h2>Подбор прижимов и прокладок по техлистам</h2>
      <RailProfileMatches />
    </section>
    <EngineeringQuestions />
  </div></Layout>
}

function Products({c}:{c:Connection}) {
  if (c.kind === 'plates') {
    const path = '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-'
    return <>
      <Link to={path+'upornaya-u'+c.pair.stop.slice(1)+(c.pair.stop==='У3'?'-tm0043':'')}>Упорная планка {c.pair.stop}</Link>
      <Link to={path+'prizhimnaya-p'+c.pair.press.slice(1)}>Прижимная планка {c.pair.press}</Link>
      <Link to="/normativ/gost-24741-2016">ГОСТ 24741-2016</Link>
    </>
  }
  if (c.kind === 'joint') {
    const label = c.plate.replace('nakladka-','').replace('r','Р')
    const product = c.plate.replace('r','r-')
    const bolt = c.rail==='Р50'?'m24h150':'m27h160'
    return <>
      <Link to={'/catalog/stykovye-zhd-nakladki/'+product+'/product/'+product}>Накладка {label}</Link>
      <Link to={'/catalog/zhd-krepezh/zheleznodorozhnye-bolty/product/bolt-stykovoj-'+bolt+'-v-sbore'}>Стыковой болт в сборе</Link>
      <Link to={'/chertezhi/'+c.end}>Отверстия на торце {c.rail}</Link>
      <Link to="/normativ/gost-33184-2014">ГОСТ 33184-2014</Link>
    </>
  }
  if (c.kind === 'clip') return <>
    <Link to={productPath({slug:clipSlug(c.clip),categorySlug:craneFastenerNativeSlug,subcategorySlug:fastenerTypes[c.clip.mount].slug})}>
      Прижим {c.clip.brand} {c.clip.code}</Link>
    <a href="#clips">Все варианты по техлистам</a>
  </>
}

function GuideDetail({guide:g}:{guide:Guide}) {
  const [params,setParams] = useSearchParams()
  const current = g.options.find(c=>c.id===params.get('uzel')) ?? g.first
  const d = g.d
  const others = guides.filter(guide=>guide.first.kind===current.kind && guide!==g)
  return <Layout><div className="kit-page container mx-auto">
    <Breadcrumbs items={[...trail,{label:section,href:guidePath},{label:g.title}]} />
    <div className="kit-head">
      <h1>{g.title}</h1>
      <p>{g.summary}</p>
    </div>
    <div className="kit-overview">
      <Link to={drawingPath(d)}>Чертёж {d.code}</Link>
      {d.norm ? <Link to={'/normativ/'+d.norm}>{d.standard}</Link> : <span>{d.standard}</span>}
      <span>Высота {measurement(d,'Высота рельса')} мм</span>
      <a href="#specification">Расчёт и PDF ↓</a><ShareLink key={current.id} />
    </div>
    <div className="kit-body scroll-mt-24" id="model">
      <div className="min-w-0">
        <ConnectionView current={current} slug={d.slug} options={g.options} select={id=>
          setParams(id===g.first.id?{}:{uzel:id},{replace:true,preventScrollReset:true})} />
      </div>
      <EstimatePanel current={current} link={guideLink(g,current)} />
    </div>
    <section className="kit-section">
      <h2>Детали узла {d.code}</h2>
      <div className="kit-related">
        <Products c={current} />
        {!d.series && <Link to={catalogLink(d)}>Рельсы в каталоге</Link>}
        <Link to={modelPath(d)}>Модель рельса {d.code}</Link>
      </div>
      <div className="kit-inside">
        <AssemblyImages current={current}/>
        <div className="kit-notes">{current.parts.filter(p=>!['beam','rail'].includes(p.id)).map(p=>
          <details key={p.id}><summary>{p.name} · {p.count} шт.</summary><p>{p.note}</p></details>)}</div>
      </div>
    </section>
    {g.options.length > 1 && <section id="variants" className="kit-section">
      <h2>{current.kind==='clip'?'Прижимы':current.kind==='joint'?'Накладки':'Исполнения планок'} для {d.code} в 3D</h2>
      <p>Выберите исполнение, чтобы открыть его в 3D и обновить спецификацию.</p>
      <div className="kit-variants">{g.options.map(c=><Link key={c.id}
        aria-current={c===current?'true':undefined} to={guideLink(g,c)+'#model'}>
        <img loading="lazy" width="1200" height="800" src={picture(c.id,'parts')} alt={g.title+' · '+variantName(c)+' в разборе'} />
        <strong>{variantName(c)}</strong>
        {c.kind==='clip' && <span>{fastenerTypes[c.clip.mount].label} · {c.clip.bolts===1?'1 болт':'2 болта'}</span>}
      </Link>)}</div>
    </section>}
    {current.kind === 'clip' && <section id="clips" className="kit-section">
      <h2>Каталог совместимых креплений {d.code}</h2><RailProfileMatches drawing={d} />
    </section>}
    <SimilarProfiles drawing={d} />
    <section className="kit-section"><h2>Другие {current.kind==='joint'?'стыки':'крепления'}</h2>
      <div className="kit-related">{others.map(o=><Link to={o.path} key={o.path}>{o.d.code} · {o.detail}</Link>)}</div>
      <Link className="kit-more" to={guidePath}>Все узлы и ответы на вопросы <FiArrowRight /></Link>
    </section>
  </div></Layout>
}

export function GuidePage() {
  const guide = findGuide(useLocation().pathname)
  return guide ? <GuideDetail key={guide.path} guide={guide} /> : <NotFoundPage/>
}
