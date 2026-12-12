import { useState } from 'react'
import { FiDownload } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { productPath } from '@/shared/seo/route-data'
import { Button } from '@/shared/ui/Button'
import { fmt, fmtMass } from '../model/format.ts'
import { missing, money, type Estimate } from '../model/smeta.ts'
import { saveExcel, savePdf } from '../model/export.ts'
import { DeystviyaRascheta } from './DeystviyaRascheta'
import { Ssylka } from './common'

export function Statement({ data, loading, error, refresh }: {
  data: Estimate; loading: boolean; error: boolean; refresh: () => void
}) {
  const [busy, setBusy] = useState('')
  async function download(type: string) {
    setBusy(type)
    try {
      await (type === 'PDF' ? savePdf(data) : saveExcel(data))
    } catch {
      toast.error('Не удалось скачать файл. Повторите попытку или скопируйте ведомость.')
    } finally {
      setBusy('')
    }
  }
  return <section id="vedomost" className="track-statement">
    <h2 className="text-2xl font-bold md:text-3xl">Ведомость материалов</h2>
    <p className="mb-1 mt-2 text-sm">{data.title}</p>
    <p className="text-sm text-muted-foreground">{data.settings}</p>
    <p className="mb-5 mt-1 text-sm text-muted-foreground">{data.notes[0]}</p>
    {error && <p role="status" className="mb-4 text-sm">Часть цен недоступна. <button className="font-bold text-primary underline" onClick={refresh}>Повторить загрузку</button></p>}
    <DeystviyaRascheta tekst={loading ? null : data.text} chtoKopiruem="Ведомость">
      {['Excel', 'PDF'].map(type =>
        <Button key={type} variant="outline" disabled={!!busy} onClick={() => download(type)}>
          <FiDownload aria-hidden />{busy === type ? 'Подготовка…' : 'Скачать ' + type}
        </Button>)}
    </DeystviyaRascheta>
    <table aria-label="Ведомость материалов" className="track-table">
      <thead><tr><th>Материал</th><th>Кол-во, шт.</th><th>Масса, т</th><th>Цена</th><th>Сумма</th></tr></thead>
      <tbody>{data.rows.map(item => <tr key={item.id}>
        <td>
          <b>{item.name}</b>
          {item.product && <a className="block text-xs text-primary hover:underline" href={productPath(item.product)} target="_blank" rel="noopener noreferrer">{item.product.sku} · {item.product.title}</a>}
          <div className="text-xs text-muted-foreground">{item.primechanie}</div>
          {item.istochnik && <Ssylka istochnik={item.istochnik}/>}
        </td>
        <td data-field="Кол-во, шт.">{fmt(item.sht)}</td>
        <td data-field="Масса, т">{item.tonny === null ? '—' : fmtMass(item.tonny)}</td>
        <td data-field="Цена">{item.rate ? <>{money(item.rate)} <small>{item.unit}</small></> : '—'}</td>
        <td data-field="Сумма">{loading ? '…' : item.sum === null ? <span className="text-muted-foreground">{missing}</span> : <b>{money(item.sum)}</b>}</td>
      </tr>)}</tbody>
    </table>
    <div className="track-total">{loading ? 'Сверяем цены с каталогом…' : data.summary}</div>
    <div className="mt-4 space-y-1 text-sm text-muted-foreground">{data.notes.slice(1).map(note => <p key={note}>{note}</p>)}</div>
  </section>
}
