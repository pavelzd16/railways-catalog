// Пересборка после генерации листов: node scripts/drawing-models.mjs
import { readFile, writeFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { profiles, measurement } from '../src/entities/drawings/library.ts'
import { drawings } from '../src/entities/drawings/data.ts'
import { plates, plateSlug } from '../src/entities/drawings/plates.ts'
import { specialSpecs } from '../src/entities/drawings/special.ts'
import { railPoints, roundCorners, shapeFor } from './special-section.mjs'

// Для экспорта GLB в Node нужны только двоичные буферы.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const surface = (name, color, metalness, roughness) => Object.assign(
  new T.MeshStandardMaterial({ color, metalness, roughness }), {name})
const steel = surface('Прокат',0x74899d,.74,.36)
const cut = surface('Срез',0xb6c4d2,.47,.47)
const polished = surface('Поверхность катания',0xe0e7ef,.88,.25)
const dark = surface('Основание',0x596f81,.64,.48)
const part = (geo, mat, name) => Object.assign(new T.Mesh(geo,mat),{name})
function bevelledBox(x,y,z,r,material,name) {
  return part(new RoundedBoxGeometry(x,y,z,2,r),material,name)
}
function smooth(geometry) {
  geometry.deleteAttribute('uv')
  return mergeVertices(toCreasedNormals(geometry, .62), .00001)
}
function number(d,key) {
  return Number(measurement(d,key).replace(',','.'))
}
async function rail(d,length) {
  const h=number(d,'Высота рельса'), b=number(d,'Ширина подошвы')
  const spec=specialSpecs.find(p=>p.code===d.code)
  // У РТ62 губа выше головки, а у РК головка выступает за край подошвы.
  const points=spec?await shapeFor(spec):railPoints(await readFile('public/drawings/'+d.slug+'.svg','utf8'),h,b)
  const verts=[]
  for(const [x,y] of points){
    const pt=new T.Vector2(x-b/2,y)
    if(!verts.length||pt.distanceTo(verts.at(-1))>.0005)verts.push(pt)
  }
  const span=length??Math.round(1.95*Math.max(b,h))
  const geo=new T.ExtrudeGeometry(new T.Shape(verts),{depth:span,bevelEnabled:false})
  geo.translate(0,0,-span/2)
  const { position:pos, normal }=geo.attributes
  const ends=geo.groups[0].count
  geo.clearGroups()
  geo.addGroup(0,ends,0)
  let begin=ends, layer=1
  for(let i=ends;i<pos.count;i+=3) {
    const next=normal.getY(i)>.75 && pos.getY(i)>h*.94?2:1
    if(next!==layer) {
      if(i>begin)geo.addGroup(begin,i-begin,layer)
      layer=next; begin=i
    }
  }
  geo.addGroup(begin,pos.count-begin,layer)
  const model=part(smooth(geo),[cut,steel,polished],d.code)
  model.userData={lengthMm:span,profile:d.code,nominalHeightMm:h,baseWidthMm:b}
  return model
}

function hole([x,y,w,h,r]) {
  const path=new T.Path()
  if(r*2===w && w===h) path.absarc(x,y,r,0,Math.PI*2,false)
  else {
    const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2
    path.moveTo(a+r,c); path.lineTo(b-r,c); path.quadraticCurveTo(b,c,b,c+r)
    path.lineTo(b,d-r); path.quadraticCurveTo(b,d,b-r,d)
    path.lineTo(a+r,d); path.quadraticCurveTo(a,d,a,d-r)
    path.lineTo(a,c+r); path.quadraticCurveTo(a,c,a+r,c)
  }
  return path
}

function plate(p) {
  const body=new T.Group()
  body.name=p.code+(p.variant?' · '+p.variant:'')
  const {length:l,width:w,start,seat,holes,style}=p
  const kd=p.id.startsWith('kd')
  const base=style==='small'?10:style==='spike'?20:kd?19:15.5
  const rect=new T.Shape()
  rect.moveTo(0,0);rect.lineTo(l,0);rect.lineTo(l,w);rect.lineTo(0,w);rect.closePath()
  rect.holes=holes.map(hole)
  const geo=new T.ExtrudeGeometry(rect,{depth:base,bevelEnabled:false,curveSegments:18})
  const v=geo.attributes.position
  const top=x=>{
    if(style==='small')return x<start?10+6*x/start:16-(x-start)*.04
    if(style==='spike'){
      const left=p.id.startsWith('sd')?20:23.8
      const right=p.id.startsWith('sd')?20:16
      if(x<start)return 9+(left-9)*x/start
      if(x>start+seat)return 9+(right-9)*(l-x)/(l-start-seat)
      return left+(right-left)*(x-start)/seat
    }
    const ratio=Math.max(0,Math.min(1,(x-start)/seat))
    const deck=kd?23.6-7.6*ratio:15.5
    const margin=Math.max(start-x,x-start-seat)
    return deck+(12-deck)*Math.max(0,Math.min(1,(margin-32)/(start-32)))
  }
  // Разрезаем треугольники на границах площадки, сохраняя отверстия.
  const breaks=style==='small'?[start]:style==='clip'?[start-32,start,start+seat,start+seat+32]:[start,start+seat]
  const vertices=[]
  for(let i=0;i<v.count;i+=3) {
    let faces=[[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(v,i+j))]
    for(const x of breaks) {
      faces=faces.flatMap(face=>{
        if(!face.some(a=>a.x<x)||!face.some(a=>a.x>x))return [face]
        return [-1,1].map(side=>face.flatMap((a,k)=>{
          const b=face[(k+1)%face.length]
          const keep=(a.x-x)*side>=0?[a]:[]
          if((a.x-x)*(b.x-x)<0)keep.push(a.clone().lerp(b,(x-a.x)/(b.x-a.x)))
          return keep
        }))
      })
    }
    for(const face of faces)for(let k=2;k<face.length;k++){
      for(const a of [face[0],face[k-1],face[k]])vertices.push(a.x,a.y,a.z>.1?top(a.x):0)
    }
  }
  const baseMesh=new T.BufferGeometry()
  baseMesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  baseMesh.rotateX(-Math.PI/2).translate(-l/2,0,w/2)
  body.add(part(smooth(baseMesh),steel,'Плита'))
  const rib=(x,dx,from,to,height,r=1.5)=>{
    if(to-from<.5)return
    const mesh=bevelledBox(dx,height+5,to-from,r,dark,'Реборда')
    mesh.position.set(x-l/2,top(x)+(height-5)/2,w/2-(to+from)/2)
    body.add(mesh)
  }
  if(style==='clip') {
    for(const x of [start-14.5,start+seat+14.5]) {
      const height=p.variant===1?32:kd?32:31
      rib(x,29,0,w/2-13.5,height,3)
      rib(x,29,w/2+13.5,w,height,3)
    }
  } else {
    const ribs=style==='small'?[start]:[start-5,start+seat+5,holes[0][0]+12,holes[1][0]-12]
    for(const x of ribs) {
      let begin=0
      for(const [a,y,dx,dy] of holes.filter(([a,,dx])=>Math.abs(a-x)<dx/2+3).sort((a,b)=>a[1]-b[1])) {
        if(Math.abs(a-x)>dx/2+3)continue
        rib(x,6,begin,y-dy/2-1,style==='small'?7:9)
        begin=y+dy/2+1
      }
      rib(x,6,begin,w,style==='small'?7:9)
    }
  }
  return body
}

async function save(id,model) {
  // glTF хранит метры. Вся расчётная геометрия до этого шага в мм.
  const scene=new T.Group()
  scene.name='#ПроРельс · '+model.name
  scene.userData={purpose:'Справочная модель. Для изготовления используйте документацию изделия.'}
  scene.add(model)
  scene.scale.setScalar(.001)
  model.traverse(obj => {
    if (obj.isMesh) obj.geometry.normalizeNormals()
  })
  const array=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true})
  await writeFile('public/drawings/'+id+'.glb',new Uint8Array(array))
}
function nut(d,across,height) {
  const shape=new T.Shape()
  // Фаска ExtrudeGeometry наращивает габарит с каждой стороны.
  const r=(across-1.2)/Math.sqrt(3)
  for(let i=0;i<6;i++) {
    const t=Math.PI*i/3
    shape[i?'lineTo':'moveTo'](Math.cos(t)*r,Math.sin(t)*r)
  }
  shape.closePath()
  const bore=new T.Path()
  bore.absarc(0,0,d/2,0,Math.PI*2,false)
  shape.holes=[bore]
  const geometry=new T.ExtrudeGeometry(shape,{depth:height-1.6,bevelSegments:3,bevelThickness:.8,bevelSize:.6,curveSegments:32})
  geometry.rotateX(-Math.PI/2).translate(0,.8,0)
  return part(smooth(geometry),steel,'Гайка М'+d)
}

function bolt(d,len,run,pitch,cap,h,neck) {
  const group=new T.Group()
  group.name='Болт М'+d+'×'+len
  const head=new T.LatheGeometry([[0,-h],[cap*.18,-h*.98],[cap*.39,-h*.79],[cap*.48,-h*.47],[cap/2,-h*.25],[cap/2,-.8],[cap/2-.6,0],[0,0]].map(([x,y])=>new T.Vector2(x,y)),64)
  const shoulder=part(new T.CylinderGeometry(d/2,d/2+1,neck,48),steel,'Овальный подголовок')
  shoulder.position.y=neck/2
  shoulder.scale.z=1.22
  const shank=part(new T.CylinderGeometry(d/2,d/2,len-run,48),steel,'Стержень')
  shank.position.y=(len-run)/2
  const shaft=part(new T.CylinderGeometry(d/2-pitch*.5,d/2-pitch*.5,run,48),cut,'Стержень резьбы')
  shaft.position.y=len-run/2
  const count=40
  const path=[]
  for(let i=0;i<=(run/pitch-1)*count;i++) {
    const angle=Math.PI*2*i/count
    const radius=d/2-pitch*.265
    path.push(new T.Vector3(radius*Math.cos(angle),len-run+pitch*.5+i*pitch/count,radius*Math.sin(angle)))
  }
  const helix=new T.TubeGeometry(new T.CatmullRomCurve3(path),path.length,pitch*.267,6,false)
  group.add(part(head,steel,'Головка'),shoulder,shank,shaft,part(helix,cut,'Условный виток'))
  group.rotation.z=-Math.PI/2
  return group
}

if (!process.argv.includes('--assembly')) {
  for (const d of profiles) await save(d.slug,await rail(d))
  for (const p of plates) await save(plateSlug(p),plate(p))
  for (const d of drawings.filter(d=>d.group==='Гайки'||d.group==='Болты')) {
    const values=d.sheets[0].rows.map(([,v])=>Number(v.replace('М','').replace(',','.')))
    await save(d.slug,d.group==='Болты'?bolt(...values):nut(values[0],values[2],values[3]))
  }
}

// Наружные элементы и их взаимное расположение. Условные высоты, вылеты
// и векторы разнесения нужны только для наглядной схемы, не для монтажа.
const elastomer=surface('Резина',0x2d3e48,.06,.87)
const polymer=surface('Полимер',0x356975,.08,.54)
const bronze=surface('Выделение крепежа',0xd7833a,.5,.38)
const spring=surface('Клемма',0x39536a,.68,.38)
async function assembly(d) {
  const model=new T.Group()
  model.name=d.code
  const kb=d.code==='КБ-65', ars=d.code==='АРС-4'
  function place(id,mesh,x,y,z,offset) {
    const group=new T.Group()
    group.name=d.parts.find(([key])=>key===id)[1]
    group.position.set(x,y,z)
    group.userData={part:id,explode:offset}
    group.add(mesh)
    model.add(group)
  }
  const cylinder=(r,h,material,sides=48)=>part(new T.CylinderGeometry(r,r,h,sides),material,'Крепёж')
  const box=(w,h,l,mat,r=2)=>bevelledBox(w,h,l,r,mat,'Элемент')
  const loop=(pts,rad=7)=>part(new T.TubeGeometry(
    new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),82,rad,12,false),spring,'Клемма')
  const plateH=kb?15.5:ars?0:19
  const bearing=plateH+10
  place('rail',await rail(profiles.find(d=>d.code==='Р65'),230),0,bearing,0,[0,107,0])
  place('seat',box(150,10,162,elastomer,2),0,plateH+5,0,[0,49,0])
  if(kb) {
    place('mat',box(369,8,145,elastomer),0,-4,0,[0,-53,0])
    place('base',plate(plates.find(p=>p.id==='kb65')),0,0,0,[0,-11,0])
  } else if(!ars) {
    place('base',box(325,19,175,polymer,4),0,plateH/2,0,[0,-14,0])
  }
  for(const s of [-1,1]) {
    const split=(a,b)=>[s*a,b,0]
    if(kb) {
      const blocks=[[-38,14],[-27,30],[-11,30],[-5,24],[13,24],[29,14],[32,5],[23,1],[9,11],[-16,11],[-29,3]]
      const shape=new T.Shape(blocks.map(([x,y])=>new T.Vector2(-s*x,y)))
      const geo=new T.ExtrudeGeometry(shape,{depth:52,bevelSegments:2,bevelThickness:1.5,bevelSize:1.5})
      geo.translate(0,0,-26)
      place('clip',part(geo,spring,'Клемма'),s*90,36,0,split(48,54))
      for(const [id,x,y] of [['clamp',90,62],['anchor',155,26]]) {
        const rise=id==='clamp'?split(52,113):split(86,51)
        if(id==='anchor'){
          place(id,box(50,9,65,polymer),x*s,20,0,rise)
          place(id,box(48,5,55,dark),x*s,25,0,rise)
        }
        place(id,cylinder(11,y+18,cut),s*x,12+(y+18)/2,0,rise)
        place(id,cylinder(23,5,dark),s*x,y+3,0,rise)
        place(id,cylinder(22,4,steel),s*x,y+7,0,rise)
        place(id,cylinder(21,17,bronze,6),s*x,y+17,0,rise)
      }
    } else if(ars) {
      place('insulator',box(13,25,119,polymer),s*82,12.5,0,split(20,25))
      place('toe',box(27,8,93,elastomer,3),s*66,27,0,split(35,51))
      for (const z of [-19,19]) {
        place('anchor',box(43,58,16,dark,7),s*115,29,z,[0,0,0])
      }
      place('anchor',box(58,15,62,dark),s*115,7.5,0,[0,0,0])
      for(const [r,len,z,n,mat] of [[11,94,0,48,steel],[18,26,0,6,bronze],[16,10,32,8,bronze],[16,10,-32,8,bronze]]) {
        const obj=cylinder(r,len,mat,n)
        obj.rotation.x=Math.PI/2
        place('cam',obj,s*115,41,z,[s*67,99,0])
      }
      const pts=[[138,22,-34],[118,20,-42],[102,36,-44],[82,45,-41],[65,38,-30],[62,38,0],
        [65,38,30],[82,45,41],[102,36,44],[118,20,42],[138,22,34]]
      place('clip',loop(pts.map(([x,y,z])=>[s*x,y,z])),0,0,0,split(75,46))
    } else {
      place('base',box(18,23,145,polymer),s*85,30,0,[0,-14,0])
      place('base',box(16,12,126,polymer),s*151,24,0,[0,-14,0])
      const pts=[[138,27,-29],[143,44,-30],[136,57,-28],[111,58,-23],[88,62,-30],[66,51,-25],
        [63,50,0],[66,51,25],[88,62,30],[111,58,23],[136,57,28],[143,44,30],[138,27,29]]
      place('clip',loop(pts.map(([x,y,z])=>[s*x,y,z]),8),0,0,0,split(52,43))
      place('washer',cylinder(33,7,dark),s*112,70,0,split(56,83))
      place('screw',cylinder(12,67,steel),s*112,45,0,split(56,147))
      place('screw',cylinder(23,22,bronze,6),s*112,84,0,split(56,147))
    }
  }
  return model
}
for(const drawing of drawings.filter(d=>d.parts))await save(drawing.slug,await assembly(drawing))

// При построении полки и головки оставляем полосу под сквозные отверстия.
// Её строим отдельно в продольной плоскости, совмещая обе грани шейки.
function perforated(points,span,axis,offsets,diameter,oval) {
  const shape=new T.Group()
  const low=axis-diameter/2-2, high=axis+diameter/2+2
  function clipped(cutY,side) {
    const limits=[]
    const outline=points.flatMap(([x,y],i)=>{
      const [u,v]=points[(i+1)%points.length]
      const line=(y-cutY)*side>=0?[new T.Vector2(x,y)]:[]
      if ((y-cutY)*(v-cutY)<0) {
        const a=x+(u-x)*(cutY-y)/(v-y)
        limits.push(a)
        line.push(new T.Vector2(a,cutY))
      } else if (y===cutY)limits.push(x)
      return line
    })
    if(limits.length!==2)throw Error('Проверьте границы отверстий')
    const face=new T.ExtrudeGeometry(new T.Shape(outline),{depth:span,bevelEnabled:false})
    face.translate(0,0,-span/2).rotateY(-Math.PI/2)
    const coords=face.attributes.position
    const capCount=face.groups[0].count
    const xyz=[]
    for(let i=0;i<coords.count;i+=3) {
      if([0,1,2].every(j=>Math.abs(coords.getY(i+j)-cutY)<.0001))continue
      xyz.push(...coords.array.subarray(i*3,i*3+9))
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.addGroup(0,capCount,0)
    g.addGroup(capCount,xyz.length/3-capCount,1)
    shape.add(part(smooth(g),[cut,steel],side===1?'Верх':'Низ'))
    return limits.sort((a,b)=>a-b)
  }
  const lower=clipped(low,-1), upper=clipped(high,1)
  const outline=new T.Shape()
  outline.moveTo(0,low);outline.lineTo(span,low);outline.lineTo(span,high);outline.lineTo(0,high);outline.closePath()
  outline.holes=offsets.map((x,i)=>{
    const extra=i%2===0?(oval-diameter)/2:0
    const r=diameter/2, path=new T.Path()
    if (!extra)path.absarc(x,axis,r,0,Math.PI*2,false)
    else {
      path.absarc(x+extra,axis,r,-Math.PI/2,Math.PI/2,false)
      path.absarc(x-extra,axis,r,Math.PI/2,Math.PI*1.5,false)
      path.closePath()
    }
    return path
  })
  const raw=new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:32})
  const v=raw.attributes.position, web=[]
  for(let i=0;i<v.count;i+=3) {
    if([low,high].some(y=>[0,1,2].every(j=>Math.abs(v.getY(i+j)-y)<.0001)))continue
    for(const j of [i,i+1,i+2]) {
      const t=(v.getY(j)-low)/(high-low), edge=v.getZ(j)
      web.push(v.getX(j)-span/2,v.getY(j),lower[edge]*(1-t)+upper[edge]*t)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(web,3))
  shape.add(part(smooth(geo),steel,'Шейка с отверстиями'))
  shape.userData={lengthMm:span,axisMm:axis,centresMm:offsets,diameterMm:diameter,ovalWidthMm:oval}
  return shape
}

async function drilled(d) {
  const section=profiles.find(r=>r.code===d.code)
  const width=number(section,'Ширина подошвы')
  const points=railPoints(await readFile('public/drawings/'+section.slug+'.svg','utf8'),number(section,'Высота рельса'),width)
  const offsets=d.sheets[0].rows.slice(3).map(([,s])=>+s)
  const diameter=number(d,'Диаметр')
  const shape=perforated(points.map(([x,y])=>[x-width/2,y]),offsets.at(-1)+110,number(d,'От подошвы'),offsets,diameter,diameter)
  shape.name='Торец '+d.code
  return shape
}

function fishplate(d) {
  // ГОСТ 33184-2014. Рисунки 1–4, исполнение по выбранному листу.
  const small=d.code==='1Р50'
  const centres=small?[50,190,340,480,630,770]:d.code==='2Р65'?[79,299,501,721]:[49,179,399,601,821,951]
  const vertices=small?[
    [0,32.75,4],[21,38,10],[21,74.5,10],[0,79.75,4],[2,101.5,8],[21,107,6],[24.5,107,2],
    [28,93,9],[46,92,5],[46,84,3],[40,81.25,4],[40,26,3],[46,24.25,3],[46,0,3],[40,0],[2,9.5,18],
  ]:[
    [0,35.5,3],[22,41,10],[22,86,10],[0,91.5,3],[3.5,124,10],[24.5,130,6],[26,130,1],
    [30,115.5,9],[45.5,114.5,3],[45.5,102,3],[43,100.5,2],[43,26.5,2],
    [45.5,25,2],[45.5,0,3],[40,0],[3.5,9,23],
  ]
  const model=perforated(roundCorners(vertices),number(d,'Длина'),small?56.25:63.5,centres,small?26:30,small?34:40)
  model.name='Стыковая накладка '+d.code
  return model
}
for(const d of drawings.filter(d=>d.group==='Отверстия'))await save(d.slug,await drilled(d))
for(const d of drawings.filter(d=>d.group==='Накладки'))await save(d.slug,fishplate(d))
