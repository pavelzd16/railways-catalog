// После сборки GLB запустите node scripts/drawing-previews.mjs.
// Один контекст WebGL на всю библиотеку. В списке на сайте нужны только WebP.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { drawings } from '../src/entities/drawings/data.ts'
import { hasModel } from '../src/entities/drawings/library.ts'

const target = 'public/drawings/views/'
await mkdir(target, {recursive:true})
const browser = await chromium.launch({ channel:'chrome', headless:true })
try {
  const page = await browser.newPage()
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({ contentType:'text/html', body:
      '<script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script>' })
    if (!/^\/(build|examples\/jsm)\/[a-zA-Z0-9._/-]+\.js$/.test(path) || path.includes('..')) return route.abort()
    return route.fulfill({ body: await readFile('node_modules/three'+path),contentType:'text/javascript' })
  })
  await page.goto('http://preview.local/')
  await page.evaluate(async () => {
    const T = await import('three')
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js')
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=.92
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    const scene=new T.Scene()
    const room=new RoomEnvironment()
    const env=new T.PMREMGenerator(renderer).fromScene(room,.025)
    scene.environment=env.texture
    scene.environmentIntensity=.86
    const light=new T.DirectionalLight(0xfff1de,3.05)
    light.position.set(-2,4,3)
    light.castShadow=true
    light.shadow.mapSize.set(1536,1536)
    Object.assign(light.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:1,far:10})
    light.shadow.normalBias=.0016
    light.shadow.bias=-.00015
    const edge=new T.DirectionalLight(0xc9e3ff,3.7)
    edge.position.set(1,3,-4)
    scene.add(light,edge,new T.HemisphereLight(0xffffff,0x75849b,.4))
    const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
    const loader=new GLTFLoader()
    window.renderView=async ({bytes,id,hero})=>{
      const array=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))
      const {scene:model}=await loader.parseAsync(array.buffer,'')
      const w=hero?1240:544, h=hero?860:336
      renderer.setSize(w,h)
      model.traverse(o=>{
        if (o.isMesh) {
          o.castShadow=true
          o.receiveShadow=true
        }
        if (hero && o.userData.explode) o.position.addScaledVector(new T.Vector3().fromArray(o.userData.explode),.48)
      })
      const root=new T.Group()
      root.add(model)
      const bounds=new T.Box3().setFromObject(model)
      const scale=1.6/bounds.getSize(new T.Vector3()).length()
      root.scale.setScalar(scale)
      root.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale)
      scene.add(root)
      const direction=id.startsWith('uzel-') ? [.95,.92,1.58] :
        id.startsWith('podkladka-') ? [1.12,1.3,1.5] :
        id.startsWith('rels-') ? [1.46,.8,1.38] :
        id.startsWith('gaika-') ? [1.18,1.3,1.56] : [.88,.65,1.65]
      camera.position.fromArray(direction).setLength(4)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      root.updateMatrixWorld()
      const box=new T.Box3(),pt=new T.Vector3()
      root.traverse(o=>{
        if (!o.isMesh) return
        const matrix=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
        const coords=o.geometry.attributes.position
        for(let i=0;i<coords.count;i++) box.expandByPoint(pt.fromBufferAttribute(coords,i).applyMatrix4(matrix))
      })
      const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
      const half=Math.max(size.y,size.x*h/w)*(hero?.52:.55)
      camera.top=center.y+half
      camera.bottom=center.y-half
      camera.left=center.x-half*w/h
      camera.right=center.x+half*w/h
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
      const output=renderer.domElement.toDataURL('image/webp',hero?.96:.91)
      scene.remove(root)
      root.traverse(o=>{
        if (!o.isMesh) return
        o.geometry.dispose()
        for (const mat of [o.material].flat()) mat.dispose()
      })
      return output.split(',')[1]
    }
  })
  const ids = drawings.filter(hasModel).flatMap(d=>d.family?[d.slug]:d.sheets.map(s=>s.id))
  for (const id of ids) {
    if (process.argv.length>2 && !process.argv.includes(id)) continue
    const bytes=(await readFile('public/drawings/'+id+'.glb')).toString('base64')
    for(const hero of id==='uzel-kb65'?[false,true]:[false]) {
      const encoded=await page.evaluate(opts=>window.renderView(opts),{bytes,id,hero})
      await writeFile(target+(hero?'hero':id)+'.webp',Buffer.from(encoded,'base64'))
    }
  }
} finally {
  await browser.close()
}
