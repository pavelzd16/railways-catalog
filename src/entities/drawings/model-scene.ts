import {
  ACESFilmicToneMapping, Box3, Color, DirectionalLight, Group, HemisphereLight,
  Mesh, type Object3D, OrthographicCamera, PCFSoftShadowMap, PMREMGenerator, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export type Angle = 'iso' | 'front' | 'top' | 'side'
export type Projection = { scale: number; cx: number; cy: number }

export async function mountScene(host: HTMLElement, src: string, signal: AbortSignal, pick: (id: string) => void,
  project: (projection: Projection | null) => void) {
  const data = await fetch(src, { signal })
  if (!data.ok) throw Error('GLB ' + data.status)
  const { scene: model } = await new GLTFLoader().parseAsync(await data.arrayBuffer(), '')
  signal.throwIfAborted()
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = .96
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
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  const extent = radius * 1.65
  Object.assign(key.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 4, far: 9 })
  key.shadow.normalBias = radius * .002
  key.shadow.bias = -.00004
  model.traverse(o => {
    if (o instanceof Mesh) o.castShadow = o.receiveShadow = true
  })
  const camera = new OrthographicCamera(-1, 1, 1, -1, .001, radius * 20)
  const canvas = renderer.domElement
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = .56
  controls.maxZoom = 6
  controls.autoRotateSpeed = 1.35
  controls.zoomSpeed = .72
  let measuring = false
  const draw = () => {
    renderer.render(scene, camera)
    if (measuring) {
      const origin = root.position.clone().project(camera)
      project({ cx: (1 + origin.x) * host.clientWidth / 2, cy: (1 - origin.y) * host.clientHeight / 2,
        scale: host.clientHeight * camera.zoom / (camera.top - camera.bottom) / 1000 })
    }
  }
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
    const scale = measuring ? Math.max(width / Math.max(100, w - 136), height / Math.max(100,h - 198)) * h / 2
      : Math.max(width / aspect, height) * (angle === 'iso' ? .61 : .69)
    camera.left = -scale * aspect
    camera.right = -camera.left
    camera.top = scale
    camera.bottom = -scale
    camera.updateProjectionMatrix()
    draw()
  }
  function view(next: Angle, measure = false) {
    measuring = measure
    controls.enableZoom = !measure
    if (!measure) project(null)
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
    renderer.shadowMap.needsUpdate = true
    fit()
  }
  function highlight(id: string, alone: boolean) {
    parts.forEach(({ node, id: name }) => {
      node.visible = !alone || !id || id === name
      const shade = new Color(name === id && !alone ? 0xd64d08 : 0)
      node.traverse(obj => {
        if (!(obj instanceof Mesh)) return
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const mat of mats) mat.emissive.copy(shade)
      })
    })
    renderer.shadowMap.needsUpdate = true
    draw()
  }
  // Нельзя изменять общий материал сразу во всех группах скрепления.
  for (const { node } of parts) node.traverse(obj => {
    if (obj instanceof Mesh) obj.material = Array.isArray(obj.material) ? obj.material.map(m => m.clone()) : obj.material.clone()
  })
  const down = new Vector2()
  function unmeasure() {
    if (!measuring) return
    controls.enableZoom = true
    measuring = false
    project(null)
  }
  function start(e: PointerEvent) {
    down.set(e.clientX, e.clientY)
    unmeasure()
  }
  function end(e: PointerEvent) {
    if (!parts.length || down.distanceTo(new Vector2(e.clientX, e.clientY)) > 5) return
    const rect = canvas.getBoundingClientRect()
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2(2 * (e.clientX - rect.x) / rect.width - 1, 1 - 2 * (e.clientY - rect.y) / rect.height), camera)
    const hit = ray.intersectObjects(parts.filter(p => p.node.visible).map(p => p.node), true)[0]
    let id = ''
    hit?.object.traverseAncestors(parent => { if (parent.userData.part) id = parent.userData.part })
    pick(id)
  }
  canvas.addEventListener('pointerdown', start)
  canvas.addEventListener('pointerup', end)
  host.appendChild(canvas)
  renderer.shadowMap.needsUpdate = true
  view('iso')
  const observer = new ResizeObserver(fit)
  observer.observe(host)
  function dispose() {
    spin(false)
    observer.disconnect()
    canvas.removeEventListener('pointerdown', start)
    canvas.removeEventListener('pointerup', end)
    controls.dispose()
    key.shadow.dispose()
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
    turn(dx: number, dy: number) {
      unmeasure()
      const pos = camera.position
      const azimuth = Math.atan2(pos.x, pos.z) + dx
      const polar = Math.max(.005, Math.min(Math.PI-.005, controls.getPolarAngle()+dy))
      pos.setFromSphericalCoords(pos.length(),polar,azimuth)
      controls.update()
    },
    capture() {
      renderer.render(scene, camera)
      return canvas
    },
    zoom(factor: number) {
      unmeasure()
      camera.zoom = Math.max(controls.minZoom, Math.min(controls.maxZoom, camera.zoom * factor))
      camera.updateProjectionMatrix()
      draw()
    },
  }
}
