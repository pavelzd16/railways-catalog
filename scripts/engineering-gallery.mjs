// node scripts/engineering-gallery.mjs [id ...]. Локальная отрисовка исходных GLB и сцен без запущенного сайта.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { chromium } from '@playwright/test'
import { drawings } from '../src/entities/drawings/data.ts'
import { mainSizes } from '../src/entities/drawings/explore.ts'
import { hasModel } from '../src/entities/drawings/library.ts'
import { assemblies, picture, variantName } from '../src/features/connections/guide.ts'

const specs = drawings.filter(hasModel).flatMap(d => (d.family ? d.sheets.slice(0,1) : d.sheets).map(s => ({
  id:s.id, name:d.kind + ' ' + d.code + (s.id === d.slug ? '' : ' · ' + s.label),
  profile:!!d.family, kit:!!d.parts, sizes:mainSizes(d,s),
  views:d.parts ? ['iso','side','parts'] : ['iso','side'],
})))
for (const c of assemblies) specs.push({
  id:c.id, name:c.kind === 'clip' ? c.rail + ' · ' + c.clip.code + (c.withPad ? ' · с прокладкой' : ' · без прокладки')
    : c.kind === 'plates' ? c.rail + ' · ' + variantName(c) : c.title,
  scene:c, views:['assembly','parts'],
})
await mkdir('public/drawings/gallery',{recursive:true})
const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']})
try {
  const page = await browser.newPage()
  await page.route('**/*',async route=>{
    const p = new URL(route.request().url()).pathname
    if (p === '/') return route.fulfill({ contentType:'text/html',body:
      '<script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script>' })
    if (!/^\/(build|examples\/jsm|src|drawings)\/[a-zA-Z0-9._/-]+\.(js|ts|svg|glb)$/.test(p) || p.includes('..')) return route.abort()
    const base = p.startsWith('/src/') ? '.' : p.startsWith('/drawings/') ? 'public' : 'node_modules/three'
    const bytes=await readFile(base+p)
    return route.fulfill({body:p.endsWith('.ts') ? stripTypeScriptTypes(bytes.toString()) : bytes, contentType:'text/javascript'})
  })
  await page.goto('http://gallery.local/')
  await page.evaluate(async ()=>{
    const T = await import('three')
    const {RoomEnvironment} = await import('three/addons/environments/RoomEnvironment.js')
    const {buildConnection} = await import('/src/features/connections/build.ts')
    const {loadGlb} = await import('/src/entities/drawings/model-scene.ts')
    const renderer = new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=.94
    const scene=new T.Scene()
    scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.025).texture
    scene.environmentIntensity=.85
    const key=new T.DirectionalLight(0xfff4e3,2.7), rim=new T.DirectionalLight(0xc9e3ff,3.4)
    key.position.set(-2,4,3)
    rim.position.set(1,3,-4)
    scene.add(key,rim,new T.HemisphereLight(0xffffff,0x75849b,.4))
    const url=(id,ext)=>'/drawings/'+id+'.'+ext
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
    canvas.width=1200
    canvas.height=800
    window.renderGallery=async spec=>{
      const signal=new AbortController().signal
      const root=spec.scene ? await buildConnection(spec.scene,signal,url) : await loadGlb(url(spec.id,'glb'),signal)
      scene.add(root)
      const result={}
      for(const view of spec.views) {
        const side=view==='side', parts=view==='parts'
        const w=side?795:1120,h=606
        renderer.setSize(w,h)
        if(parts) root.traverse(o=>{
          if(o.userData.explode) o.position.addScaledVector(new T.Vector3().fromArray(o.userData.explode),spec.scene ? 1 : .86)
        })
        const camera=new T.OrthographicCamera(-1,1,1,-1,.001,80)
        const direction=side ? [0,0,1] : view==='iso' ? [1,1,1] :
          spec.scene?.kind==='joint' ? [.7,.84,1.52] : spec.id.startsWith('podkladka-') ? [1.12,1.45,1.6] : [1.36,1.05,1.55]
        camera.position.fromArray(direction).setLength(6)
        camera.lookAt(0,0,0)
        camera.updateMatrixWorld()
        root.updateMatrixWorld()
        const box=new T.Box3(),pt=new T.Vector3()
        root.traverse(o=>{
          if(!o.isMesh) return
          const matrix=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
          const pos=o.geometry.attributes.position
          for(let i=0;i<pos.count;i++) box.expandByPoint(pt.fromBufferAttribute(pos,i).applyMatrix4(matrix))
        })
        const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
        const half=Math.max(size.y,size.x*h/w)*.535
        camera.top=center.y+half
        camera.bottom=center.y-half
        camera.left=center.x-half*w/h
        camera.right=center.x+half*w/h
        camera.updateProjectionMatrix()
        renderer.render(scene,camera)
        const bg=ctx.createLinearGradient(0,0,1200,800)
        bg.addColorStop(0,'#fff')
        bg.addColorStop(1,'#e6eff6')
        ctx.fillStyle=bg
        ctx.fillRect(0,0,1200,800)
        ctx.fillStyle='#15364b'
        ctx.font='bold 34px Arial'
        ctx.fillText(spec.name,46,57,1090)
        ctx.fillStyle='#ff691d'
        ctx.fillRect(46,80,92,6)
        ctx.drawImage(renderer.domElement,40,99)
        if(side && spec.sizes) {
          ctx.fillStyle='#1c4057'
          ctx.font='bold 24px Arial'
          ctx.fillText(spec.sizes.rail ? spec.sizes.rail+' · мм' : 'Размеры, мм',856,184)
          spec.sizes.rows.slice(0,4).forEach(([name,val],i)=>{
            ctx.font='24px Arial'
            ctx.fillStyle='#486577'
            ctx.fillText(name,856,239+113*i,302)
            ctx.font='bold 36px Arial'
            ctx.fillStyle='#163449'
            ctx.fillText(val,856,284+113*i,302)
          })
        }
        ctx.font='26px Arial'
        ctx.fillStyle='#38556b'
        ctx.fillText(parts?'В разобранном виде':side?(spec.profile?'Поперечное сечение':'Вид сбоку'):spec.scene?'Узел в сборе':'Изометрия',46,753)
        ctx.font='bold 38px Arial'
        ctx.fillStyle='#ff691d'
        ctx.fillText('#Про',950,757)
        ctx.fillStyle='#183045'
        ctx.fillText('Рельс',950+ctx.measureText('#Про').width,757)
        result[view]=canvas.toDataURL('image/webp',.94).split(',')[1]
      }
      scene.remove(root)
      root.traverse(o=>{ if(o.isMesh){o.geometry.dispose();for(const m of [o.material].flat())m.dispose()} })
      return result
    }
  })
  let count=0
  for (const spec of specs) {
    if(process.argv.length>2 && !process.argv.includes(spec.id)) continue
    if(process.env.DRAWINGS_ONLY && spec.scene) continue
    const results=await page.evaluate(opts=>window.renderGallery(opts),spec)
    for(const [view,encoded] of Object.entries(results)) {
      await writeFile('public'+picture(spec.id,view),Buffer.from(encoded,'base64'))
      count++
    }
  }
  console.log(count+' WebP')
}finally{await browser.close()}
