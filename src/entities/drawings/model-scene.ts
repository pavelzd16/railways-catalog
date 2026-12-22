import {
  ACESFilmicToneMapping, Box3, Color, DirectionalLight, Group, HemisphereLight,
  Mesh, type Object3D, OrthographicCamera, PCFSoftShadowMap, PMREMGenerator, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export type Angle = 'iso' | 'front' | 'top' | 'side'
export type Point = { x: number; y: number }
export type Projection = {
  minZ: number
  maxZ: number
  width: number
  height: number
  zoomY: number
  point: (x: number, y: number, z: number) => Point
}

export type ModelSource = string | ((signal: AbortSignal) => Promise<Group>)

export async function loadGlb(src: string, signal: AbortSignal) {
  const data = await fetch(src, { signal })
  if (!data.ok) throw Error('GLB ' + data.status)
  return (await new GLTFLoader().parseAsync(await data.arrayBuffer(), '')).scene
}

export async function mountScene(host: HTMLElement, src: ModelSource, signal: AbortSignal, pick: (id: string) => void,
  project?: (projection: Projection) => void) {
  const model = await (typeof src === 'string' ? loadGlb(src, signal) : src(signal))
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
  const modelSize = bounds.getSize(new Vector3())
  const radius = modelSize.length() / 2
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
  let angle: Angle = 'iso'
  let widthPx = 0, heightPx = 0
  const narrow = window.matchMedia('(max-width: 560px)')
  let baseScale = 0
  function rulerScale() {
    // Габарит видимой проекции. При повороте оставляем поля под выноски,
    // сохраняя заданное пользователем приближение камеры.
    camera.updateMatrixWorld()
    const m = camera.matrixWorldInverse.elements
    const extent = (i: number) => Math.abs(m[i]) * modelSize.x + Math.abs(m[i+4]) * modelSize.y + Math.abs(m[i+8]) * modelSize.z
    return Math.max(extent(0) / Math.max(100, widthPx - 112), extent(1) / Math.max(100, heightPx - 164)) * heightPx / 2
  }
  // В разнесённом виде рассчитываем рамку по видимым деталям, чтобы
  // свободные углы общего габарита не уменьшали модель при повороте.
  const connection = typeof src === 'function'
  const boxes: Box3[] = []
  const screen = new Box3(), projected = new Box3(), centre = new Vector3()
  function frameConnection() {
    camera.updateMatrixWorld()
    screen.makeEmpty()
    for (const box of boxes) screen.union(projected.copy(box).applyMatrix4(camera.matrixWorldInverse))
    screen.getCenter(centre)
    const w = Math.max(100, widthPx - (narrow.matches ? 40 : 124))
    const h = Math.max(100, heightPx - 146)
    return Math.max((screen.max.x - screen.min.x) / w, (screen.max.y - screen.min.y) / h) * heightPx / 2
  }
  const draw = () => {
    if (!heightPx) return
    const scale = boxes.length ? frameConnection() : project ? Math.max(baseScale, rulerScale()) : baseScale
    const offset = project ? 40 * scale / heightPx : 0
    const halfWidth = scale * widthPx / heightPx
    camera.left = centre.x - halfWidth
    camera.right = centre.x + halfWidth
    camera.top = centre.y + scale - offset
    camera.bottom = centre.y - scale - offset
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (!project) return
    const matrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)
    const origin = root.position.clone()
    const width = widthPx, height = heightPx
    project({
      width, height, minZ: bounds.min.z * 1000, maxZ: bounds.max.z * 1000,
      zoomY: height * (narrow.matches ? .32 : .5),
      point(x, y, z) {
        const pos = new Vector3(x, y, z).multiplyScalar(.001).add(origin).applyMatrix4(matrix)
        return { x: (1 + pos.x) * width / 2, y: (1 - pos.y) * height / 2 }
      },
    })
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
  if (model.userData.profileView) axes.iso = model.userData.profileView
  if (model.userData.joint) axes.iso = [.86, .82, 1.6]
  function fit() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight)
    const aspect = w / h
    if (w !== widthPx || h !== heightPx) {
      renderer.setSize(w, h, false)
      widthPx = w
      heightPx = h
    }
    if (connection) {
      boxes.length = 0
      root.updateMatrixWorld(true)
      for (const { node } of parts) {
        if (node.visible) boxes.push(new Box3().setFromObject(node))
      }
    } else if (project) baseScale = rulerScale()
    else {
      const size = new Box3().setFromObject(root).getSize(new Vector3())
      const iso = angle === 'iso'
      const width = iso ? size.length() : angle === 'side' ? size.z : size.x
      const height = iso ? size.length() * .81 : angle === 'top' ? size.z : size.y
      baseScale = Math.max(width / aspect, height) * (iso ? .61 : .69)
    }
    draw()
  }
  function view(next: Angle) {
    camera.position.fromArray(axes[next]).setLength(radius * 6)
    camera.zoom = 1
    controls.update()
    angle = next
    fit()
  }
  function explode(fraction: number) {
    parts.forEach(({ node, initial, delta }) => {
      const [start, end] = node.userData.range ?? [0, 1]
      const progress = Math.max(0, Math.min(1, (fraction-start)/(end-start)))
      node.position.copy(initial).addScaledVector(delta, progress)
      // Поворот гайки связан с перемещением по резьбе, включая ручную прокрутку назад.
      if (node.userData.turns) node.rotation.x = progress * node.userData.turns * 2 * Math.PI
      // Из пазов деталь сначала выходит по одной оси, затем отводится в сторону.
      const { liftFirst, slideFirst } = node.userData
      if (liftFirst) node.position.x = initial.x + delta.x * Math.max(0, (progress-liftFirst)/(1-liftFirst))
      if (slideFirst) {
        node.position.x = initial.x + delta.x * Math.min(1, progress/slideFirst)
        node.position.y = initial.y + delta.y * Math.max(0, (progress-slideFirst)/(1-slideFirst))
      }
    })
    root.position.set(0, 0, 0)
    root.position.copy(new Box3().setFromObject(root).getCenter(new Vector3())).negate()
    renderer.shadowMap.needsUpdate = true
    fit()
  }
  function highlight(id: string, alone: boolean) {
    let shown = false
    parts.forEach(({ node, id: name }) => {
      // Для одинакового крепежа в режиме осмотра хватает одного экземпляра.
      node.visible = !alone || !id || (id === name && !(node.userData.single && shown))
      if (node.visible) shown = true
      const active = name === id && !alone
      const shade = new Color(active ? connection ? 0x9f3c03 : 0xd64d08 : 0)
      node.traverse(obj => {
        if (!(obj instanceof Mesh)) return
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const mat of mats) {
          mat.emissive.copy(shade)
          if (connection) mat.color.copy(active ? accent : mat.userData.baseColor)
        }
      })
    })
    renderer.shadowMap.needsUpdate = true
    if (connection) fit()
    else draw()
  }
  // Нельзя изменять общий материал сразу во всех группах скрепления.
  const accent = new Color(0xf47918)
  for (const { node } of parts) node.traverse(obj => {
    if (!(obj instanceof Mesh)) return
    obj.material = Array.isArray(obj.material) ? obj.material.map(m => m.clone()) : obj.material.clone()
    if (connection) {
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) mat.userData.baseColor = mat.color.clone()
    }
  })
  const down = new Vector2()
  function start(e: PointerEvent) {
    down.set(e.clientX, e.clientY)
  }
  function end(e: PointerEvent) {
    if (!parts.length || down.distanceTo(new Vector2(e.clientX, e.clientY)) > 5) return
    const rect = canvas.getBoundingClientRect()
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2(2 * (e.clientX - rect.x) / rect.width - 1, 1 - 2 * (e.clientY - rect.y) / rect.height), camera)
    const hit = ray.intersectObjects(parts.filter(p => p.node.visible).map(p => p.node), true)[0]
    let id = hit?.object.userData.part ?? ''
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
      camera.zoom = Math.max(controls.minZoom, Math.min(controls.maxZoom, camera.zoom * factor))
      draw()
    },
  }
}
