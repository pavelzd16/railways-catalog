import { Link } from 'react-router'
import { FiArrowRight, FiLayers } from 'react-icons/fi'
import { drawingPath, filePath, isFullRailSheet, modelPath, profiles, comparisonLink } from '@/entities/drawings/library'
import type { Drawing, Sheet } from '@/entities/drawings/types'
import { alternatives, guides, guidePath, guideFor, guideLink, picture, productExample, variantName } from '@/features/connections/guide'
import type { Connection } from '@/features/connections/options'
import { EstimatePanel } from '@/features/connections/EstimatePanel'
import './engineering.css'

type Frame = [url:string,caption:string]
function Figures({name, frames}:{name:string; frames:Frame[]}) {
  return <div className="kit-pictures">{frames.map(([url,caption])=><a href={url} key={url} target="_blank" rel="noopener">
    <img width="1200" height="800" loading="lazy" src={url} alt={name + ' · ' + caption} />
    <span>{caption} ↗</span>
  </a>)}</div>
}

export function AssemblyImages({current:c}:{current:Connection}) {
  return <Figures name={c.rail + ' · ' + variantName(c)} frames={[
    [picture(c.id,'assembly'),'Узел в сборе'],[picture(c.id,'parts'),'Расположение деталей'],
  ]}/>
}

export function DrawingImages({drawing:d,sheet:s}:{drawing:Drawing;sheet:Sheet}) {
  const id = d.family ? d.slug : s.id
  const frames:Frame[] = [[picture(id,'iso'),'Изометрия']]
  if (d.family) {
    const profile = isFullRailSheet(s.id) ? s.id : d.slug
    frames.push([filePath(profile), 'Полный чертёж ' + d.code + (profile === d.slug ? '' : ' без отверстий')])
  } else {
    frames.push([picture(id,'side'),'Вид сбоку с размерами'])
  }
  if (d.parts) frames.push([picture(id,'parts'),'Узел в разборе'])
  return <section className={d.family ? 'kit-section rail-figures' : 'kit-section'}>
    <h2>{d.kind} {d.code} в деталях</h2>
    <Figures name={d.kind + ' ' + d.code + (id === d.slug ? '' : ' · '+s.label)} frames={frames} />
  </section>
}

export function ProductAssembly({slug}:{slug:string}) {
  const example = productExample(slug)
  const guide = example && guideFor(example.id)
  if (!example || !guide) return null
  return <div className="kit-product">
    <Link to={guideLink(guide,example)}>
      <img width="1200" height="800" loading="lazy" src={picture(example.id,'assembly')} alt={'Узел ' + variantName(example) + ' на рельсе ' + example.rail} />
      Посмотреть крепление на {example.rail} в 3D <FiArrowRight />
    </Link>
  </div>
}

export function ConnectionResources({example,slug}:{example:Connection;slug:string}) {
  const guide = guideFor(example.id)
  return <div className="kit-section">
    {guide ? <Link className="kit-more" to={guideLink(guide,example)}><FiLayers />Расчёт крепежа и спецификация PDF <FiArrowRight /></Link>
      : <EstimatePanel current={example} link={'/chertezhi/'+slug+'?vid=kreplenie&uzel='+example.id} />}
    <AssemblyImages current={example} />
  </div>
}

export function RelatedKits({drawing:d}:{drawing:Drawing}) {
  const linked = guides.filter(g => g.d === d || g.options.some(c => c.kind === 'joint' &&
    [c.plate,c.nut,c.end,c.bolt].includes(d.slug)))
  if (!linked.length) return null
  return <div className="kit-related">{linked.map(g=>{
    const c = g.options.find(c=>c.kind==='joint' && c.plate===d.slug) ?? g.first
    return <Link key={g.path} to={guideLink(g,c)}><FiLayers />{g.title} · расчёт и PDF <FiArrowRight /></Link>
  })}</div>
}

function deltaText(v:number) {
  return (v>0?'+':'')+v.toLocaleString('ru-RU')
}
export function SimilarProfiles({drawing}:{drawing:Drawing}) {
  const matches = alternatives(drawing)
  if (!matches.length) return null
  return <section className="kit-section">
    <h2>{drawing.series?'Российские':'Зарубежные'} профили для сравнения с {drawing.code}</h2>
    <p>Профили отсортированы по наибольшему отклонению в процентах среди трёх размеров. Ниже указана разница в миллиметрах относительно {drawing.code}. Нажмите на профиль, чтобы наложить сечения.</p>
    <div className="kit-similar">{matches.map(({p,delta,link})=><Link key={p.slug} to={link}>
      <strong>{p.code} <FiLayers /></strong><span>Высота {deltaText(delta[0])} · головка {deltaText(delta[1])} · подошва {deltaText(delta[2])}</span>
    </Link>)}</div>
    <p>Для замены проверьте весь контур, марку стали, нагрузки и крепления по проекту. Совпадение трёх размеров не подтверждает взаимозаменяемость.</p>
  </section>
}

const rail = (code:string)=>profiles.find(d=>d.code===code)!
export function EngineeringQuestions() {
  return <section id="questions" className="kit-section kit-qa">
    <h2>Вопросы о рельсах и креплениях</h2>
    <details><summary>Чем КР70 отличается от КР80?</summary>
      <p>У КР80 высота и ширина подошвы составляют 130 мм, у КР70 оба размера по 120 мм. Головка КР80 шире на 10 мм. В узлах с одной и той же упорной планкой У1 различаются прижимные планки и положение болтов.</p>
      <Link to={comparisonLink(rail('КР70'),rail('КР80'))+'&view=overlay'}>Наложить КР70 и КР80</Link>
      <Link to={guidePath+'/kr80'}>Посмотреть узел У1 и П2</Link>
    </details>
    <details><summary>Какие планки подходят для КР100?</summary>
      <p>В узле по ГОСТ 24741-2016 используют У2 и П1. Упорная планка У2 ограничивает поперечное смещение, а П1 прижимает подошву. Ось болта находится в 110 мм от оси балки.</p>
      <Link to={guidePath+'/kr100'}>Состав узла КР100 и карточки планок</Link>
    </details>
    <details><summary>Чем отличаются болтовые и приварные прижимы?</summary>
      <p>У болтового прижима болт проходит через пояс балки. У приварного к опоре приваривают основание, а крышку удерживает крепёж. Оба типа можно сравнить на A120 с учётом прокладки.</p>
      <Link to={guidePath+'/a120'}>Сравнить Gantrail и Sinchold на A120</Link>
    </details>
    <details><summary>Какой зарубежный профиль близок к КР70?</summary>
      <p>У QU70 и КР70 совпадают высота 120 мм, ширина подошвы 120 мм и ширина головки 70 мм. Сравните также шейку, сопряжения и требования стандартов. Автоматически считать их взаимозаменяемыми нельзя.</p>
      <Link to={comparisonLink(rail('КР70'),rail('QU70'))+'&view=overlay'}>Сопоставить сечения КР70 и QU70</Link>
      <Link to={drawingPath(rail('КР70'))}>Чертёж КР70 и каталог</Link>
    </details>
    <details><summary>Сколько болтов в стыке Р65?</summary>
      <p>На две накладки 1Р65 приходится шесть общих болтов М27×160, на пару 2Р65 — четыре. Болт проходит через обе накладки, поэтому количество болтов на стык удваивать не нужно.</p>
      <Link to={guidePath+'/styk-r65'}>Сравнить накладки и рассчитать крепёж</Link>
      <Link to={modelPath(rail('Р65'))}>Профиль Р65 в 3D</Link>
    </details>
  </section>
}
