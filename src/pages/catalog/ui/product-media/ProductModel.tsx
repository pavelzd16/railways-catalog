import TieModel from './TieModel'
import AngleModel from './AngleModel'
import type { GallerySheet } from '@/entities/drawings/railReferences'
import { mainSizes, modelSizes, thumbnail } from '@/entities/drawings/explore'
import { filePath } from '@/entities/drawings/library'
import { Model } from '@/entities/drawings/Model'

export default function ProductModel({ view }: { view: GallerySheet }) {
  const { drawing, sheet: selected } = view
  if (drawing.sku === 'TM-0933') return <TieModel note={selected.note} />
  // У вида подошвы и исполнения под сварку собственный PDF, но общая модель профиля.
  const specific = selected.id === 'rels-r33-tm0018'
  const sheet = drawing.family && !specific ? drawing.sheets[0] : selected
  const fastener = view.referenceModel && (drawing.group === 'Болты' || drawing.group === 'Гайки')
  const cover = specific ? 'TM-0018' : fastener || drawing.sku === 'TM-0746' ? drawing.sku : undefined
  const note = drawing.parts
    ? 'Выберите деталь или её название. Ползунок раздвигает детали. Форма и расстояния условные.'
    : drawing.group === 'Профили'
      ? 'Фрагмент без сверления. Длина выбрана для показа сечения. Скругления и переходы упрощены.'
      : 'Модель показана упрощённо. Размеры и исполнение сверьте по чертежу.'

  const model = (
    <Model key={sheet.id} file={sheet.id} src={filePath(sheet.id, 'glb')}
      pdf={filePath(selected.id, 'pdf')} pdfId={selected.id} poster={cover ? '/rail-covers/' + cover + '.webp' : thumbnail(sheet.id)}
      code={drawing.code} parts={drawing.parts} note={view.reference ? 'Справочно. ' + view.reference + (fastener ? '' : ' ' + note) : note}
      sizes={mainSizes(drawing, sheet)} rulers={modelSizes(drawing, sheet)}
    />
  )
  return drawing.sku === 'TM-0746' ? <AngleModel>{model}</AngleModel> : model
}
