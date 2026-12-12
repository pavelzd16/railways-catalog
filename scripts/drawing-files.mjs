// Запуск из корня проекта после обновления исходных SVG. В CI нужен только готовый public.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { drawings } from '../src/entities/drawings/data.ts'
import { assemblyDrawings } from '../src/entities/drawings/assemblies.ts'
import { specialDrawings } from '../src/entities/drawings/special.ts'
import { plateDrawings } from '../src/entities/drawings/plates.ts'

const newSheets = new Set([...specialDrawings, ...plateDrawings, ...assemblyDrawings].map(d => d.slug))

// Фирменный знак и слово берём из векторного логотипа шапки.
// Оставляем только основные контуры, без мелкой строки под названием.
async function drawingLogo(page) {
  const logo = await readFile('public/logo-prorels.svg', 'utf8')
  return page.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
    const paths = [...doc.querySelectorAll('svg > g > path')]
    if (paths.length !== 12) throw Error('Проверьте структуру логотипа ПроРельс')
    return paths.map((path, i) => {
      const shift = i < 8 ? ' transform="translate(0 5)"' : ''
      return '<path fill="' + path.getAttribute('fill') + '"' + shift + ' d="' + path.getAttribute('d') + '"/>'
    }).join('')
  }, logo)
}

function watermark(source, logo) {
  const clean = source.replace(/<g data-layer="watermark"[^>]*>.*?<\/g>\r?\n/g, '')
  const [, width, height] = clean.match(/viewBox="0 0 (\d+) (\d+)"/)
  const scale = (width * .49 / 368.5).toFixed(5)
  const transform = 'translate(' + width / 2 + ' ' + height / 2 + ') rotate(-19) scale(' + scale + ') translate(-184.25 -40.9)'
  const mark = '<g data-layer="watermark" aria-label="#ПроРельс" opacity="0.12" style="mix-blend-mode:multiply" transform="' + transform + '">' + logo + '</g>'
  return clean.replace('</svg>', mark + '\n</svg>')
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  await page.route('**/*', route => route.abort())
  const logo = await drawingLogo(page)
  for (const drawing of drawings) {
    if (process.argv.includes('--new') && !newSheets.has(drawing.slug)) continue
    if (process.argv.includes('--international') && !drawing.series) continue
    for (const sheet of drawing.sheets) {
      const base = 'public/drawings/' + sheet.id
      const source = await readFile(base + '.svg', 'utf8')
      const svg = watermark(source, logo)
      if (svg !== source) await writeFile(base + '.svg', svg)
      if (drawing.family && sheet.id === drawing.slug) {
        const path = svg.match(/<path d="([^"]+)" fill="url\(#sectionFill\)"/)?.[1]
        if (!path) throw Error('Нет контура ' + base)
        const box = await page.evaluate(d => {
          document.body.innerHTML = '<svg><path/></svg>'
          const p = document.querySelector('path')
          p.setAttribute('d', d)
          const b = p.getBBox()
          return [b.x - 6, b.y - 6, b.width + 12, b.height + 12].join(' ')
        }, path)
        await writeFile(base + '-kontur.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '"><path d="' + path + '" fill="#dae7ef" stroke="#173951" stroke-width="8"/></svg>\n')
      }
      const variants = [[base, svg]]
      if (svg.includes('data-layer="holes"')) {
        const welded = svg.replace(/<g data-layer="holes">.*?<\/g>\s*/g, '')
        await writeFile(base + '-svarka.svg', welded)
        variants.push([base + '-svarka', welded])
      }
      for (const [file, image] of variants) {
        await page.setContent(`<!doctype html><meta charset="utf-8"><title>${drawing.heading} · ${sheet.label}</title>
        <style>@page{size:A4 landscape;margin:8mm 11mm}body{margin:0;color:#16344a;font:10pt Arial}
        svg{display:block;width:100%;height:182mm}footer{display:flex;justify-content:space-between;border-top:1px solid #aebcc6;padding-top:2mm}</style>
        ${image}<footer><span>${drawing.parts ? 'Схема для знакомства с деталями. Для монтажа используйте документацию изделия.' : 'Справочная схема. Размеры в мм, допуски не показаны.'}</span><span>${!drawing.series && image.includes('≈') ? '≈ Расчёт по геометрии профиля' : ''}</span><b>${drawing.standard}</b></footer>`)
        await page.pdf({ path: file + '.pdf', printBackground: true, preferCSSPageSize: true })
      }
    }
  }
} finally {
  await browser.close()
}
