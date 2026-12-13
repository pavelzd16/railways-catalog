import { useState } from 'react'
import { FiDownload, FiSend } from 'react-icons/fi'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import { estimate,initialInputs,requestText } from './estimate'
import type { Connection } from './options'

export function EstimatePanel({ current, link }: { current:Connection; link:string }) {
  const [values,setValues] = useState(initialInputs)
  const [byLength,setByLength] = useState(false)
  const [request,setRequest] = useState('')
  const [saving,setSaving] = useState(false)
  const [error,setError] = useState(false)
  const joint = current.kind === 'joint'
  const result = estimate(current,values,byLength)
  function field(key:keyof typeof initialInputs, label:string) {
    return <label>{label}<input inputMode={key==='length'?'decimal':'numeric'} value={values[key]}
      onChange={event=>setValues({...values,[key]:event.target.value})} /></label>
  }
  async function save() {
    if (!result || saving) return
    setSaving(true)
    setError(false)
    try {
      const {saveSpecification} = await import('./specification')
      await saveSpecification(current.id,result,'https://prorelsa.ru'+link)
    } catch { setError(true) } finally { setSaving(false) }
  }
  return <section className="kit-calculator" id="specification">
    <h2>Расчёт крепежа</h2>
    {!joint && <div className="kit-switch" role="group" aria-label="Способ расчёта">
      <button type="button" aria-pressed={!byLength} onClick={()=>setByLength(false)}>По узлам</button>
      <button type="button" aria-pressed={byLength} onClick={()=>setByLength(true)}>По длине пути</button>
    </div>}
    {byLength && !joint ? <>
      <div className="kit-fields">{field('length','Длина нити, м')}{field('pitch','Макс. шаг, мм')}{field('lines','Число нитей')}</div>
      <p>Введите максимальный шаг из проекта. Считаем обе крайние точки каждой нити и округляем число промежутков вверх. Для участков с отступами укажите расстояние между крайними креплениями.</p>
    </> : field('count',joint?'Количество стыков по всем нитям':'Количество узлов по всем нитям')}
    <div aria-live="polite">{result ? <>
      <p className="kit-selection">{result.name}</p>
      <p>{result.basis} · всего {result.total.toLocaleString('ru-RU')}</p>
      <table><thead><tr><th>Деталь</th><th>На узел</th><th>Всего, шт.</th></tr></thead>
        <tbody>{result.rows.map(r=><tr key={r.id}><th scope="row">{r.name}</th><td>{r.count}</td><td>{r.total.toLocaleString('ru-RU')}</td></tr>)}</tbody>
      </table>
      {result.notes.map(n=><p key={n}>{n}</p>)}
    </> : <p>Введите положительные значения. Длину можно указать до миллиметра, шаг и количество целыми числами. До 100 нитей и 9 999 999 узлов.</p>}</div>
    <div className="kit-actions">
      <button type="button" disabled={!result || saving} onClick={save}><FiDownload />{saving?'Готовим PDF…':'Скачать спецификацию PDF'}</button>
      <button type="button" disabled={!result} onClick={()=>result && setRequest(requestText(result))}><FiSend />Запросить стоимость комплекта</button>
    </div>
    {error && <p role="alert">Не удалось собрать PDF. Проверьте соединение и повторите попытку.</p>}
    {request && <RequestFormModal open onOpenChange={open=>{if(!open)setRequest('')}} title="Расчёт стоимости комплекта"
      description="Проверьте состав заявки и укажите контакты для ответа." comment={request} />}
  </section>
}
