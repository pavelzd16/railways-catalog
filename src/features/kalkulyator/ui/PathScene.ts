import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { concreteMaterial, timberMaterials } from '../../../entities/track3d/bearerTextures'
import type { SceneOptions } from './PathViewer'

export function mount(canvas: HTMLCanvasElement, onPick: (index: number) => void, onLoss: () => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-3, 3, 2, -2, 0.05, 60)
  const orbit = new OrbitControls(camera, canvas)
  orbit.minZoom = 0.65
  orbit.maxZoom = 7
  orbit.maxPolarAngle = Math.PI * 0.489
  orbit.screenSpacePanning = true
  orbit.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE }
  const sun = new T.DirectionalLight(0xfff6e5, 2.4)
  sun.position.set(-2, 6, 3)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -4, right: 4, bottom: -4, top: 4, near: 0.1, far: 16 })
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.003
  const rim = new T.DirectionalLight(0xe4efff, 1.2)
  rim.position.set(1, 2, -4)
  const ground = new T.Mesh(new T.PlaneGeometry(24, 24), new T.ShadowMaterial({ opacity: 0.2 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.003
  ground.receiveShadow = true
  scene.add(ground, sun, rim, new T.HemisphereLight(0xf6faff, 0xe9ddd2, 1.7))
  const groups = Array.from({ length: 6 }, (_, i) => {
    const g = new T.Group()
    g.userData.layer = i
    scene.add(g)
    return g
  })
  let meshes: T.Mesh[] = []
  const render = () => renderer.render(scene, camera)
  const reset = () => {
    orbit.target.set(0, 0.4, 0)
    camera.position.set(4.5, 4.1, 6.6)
    camera.zoom = 1
    orbit.update()
    render()
  }
  reset()
  orbit.addEventListener('change', render)
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    const width = Math.max(5.35, (3.48 * w) / h)
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = (width * h) / w / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    render()
  })
  resize.observe(canvas)
  const pointer = new T.Vector2()
  const ray = new T.Raycaster()
  const start = (e: PointerEvent) => pointer.set(e.clientX, e.clientY)
  const end = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 4 || e.button !== 0) return
    const box = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - box.left) * 2) / box.width - 1,
        1 - ((e.clientY - box.top) * 2) / box.height,
      ),
      camera,
    )
    const hit = ray.intersectObjects(meshes, false)[0]
    if (hit) onPick(hit.object.parent!.userData.layer)
  }
  canvas.addEventListener('pointerdown', start)
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('webglcontextlost', onLoss)
  const materials = new Set<T.MeshStandardMaterial>()
  const geometries = new Set<T.BufferGeometry>()
  function clear() {
    groups.forEach((g) => g.clear())
    meshes = []
    geometries.forEach((g) => g.dispose())
    geometries.clear()
    materials.forEach((m) => {
      m.map?.dispose()
      m.dispose()
    })
    materials.clear()
  }
  function draw(o: SceneOptions) {
    clear()
    const { wood, rail, used, count, spacing, holes, spikes } = o
    const steel = (color: number, metalness = 0.35) =>
      new T.MeshStandardMaterial({ color, roughness: 0.48, metalness })
    const bar = steel(used ? 0x85482a : 0x667380)
    const chrome = steel(0xc9d2d7, 0.54)
    const plate = steel(used ? 0x583524 : 0x394751)
    const black = steel(0x242d34, 0.1)
    const amber = steel(used ? 0x774020 : 0xc75c21, 0.19)
    const concrete = concreteMaterial()
    concrete.vertexColors = false
    concrete.color.setScalar(1.3)
    const woodGrain = timberMaterials(0)
    materials.add(concrete)
    woodGrain.forEach((m) => materials.add(m))
    ;[bar, chrome, plate, black, amber].forEach((m) => materials.add(m))
    const shapes = new Map<string, T.BufferGeometry>()
    function shape(key: string, build: () => T.BufferGeometry) {
      if (!shapes.has(key)) shapes.set(key, build())
      return shapes.get(key)!
    }
    const layerMaterials = new Map<string, T.MeshStandardMaterial>()
    function distinct(m: T.MeshStandardMaterial, layer: number) {
      const key = m.uuid + layer
      if (!layerMaterials.has(key)) {
        const copy = m.clone()
        materials.add(copy)
        layerMaterials.set(key, copy)
      }
      return layerMaterials.get(key)!
    }
    function place(
      layer: number,
      g: T.BufferGeometry,
      m: T.MeshStandardMaterial | T.MeshStandardMaterial[],
      x: number,
      y: number,
      z: number,
    ) {
      geometries.add(g)
      const mesh = new T.Mesh(g, Array.isArray(m) ? m : distinct(m, layer))
      mesh.castShadow = mesh.receiveShadow = true
      mesh.position.set(x, y, z)
      groups[layer].add(mesh)
      meshes.push(mesh)
      return mesh
    }
    function box(
      layer: number,
      m: T.MeshStandardMaterial,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      r = 0.003,
    ) {
      return place(
        layer,
        shape([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r)),
        m,
        x,
        y,
        z,
      )
    }
    function nut(layer: number, x: number, y: number, z: number, side = false) {
      const base = place(
        layer,
        shape('washer', () => new T.CylinderGeometry(0.026, 0.026, 0.008, 16)),
        black,
        x,
        y,
        z,
      )
      const head = place(
        layer,
        shape('hex', () => new T.CylinderGeometry(0.021, 0.021, 0.022, 6)),
        chrome,
        x,
        y + (side ? 0 : 0.013),
        z + (side ? Math.sign(z - Math.sign(z) * 0.797) * 0.012 : 0),
      )
      if (side) base.rotation.x = head.rotation.x = Math.PI / 2
    }
    const tieHeight = wood ? 0.18 : 0.22
    const foot = tieHeight + 0.026
    const height = rail === 'R50' ? 0.152 : rail === 'R65' ? 0.18 : 0.192
    const width = rail === 'R50' ? 0.132 : 0.15
    const half = Math.min(2.15, Math.max(0.5, ((count - 1) * spacing) / 2 + 0.24))
    const positions = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * spacing)
    for (const x of positions) {
      if (wood) {
        const [end, grain] = woodGrain
        place(
          1,
          shape('beam', () => new T.BoxGeometry(2.75, 0.18, 0.25)),
          [end, end, grain, grain, grain, grain],
          x,
          0.09,
          0,
        ).rotation.y = Math.PI / 2
      } else {
        const g = shape('concrete', () => {
          const s = new T.Shape()
          s.moveTo(-1.35, 0)
          for (const [a, b] of [
            [-1.32, 0.19],
            [-1.15, 0.22],
            [-0.54, 0.22],
            [-0.33, 0.16],
            [0.33, 0.16],
            [0.54, 0.22],
            [1.15, 0.22],
            [1.32, 0.19],
            [1.35, 0],
          ])
            s.lineTo(a, b)
          const block = new T.ExtrudeGeometry(s, {
            depth: 0.268,
            bevelSegments: 2,
            bevelSize: 0.008,
            bevelThickness: 0.008,
          })
          return block.translate(0, 0, -0.134).rotateY(-Math.PI / 2)
        })
        place(1, g, concrete, x, 0.008, 0)
      }
      for (const z of [-0.797, 0.797]) {
        box(2, black, x, tieHeight + 0.004, z, 0.17, 0.008, 0.37)
        box(2, plate, x, tieHeight + 0.017, z, 0.166, 0.018, 0.37)
        if (wood) {
          const pins = [
            [0.045, -1],
            [-0.045, 1],
            [0.045, 1],
            [-0.045, -1],
            [0, 1],
            [0, -1],
          ]
          pins.slice(0, spikes).forEach(([dx, side], i) => {
            box(
              3,
              bar,
              x + dx,
              foot + 0.02,
              z + side * (i < 3 ? width / 2 + 0.005 : 0.139),
              0.027,
              0.04,
              0.031,
            )
            box(
              3,
              plate,
              x + dx,
              foot + 0.042,
              z + side * (i < 3 ? width / 2 - 0.003 : 0.139),
              0.034,
              0.014,
              0.044,
            )
          })
        } else
          for (const sign of [-1, 1]) {
            box(3, amber, x, foot + 0.029, z + sign * 0.095, 0.074, 0.026, 0.084, 0.008).rotation.x =
              sign * 0.08
            nut(3, x, foot + 0.044, z + sign * 0.106)
            nut(3, x, foot + 0.006, z + sign * 0.158)
          }
      }
    }
    for (const z of [-0.797, 0.797]) {
      const section = new T.Shape()
      const a = width / 2
      const pts = [
        [a, 0],
        [a, 0.011],
        [0.019, 0.024],
        [0.009, 0.033],
        [0.009, height - 0.053],
        [0.016, height - 0.045],
        [0.035, height - 0.039],
        [0.036, height - 0.008],
        [0.032, height - 0.001],
        [0, height],
      ]
      pts
        .concat(
          pts
            .slice(0, -1)
            .reverse()
            .map(([x, y]) => [-x, y]),
        )
        .forEach(([x, y], i) => (i ? section.lineTo(x, y) : section.moveTo(x, y)))
      for (const side of holes ? [-1, 1] : [0]) {
        const length = side ? half - 0.004 : half * 2
        const x = (side * (half + 0.004)) / 2
        const g = shape('rail', () =>
          new T.ExtrudeGeometry(section, { depth: length, bevelEnabled: false })
            .translate(0, 0, -length / 2)
            .rotateY(Math.PI / 2),
        )
        place(0, g, bar, x, foot, z)
        box(0, chrome, x, foot + height, z, length, 0.003, 0.057, 0.001)
      }
      if (holes)
        for (const side of [-1, 1]) {
          const size =
            rail === 'R50' ? (holes === 6 ? 0.82 : 0.54) : holes === 6 ? 1 : o.longPlate ? 0.9 : 0.8
          const y = foot + height * 0.46
          box(4, plate, 0, y, z + side * 0.026, size, height * 0.53, 0.034, 0.006)
          for (let i = 0; i < holes; i++)
            nut(5, ((i - (holes - 1) / 2) * size) / holes, y, z + side * 0.044, true)
        }
    }
    render()
  }
  let frame = 0
  function highlight(index: number) {
    for (const mesh of meshes) {
      const on = mesh.parent!.userData.layer === index
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const m of mats) if (m instanceof T.MeshStandardMaterial) m.emissive.setHex(on ? 0x934314 : 0)
    }
    render()
  }
  function separate(open: boolean) {
    cancelAnimationFrame(frame)
    const from = groups.map((g) => g.position.y)
    const start = performance.now()
    const animate = (now: number) => {
      const t = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 1
        : Math.min(1, (now - start) / 430)
      const delta = t * t * (3 - 2 * t)
      groups.forEach((g, i) => {
        const lift = [0.54, 0, 0.24, 0.8, 0.54, 0.54][i]
        g.position.y = from[i] + ((open ? lift : 0) - from[i]) * delta
        if (i > 3)
          g.children.forEach((mesh) => {
            const sign = Math.sign(mesh.position.z - Math.sign(mesh.position.z) * 0.797)
            mesh.userData.origin ??= mesh.position.z
            mesh.position.z = mesh.userData.origin + sign * g.position.y * (i === 4 ? 0.36 : 0.6)
          })
      })
      render()
      if (t < 1) frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
  }
  return {
    draw,
    highlight,
    separate,
    reset,
    zoom: (n: number) => {
      camera.zoom = T.MathUtils.clamp(camera.zoom * n, 0.65, 7)
      camera.updateProjectionMatrix()
      render()
    },
    dispose() {
      cancelAnimationFrame(frame)
      resize.disconnect()
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointerup', end)
      canvas.removeEventListener('webglcontextlost', onLoss)
      orbit.removeEventListener('change', render)
      orbit.dispose()
      clear()
      ground.geometry.dispose()
      ground.material.dispose()
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
