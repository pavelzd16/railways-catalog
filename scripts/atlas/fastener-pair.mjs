import * as T from 'three'
import { fastenerPair } from '../../src/entities/drawings/fastenerPair.ts'

export const pair = [
  { drawing:fastenerPair[0], clamp:true, d:22, l:75, k:17, s:28, b:56, p:2.5, caption:'Клеммный болт' },
  { drawing:fastenerPair[1], nut:true, d:20, l:18, k:0, s:30, p:2.5, caption:'Под ключ 30 мм' },
]

// ГОСТ 16016-2014, рисунок 1а. В плане прямоугольник 47×28 с округлёнными углами.
// Подголовная поверхность имеет разную кривизну вдоль и поперёк головки.
export function clampHead(section,ring) {
  function boundary(a,inset) {
    const y=Math.abs(Math.cos(a)), z=Math.abs(Math.sin(a)), r=4-inset
    const Y=19.5, Z=10
    if (z*(Y+r)<=y*Z) return (Y+r)/y
    if (y*(Z+r)<=z*Y) return (Z+r)/z
    const t=Y*y+Z*z
    return t+Math.sqrt(Math.max(0,t*t-Y*Y-Z*Z+r*r))
  }
  function saddle(a,r) {
    const y=r*Math.cos(a),z=r*Math.sin(a)
    return Math.sqrt(900-y*y)-30+Math.sqrt(6400-z*z)-80
  }
  ring(-17,0)
  for(let i=0;i<=6;i++){
    const a=i*Math.PI/12
    section(theta=>[-14-3*Math.cos(a),boundary(theta,3-3*Math.sin(a))])
  }
  for(const [inset,dx] of [[0,-2.1],[.18,-1.2],[.6,-.6],[1.3,-.17],[2,0]]){
    section(a=>{
      const r=boundary(a,inset)
      return [saddle(a,r)+dx,r]
    })
  }
  for(let i=1;i<=9;i++){
    section(a=>{
      const r=11.6+(boundary(a,2)-11.6)*(1-i/9)
      return [saddle(a,r),r]
    })
  }
  section(a=>[saddle(a,11.3)+.2,11.2])
  ring(.55,11)
}

// Двусторонние фаски, сквозное отверстие и правая винтовая поверхность.
// Локальная ось X поворачивается в вертикальное положение для экспорта.
export function hexNut() {
  const pos=[],faces=[],n=120
  let prev
  function loop(fn,crease=false) {
    const row=pos.length/3
    for(let i=0;i<=n;i++) {
      const t=i/n,a=2*Math.PI*t
      const [x,r]=fn(a,t)
      pos.push(x,r*Math.cos(a),r*Math.sin(a))
      if(i<n && prev!==undefined) faces.push(prev+i,prev+i+1,row+i,prev+i+1,row+i+1,row+i)
    }
    prev=row
    if(crease){prev=undefined;loop(fn)}
  }
  const hex=a=>15/Math.cos(a-Math.round(a/(Math.PI/3))*Math.PI/3)
  loop(()=>[-9,10.7])
  loop(()=>[-9,14.2],true)
  for(const sign of [-1,1]){
    loop(a=>[sign*(9-(hex(a)-14.2)*.49),hex(a)],true)
  }
  loop(()=>[9,14.2],true)
  loop(()=>[9,10.7],true)
  // Ход по оси от верхней фаски к нижней, шаг 2,5 мм.
  for(let j=0;j<=9;j++){
    for(const [phase,r] of [[0,10],[.125,10],[.4375,8.647],[.6875,8.647]]) {
      loop((_,t)=>{
        const x=Math.min(9,Math.max(-9,9-2.5*(j+phase-t)))
        return [x,Math.max(r,Math.abs(x)+1.7)]
      },true)
    }
  }
  loop(()=>[-9,10.7])
  const g=new T.BufferGeometry()
  const verts=[], used=new Map()
  const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  const idx=[]
  for(let i=0;i<faces.length;i+=3){
    v.fromArray(pos,3*faces[i])
    a.fromArray(pos,3*faces[i+1]).sub(v)
    b.fromArray(pos,3*faces[i+2]).sub(v)
    if (a.cross(b).lengthSq()<=1e-14) continue
    for (const id of faces.slice(i,i+3)) {
      if (!used.has(id)) {
        used.set(id,verts.length/3)
        verts.push(...pos.slice(3*id,3*id+3))
      }
      idx.push(used.get(id))
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.rotateZ(Math.PI/2)
  return g
}
