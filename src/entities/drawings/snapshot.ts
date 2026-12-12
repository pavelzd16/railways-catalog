import type { MainSizes } from './explore'

// Снимок для пересылки. Выводим только модель, размеры и подпись.
export async function saveView(canvas: HTMLCanvasElement, label: string, file: string, dark: boolean, sizes?: MainSizes) {
  const stage = canvas.closest('.model-stage')!
  const mark = stage.querySelector<HTMLImageElement>('.model-watermark')!
  const style = getComputedStyle(mark)
  const rotation = new DOMMatrixReadOnly(style.transform)
  const markWidth = mark.offsetWidth, markHeight = mark.offsetHeight
  const markX = mark.offsetLeft + markWidth/2, markY = mark.offsetTop + markHeight/2
  const opacity = Number(style.opacity)
  const brand = new Image()
  brand.src = mark.src
  const overlay = stage.querySelector('.model-rulers')
  const ratio = canvas.width / canvas.clientWidth
  const width = canvas.clientWidth, height = canvas.clientHeight
  const picture = document.createElement('canvas')
  picture.width = canvas.width
  const columns = sizes && width < 490 ? Math.min(sizes.rows.length, 2) : sizes?.rows.length || 1
  const extra = sizes ? Math.ceil(sizes.rows.length / columns) * 46 + 10 : 0
  picture.height = canvas.height + Math.round(extra * ratio)
  const ctx = picture.getContext('2d')!
  ctx.fillStyle = dark ? '#172736' : '#f2f6fa'
  ctx.fillRect(0,0,picture.width,picture.height)
  ctx.drawImage(canvas,0,0)
  ctx.scale(ratio,ratio)
  // Фиксируем кадр и тему до ожидания декодирования, в том числе при быстрой смене фона.
  const copy = overlay?.cloneNode(true) as SVGSVGElement | undefined
  await brand.decode()
  ctx.save()
  ctx.translate(markX, markY)
  ctx.transform(rotation.a, rotation.b, rotation.c, rotation.d, 0, 0)
  ctx.globalAlpha = opacity
  ctx.drawImage(brand, -markWidth/2, -markHeight/2, markWidth, markHeight)
  ctx.restore()
  if (copy) {
    copy.setAttribute('width', String(width))
    copy.setAttribute('height', String(height))
    if (dark) copy.setAttribute('color', '#d4e5ef')
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy))
    await img.decode()
    ctx.drawImage(img, 0, 0)
  }
  ctx.drawImage(brand,19,18,112,25)
  ctx.font = 'bold 16px Arial'
  ctx.fillStyle = dark ? '#f2f6fa' : '#203e54'
  ctx.fillText(label,150,36,width-165)
  ctx.font = '13px Arial'
  const subtitle = sizes ? (sizes.rail ? '  ·  ' + sizes.rail : '') + '  ·  Размеры в мм' : ''
  ctx.fillText('Справочная модель' + subtitle, 17, height-16, width-34)
  if (sizes) {
    ctx.fillStyle = dark ? '#20394b' : '#fff'
    ctx.fillRect(0, height, width, extra)
    ctx.textAlign = 'center'
    const cell = width / columns
    sizes.rows.forEach(([name, value], i) => {
      const x = (i % columns + .5) * cell, y = height + 21 + Math.floor(i / columns) * 46
      ctx.fillStyle = dark ? '#bfced9' : '#50697d'
      ctx.font = '13px Arial'
      ctx.fillText(name, x, y, cell - 8)
      ctx.fillStyle = dark ? '#fff' : '#18374e'
      ctx.font = 'bold 16px Arial'
      ctx.fillText(value, x, y+20, cell - 8)
    })
  }
  const blob = await new Promise<Blob | null>(resolve => picture.toBlob(resolve))
  if (!blob) throw Error('PNG')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file + '.png'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href),30000)
}
