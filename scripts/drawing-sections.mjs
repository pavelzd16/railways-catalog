// Силуэты с общими осями для сравнения. Координаты в миллиметрах.
// Начало на середине подошвы, высота положительна вверх.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { profiles, measurement } from '../src/entities/drawings/library.ts'
import { specialSpecs } from '../src/entities/drawings/special.ts'
import { railPoints, shapeFor } from './special-section.mjs'
const target = 'public/drawings/views/'
await mkdir(target, {recursive:true})
for (const d of profiles) {
  const b = Number(measurement(d,'Ширина подошвы').replace(',', '.'))
  const h = Number(measurement(d,'Высота рельса').replace(',', '.'))
  const spec = specialSpecs.find(p=>p.code===d.code)
  const outline = spec ? await shapeFor(spec) : railPoints(await readFile('public/drawings/'+d.slug+'.svg','utf8'), h, b)
  const path = outline.map(([x,y])=>+(x-b/2).toFixed(3)+','+(-y.toFixed(3))).join('L')
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-180 -300 360 300"><title>'+d.code+
    '</title><path d="M'+path+'Z" fill="#fff"/></svg>\n'
  await writeFile(target+d.slug+'-section.svg',svg)
}
