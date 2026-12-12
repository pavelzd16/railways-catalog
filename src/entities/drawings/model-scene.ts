import {
  ACESFilmicToneMapping, Box3, Color, DirectionalLight, Group, HemisphereLight,
  Mesh, type Object3D, OrthographicCamera, PMREMGenerator, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export type Angle = 'iso' | 'front' | 'top' | 'side'

export async function mountScene(host: HTMLElement, src: string, signal: AbortSignal, pick: (id: string) => void) {
  const data = await fetch(src, { signal })
  if (!data.ok) throw Error('GLB ' + data.status)
  const { scene: model } = await new GLTFLoader().parseAsync(await data.arrayBuffer(), '')
  signal.throwIfAborted()
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  const scene = new Scene()
  const room = new RoomEnvironment()
  const gen = new PMREMGenerator(renderer)
  const env = gen.fromScene(room, .04)
  room.dispose()
  gen.dispose()
  scene.environment = env.texture
  const key = new DirectionalLight(0xfff7f0, 2.1)
  key.position.set(3, 5, 2)
  const rim = new DirectionalLight(0xe4f5ff, 2.5)
  rim.position.set(-2, 2, -3)
  scene.add(key, rim, new HemisphereLight(0xf4f8ff, 0x85909c, .8))
  const root = new Group()
  root.add(model)
  scene.add(root)
  const bounds = new Box3().setFromObject(model)
  root.position.copy(bounds.getCenter(new Vector3())).negate()
  const radius = bounds.getSize(new Vector3()).length() / 2
  const camera = new OrthographicCamera(-1, 1, 1, -1, .001, radius * 20)
  const canvas = renderer.domElement
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = .56
  controls.maxZoom = 6
  controls.autoRotateSpeed = 1.35
  controls.zoomSpeed = .72
  const draw = () => renderer.render(scene, camera)
  controls.addEventListener('change', draw)
  let frame = 0
  let last = 0
  function loop(now: number) {
    if (last) controls.update(Math.min(.05, (now - last) / 1000))
    last = now
    frame = requestAnimationFrame(loop)
  }
  function spin(value: boolean) {
    cancelAnimationFrame(frame)
    controls.autoRotate = value
    last = 0
    if (value) frame = requestAnimationFrame(loop)
  }
  const axes = { iso: [1.3, .83, 1.35], front: [0, 0, 1], side: [1, 0, 0], top: [0, 1, .00001] }
  const parts: { node: Object3D; initial: Vector3; delta: Vector3; id: string }[] = []
  model.traverse(node => {
    if (node.userData.part) {
      parts.push({ node, initial: node.position.clone(), delta: new Vector3().fromArray(node.userData.explode), id: node.userData.part })
    }
  })
  if (parts.length) axes.iso = [.77, .87, 1.52]
  let angle: Angle = 'iso'
  let widthPx = 0, heightPx = 0
  function fit() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight)
    const aspect = w / h
    if (w !== widthPx || h !== heightPx) {
      renderer.setSize(w, h, false)
      widthPx = w
      heightPx = h
    }
    const box = new Box3().setFromObject(root)
    const size = box.getSize(new Vector3())
    const width = angle === 'front' ? size.x : angle === 'side' ? size.z : angle === 'top' ? size.x : size.length()
    const height = angle === 'top' ? size.z : angle === 'iso' ? size.length() * .81 : size.y
    const scale = Math.max(width / aspect, height) * (angle === 'iso' ? .61 : .69)
    camera.left = -scale * aspect
    camera.right = -camera.left
    camera.top = scale
    camera.bottom = -scale
    camera.updateProjectionMatrix()
    draw()
  }
  function view(next: Angle) {
    angle = next
    camera.position.fromArray(axes[next]).setLength(radius * 6)
    camera.zoom = 1
    controls.update()
    fit()
  }
  function explode(fraction: number) {
    const spread = fraction
    parts.forEach(({ node, initial, delta }) => node.position.copy(initial).addScaledVector(delta, spread))
    root.position.set(0, 0, 0)
    root.position.copy(new Box3().setFromObject(root).getCenter(new Vector3())).negate()
    fit()
  }
  function highlight(id: string) {
    parts.forEach(({ node, id: name }) => node.traverse(obj => {
      if (!(obj instanceof Mesh)) return
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const mat of mats) mat.emissive.copy(new Color(name === id ? 0x9a3907 : 0))
    }))
    draw()
  }
  // Нельзя изменять общий материал сразу во всех группах скрепления.
  for (const { node } of parts) node.traverse(obj => {
    if (obj instanceof Mesh) obj.material = Array.isArray(obj.material) ? obj.material.map(m => m.clone()) : obj.material.clone()
  })
  const down = new Vector2()
  function start(e: PointerEvent) { down.set(e.clientX, e.clientY) }
  function end(e: PointerEvent) {
    if (!parts.length || down.distanceTo(new Vector2(e.clientX, e.clientY)) > 5) return
    const rect = canvas.getBoundingClientRect()
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2(2 * (e.clientX - rect.x) / rect.width - 1, 1 - 2 * (e.clientY - rect.y) / rect.height), camera)
    const hit = ray.intersectObject(model)[0]
    let id = ''
    hit?.object.traverseAncestors(parent => { if (parent.userData.part) id = parent.userData.part })
    pick(id)
  }
  canvas.addEventListener('pointerdown', start)
  canvas.addEventListener('pointerup', end)
  host.appendChild(canvas)
  view('iso')
  const observer = new ResizeObserver(fit)
  observer.observe(host)
  function dispose() {
    spin(false)
    observer.disconnect()
    canvas.removeEventListener('pointerdown', start)
    canvas.removeEventListener('pointerup', end)
    controls.dispose()
    env.dispose()
    model.traverse(obj => {
      if (!(obj instanceof Mesh)) return
      obj.geometry.dispose()
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) m.dispose()
    })
    renderer.dispose()
    canvas.remove()
  }
  signal.addEventListener('abort', dispose, { once: true })
  return {
    view, spin, explode, highlight,
    zoom(factor: number) {
      camera.zoom = Math.max(controls.minZoom, Math.min(controls.maxZoom, camera.zoom * factor))
      camera.updateProjectionMatrix()
      draw()
    },
  }
}
