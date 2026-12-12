// Запуск из корня проекта после обновления исходных SVG. В CI нужен только готовый public.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { drawings } from '../src/entities/drawings/data.ts'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  await page.route('**/*', route => route.abort())
  for (const drawing of drawings) {
    if (process.argv.includes('--international') && !drawing.series) continue
    for (const sheet of drawing.sheets) {
      const base = 'public/drawings/' + sheet.id
      const svg = await readFile(base + '.svg', 'utf8')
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
        ${image}<footer><span>Справочная схема. Размеры в мм, допуски не показаны.</span><span>${!drawing.series && image.includes('≈') ? '≈ Расчёт по геометрии профиля' : ''}</span><b>${drawing.standard}</b></footer>`)
        await page.pdf({ path: file + '.pdf', printBackground: true, preferCSSPageSize: true })
      }
    }
  }
} finally {
  await browser.close()
}
