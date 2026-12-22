// node scripts/atlas/hex-bolts.mjs
import { chromium } from 'playwright'
import { buildSync } from 'esbuild'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { hexBolts } from '../../src/entities/drawings/hexBolts.ts'
import { jointBolts } from '../../src/entities/drawings/jointBolts.ts'
import { pair, hexNut } from './fastener-pair.mjs'
import { boltGeometry, exportBolt } from './bolt-model.mjs'

const angles = [
  [42,32],[-137,35],[27,38],[146,26],[-45,36],[40,26],
  [-143,42],[148,40],[-31,27],[47,34],[-147,30],[135,39],
  [36,36],[-143,31],[-42,38],[143,29],[32,30],[-41,28],[20,35],
]
// Размеры, не подтверждённые в карточках одиночных болтов, только для иллюстрации формы.
const items = [...hexBolts,...jointBolts.map(item => {
  const approx = item.d===16 ? jointBolts[2] : jointBolts[0]
  return { ...approx,...item,kit:!!item.b,s:item.d===16?24:item.d===24?36:41 }
}),...pair]
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--allow-file-access-from-files']})
try {
  const page = await browser.newPage()
  page.on('pageerror',console.error)
  page.on('console',m=>{ if(m.type()==='error')console.error(m.text()) })
  await page.goto(pathToFileURL('public/fonts/inter/').href)
  await page.addStyleTag({content:['latin','cyrillic'].map(name =>
    '@font-face{font-family:Inter;font-weight:100 900;src:url("inter-'+name+'-standard-normal.woff2");'+
    (name==='cyrillic'?'unicode-range:U+0400-045F;':'')+'}').join('')})
  await page.addScriptTag({content:buildSync({entryPoints:['scripts/atlas/bolt-cover.mjs'],bundle:true,format:'iife',write:false}).outputFiles[0].text})
  for (const [i,p] of items.entries()) {
    const {drawing:{sku,slug,code}} = p
    if(process.argv[2] && (process.argv[2]==='pair' ? !p.caption : process.argv[2]==='joint' ? !p.D : sku!==process.argv[2]))continue
    const g = p.nut ? hexNut() : boltGeometry(p)
    await writeFile('public/drawings/'+slug+'.glb',await exportBolt(g,code))
    const result = await page.evaluate(data=>window.renderBolt(data),{
      position:Array.from(g.attributes.position.array),normal:Array.from(g.attributes.normal.array),
      index:Array.from(g.index.array),p,angle:angles[i],
    })
    for(const [j,url] of result.entries())await writeFile('public/rail-covers/'+(j?'small/':'')+sku+'.webp',Buffer.from(url.split(',')[1],'base64'))
    console.log(sku)
  }
} finally { await browser.close() }
