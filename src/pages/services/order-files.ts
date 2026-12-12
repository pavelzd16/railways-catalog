export const extensions = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.dwg,.dxf'
const mb = 1024 * 1024

export function fileIssue(files: File[], file: File) {
  if (!extensions.split(',').includes(file.name.slice(file.name.lastIndexOf('.')).toLowerCase())) return 'Неподдерживаемый формат'
  if (!file.size) return 'Пустой файл'
  if (files.some(other => other.name === file.name && other.size === file.size)) return 'Файл уже добавлен'
  if (files.length >= 5) return 'Можно добавить до пяти файлов'
  if (files.reduce((total, f) => total + f.size, file.size) > 25 * mb) return 'Общий объём больше 25 МБ'
  return ''
}

export function needsMail(files: File[]) {
  return files.length > 1 || files.some(file => !/\.(pdf|docx?|xlsx?)$/i.test(file.name) || file.size > 10 * mb)
}

export async function saveOrder(text: string, files: File[]) {
  const request = '\ufeff' + text.replace(/\r?\n/g, '\r\n')
  let blob: Blob
  if (files.length) {
    const { zipSync } = await import('fflate')
    const parts: Record<string, Uint8Array> = { 'Заявка.txt': new TextEncoder().encode(request) }
    for (const [i, file] of files.entries()) {
      const safe = file.name.replace(/[^\p{L}\d ()._-]/gu, '_').replace(/\.{2,}/g, '_')
      parts['Вложения/' + (i + 1) + '_' + safe] = new Uint8Array(await file.arrayBuffer())
    }
    blob = new Blob([new Uint8Array(zipSync(parts, { level: 0 }))], { type: 'application/zip' })
  } else blob = new Blob([request], { type: 'text/plain;charset=utf-8' })
  const link = document.createElement('a')
  link.download = 'ПроРельс-заявка.' + (files.length ? 'zip' : 'txt')
  link.href = URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 40000)
}
