// node scripts/engineering-sitemap.mjs ../railways-catalog-api [--check]
import { readFile,writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { drawings } from '../src/entities/drawings/data.ts'
import { drawingPath, libraryPath, comparePath } from '../src/entities/drawings/library.ts'
import { atlasPath,fastenings } from '../src/features/fastenings/registry.ts'
import { guidePath,guides } from '../src/features/connections/guide.ts'
import { archive, newsPath, newsUrl } from '../src/entities/news/archive.ts'
import { productionPath, directions, productionUrl } from '../src/entities/production/directions.ts'
import { guides as services, localService } from '../src/entities/service/model/guide.ts'
import { R65_PATH } from '../src/shared/lib/r65-offers.ts'
import { catalogPath,productPath,isKnownPath } from '../src/shared/seo/route-data.ts'
import category from '../src/pages/catalog/model/crane-reference-category.json' with {type:'json'}
import products from '../src/pages/catalog/model/crane-reference-products.json' with {type:'json'}

export const paths = [
  '/postavki', '/prays', R65_PATH,
  productionPath, ...directions.map(productionUrl),
  newsPath, ...archive.map(newsUrl),
  ...services.filter(s => localService(s.slug)).map(s => '/services/' + s.slug),
  libraryPath,comparePath,...drawings.map(drawingPath),...fastenings.map(atlasPath),
  guidePath,...guides.map(g=>g.path),catalogPath(category.slug),
  ...category.subcategories.map(s=>catalogPath(category.slug,s.slug)),...products.map(productPath),
]
if (import.meta.main) {
  if (!process.argv[2]) throw Error('Укажите каталог API')
  if(new Set(paths).size!==paths.length || paths.some(p=>!isKnownPath(p) || !/^\/[a-z0-9/-]+$/.test(p))) throw Error('Проверьте адреса')
  const target=join(process.argv[2],'src/seo/engineering-paths.ts')
  const ts='// Автогенерация из каталога. Обновить командой node scripts/engineering-sitemap.mjs <каталог API>\n'+
    'export const engineeringPaths: string[] = [\n'+paths.map(p=>"  '"+p+"',").join('\n')+'\n];\n'
  if(process.argv.includes('--check')) {
    if((await readFile(target,'utf8')).replaceAll('\r\n','\n')!==ts) throw Error('Обновите карту сайта в API')
  } else await writeFile(target,ts)
  console.log(paths.length+' URL')
}
