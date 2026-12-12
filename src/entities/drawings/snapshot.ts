// Снимок для пересылки. Выводим только модель, размеры и подпись.
export async function saveView(canvas: HTMLCanvasElement, label: string, file: string, dark: boolean) {
  const stage = canvas.closest('.model-stage')!
  const brand = stage.querySelector('img') as HTMLImageElement
  const overlay = stage.querySelector('.model-rulers')
  const ratio = canvas.width / canvas.clientWidth
  const width = canvas.clientWidth, height = canvas.clientHeight
  const picture = document.createElement('canvas')
  picture.width = canvas.width
  picture.height = canvas.height
  const ctx = picture.getContext('2d')!
  ctx.fillStyle = dark ? '#172736' : '#f2f6fa'
  ctx.fillRect(0,0,picture.width,picture.height)
  ctx.drawImage(canvas,0,0)
  ctx.scale(ratio,ratio)
  if (overlay) {
    const copy = overlay.cloneNode(true) as SVGSVGElement
    copy.setAttribute('width', String(width))
    copy.setAttribute('height', String(height))
    if (dark) copy.querySelector('g')?.setAttribute('stroke', '#d4e5ef')
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy))
    await img.decode()
    ctx.drawImage(img, 0, 0)
  }
  ctx.fillStyle = '#fff'
  ctx.fillRect(12,12,126,37)
  if (brand.complete && brand.naturalWidth) ctx.drawImage(brand,19,18,112,25)
  ctx.font = 'bold 16px Arial'
  ctx.fillStyle = dark ? '#f2f6fa' : '#203e54'
  ctx.fillText(label,150,36,width-165)
  ctx.font = '13px Arial'
  ctx.fillText('Справочная модель' + (overlay ? '  ·  Размеры в мм' : ''),17,height-16)
  const blob = await new Promise<Blob | null>(resolve => picture.toBlob(resolve))
  if (!blob) throw Error('PNG')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file + '.png'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href),30000)
}
