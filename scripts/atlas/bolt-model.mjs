import { clampHead } from './fastener-pair.mjs'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

// В миллиметрах, ось X. Начало отсчёта — опорная поверхность головки.
export function boltGeometry({ d, l, b, p, k, s, D, V, V1, h: collar, kit, clamp }) {
  const pos = [], index = [], n = clamp ? 144 : 72
  const rad = d / 2, h = s / 2, bearing = h * 0.96, lip = 0.5
  const hex = a => h / Math.cos(a - Math.round(a / (Math.PI / 3)) * Math.PI / 3)
  let prev
  function section(fn, sharp = false) {
    const row = pos.length / 3
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = 2 * Math.PI * t
      const [x, r] = fn(a, t)
      pos.push(x - (l - k) / 2, r * Math.cos(a), r * Math.sin(a))
      if (prev != null && i < n) {
        const j = i + 1
        index.push(prev+i, prev+j, row+i, prev+j, row+j, row+i)
      }
    }
    prev = row
    if (sharp) {
      prev = undefined
      section(fn)
    }
  }
  function ring(x, r, sharp) { section(() => [x,r], sharp) }
  const stem = D ? rad - .325*p : rad
  if (clamp) {
    clampHead(section,ring)
  } else if (D) {
    // Круглая головка и овальный подголовок. Две полуокружности и прямые участки.
    const R = d === 16 ? 11 : k
    const a0 = Math.asin(k/R)
    ring(-k,0)
    for (let i=0; i<=14; i++) {
      const a = a0*(1-i/14)
      ring(-R*Math.sin(a),D/2-R+R*Math.cos(a),i===14)
    }
    function oval(a, major) {
      const q = (major-d)/2
      const x = Math.abs(Math.cos(a)), y = Math.abs(Math.sin(a))
      return x*rad<y*q ? rad/y : q*x+Math.sqrt(rad*rad-q*q*y*y)
    }
    section(a=>[0,oval(a,V)],true)
    section(a=>[collar-.35,oval(a,V1)])
    section(a=>[collar,oval(a,V1)-.35],true)
    ring(collar,stem+.6)
    ring(collar+.35,stem+.14)
    ring(collar+.8,stem)
  } else {
    ring(-k,0)
    ring(-k,h*.89)
    ring(-k+.05,h*.907)
    section(a => [-k+(hex(a)-h*.91)*.57+.1,hex(a)],true)
    section(a => [-lip-.2,hex(a)])
    section(a => [-lip,hex(a)-.2],true)
    ring(-lip,bearing,true)
    ring(-.1,bearing)
    ring(0,bearing-.1,true)
    ring(0,rad+.5)
    ring(.15,rad+.15)
    ring(.5,rad)
  }
  // Правый винтовой профиль с плоской вершиной, упрощённые сбег и заходная фаска.
  const start = l-b, chamfer=clamp ? 4 : .69*p
  ring(start-p,stem)
  for (let j = -1; j <= Math.ceil(b/p); j++) {
    for (const [phase, depth] of [[0,0],[.125,0],[.48,.6134],[.645,.6134]]) {
      section((_, t) => {
        const x = Math.max(start-p, Math.min(l, start + p*(j+phase+t)))
        const ramp = Math.max(0, Math.min(1, (x-start)/p + .5))
        return [x,rad - Math.max(p*depth*ramp+(rad-stem)*(1-ramp), x-l+chamfer)]
      },true)
    }
  }
  ring(l,rad-chamfer,true)
  ring(l,0)
  if (kit) {
    // Гайка в сборе. Внутреннюю резьбу не показываем.
    const m = d===16 ? 13 : d===24 ? 27 : 30
    const end = l-2.8*p, begin = end-m
    prev = undefined
    ring(begin,stem-.2)
    ring(begin,h*.94,true)
    section(a=>[begin+(hex(a)-h*.94)*.62,hex(a)],true)
    section(a=>[end-(hex(a)-h*.94)*.62,hex(a)],true)
    ring(end,h*.94,true)
    ring(end,stem-.2,true)
    ring(begin,stem-.2)
    if (d!==16) {
      // Разрезная шайба, ГОСТ 19115-91. Развод концов показан условно.
      const w=d===24?9:10, r=rad+1
      prev=undefined
      const startIndex=pos.length/3
      for (const [x,y] of [[0,r],[0,r+w-.5],[.5,r+w],[w-.5,r+w],[w,r+w-.5],[w,r],[0,r]]) {
        section((_,t)=>[begin-w+x-.2-3*t,y],true)
      }
      for (let i=startIndex;i<pos.length/3;i++) {
        const a = 1.12+(i-startIndex)%(n+1)/n*(Math.PI*2-.105)
        const r0=Math.hypot(pos[3*i+1],pos[3*i+2])
        pos[3*i+1]=r0*Math.cos(a)
        pos[3*i+2]=r0*Math.sin(a)
      }
      for(const j of [0,n]){
        const endcap=[]
        for(const z of [0,2,4,6,8,10]){
          const id=startIndex+j+z*(n+1)
          endcap.push(pos.length/3)
          pos.push(...pos.slice(3*id,3*id+3))
        }
        if(j===0)endcap.reverse()
        for(let z=1;z<5;z++)index.push(endcap[0],endcap[z],endcap[z+1])
      }
    }
  }
  // У торца винтовые ряды обрезаются в одной плоскости.
  // Исключаем схлопнувшиеся треугольники и неиспользуемые вершины.
  const used = new Map(), vertices = [], faces = []
  const u = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3()
  for (let i=0; i<index.length; i+=3) {
    u.fromArray(pos,3*index[i])
    v.fromArray(pos,3*index[i+1]).sub(u)
    w.fromArray(pos,3*index[i+2]).sub(u)
    if (v.cross(w).lengthSq() < 1e-14) continue
    for(const id of index.slice(i,i+3)) {
      if (!used.has(id)) {
        used.set(id,vertices.length/3)
        vertices.push(...pos.slice(3*id,3*id+3))
      }
      faces.push(used.get(id))
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

export async function exportBolt(g, code) {
  globalThis.FileReader = class {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer()
      this.onloadend()
    }
  }
  const mesh = new T.Mesh(g,new T.MeshStandardMaterial({ color:0x788896,metalness:.54,roughness:.34 }))
  mesh.scale.setScalar(.001)
  mesh.name = code
  return new Uint8Array(await new GLTFExporter().parseAsync(mesh,{ binary:true }))
}
