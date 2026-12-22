import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { timber } from './bearers.ts'
import { concrete } from './bearerConcrete.ts'
import { buildModel, changeRoute } from './turnoutModel.ts'
import { clamp } from './turnoutPlan.ts'
import type { Layout } from './layout.ts'

function contact() {
  const size=128, pixels=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const x=Math.abs((i%size+.5)/size-.5), z=Math.abs((Math.floor(i/size)+.5)/size-.5)
    pixels[i*4+3]=155*clamp((.47-x)/.26)**2*clamp((.5-z)/.05)
  }
  const map=new T.DataTexture(pixels,size,size)
  map.needsUpdate=true
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
}

function foundation({rows,thickness,first,narrow,concrete:cast,isKit}:Layout){
  const deck=cast?concrete(rows.map(({length,seats,z})=>({
    length,offset:0,seats:seats.map(s=>s-z+length/2).filter((s,i,a)=>i===0||s-a[i-1]>.075)
  })),!isKit):timber(rows.map(r=>r.length),first,true)
  const beams=[...deck.children]
  const ground=-.032-thickness
  const shade=contact()
  const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const materials=new Set<T.MeshStandardMaterial>()
  const shadows=beams.map((b,i)=>{
    const {x,z,length}=rows[i]
    b.rotation.y=-Math.PI/2
    b.position.set(x,ground,cast?z-length/2:z)
    if(narrow)b.scale.set(1,thickness/.18,.76)
    b.traverse(o=>{
      if(o instanceof T.Mesh)for(const m of [o.material].flat())materials.add(m)
    })
    const shadow=new T.Mesh(plane,shade)
    shadow.position.set(x,ground-.001,z)
    shadow.scale.set(cast ? .64:narrow ? .41:.55,1,length*1.065)
    deck.add(shadow)
    return shadow
  })
  for(const mat of materials){
    mat.color.multiplyScalar(cast?1.06:1.34)
    if(mat.map)mat.map.anisotropy=8
  }
  // The moving piece gets its own material only while in flight.
  const highlight=new Map<T.MeshStandardMaterial,T.MeshStandardMaterial>()
  const original=new Map<T.Mesh,T.MeshStandardMaterial|T.MeshStandardMaterial[]>()
  function tint(b:T.Object3D,on:boolean){
    b.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      if(!on){o.material=original.get(o)!;return}
      original.set(o,o.material)
      o.material=[o.material].flat().map(m=>{
        if(!highlight.has(m)){
          const bright=m.clone()
          bright.emissive.set(0xca520c)
          bright.emissiveIntensity=.58
          highlight.set(m,bright)
        }
        return highlight.get(m)!
      })
      if(!Array.isArray(original.get(o)))o.material=o.material[0]
    })
  }
  let moving:T.Object3D|undefined
  function lay(progress:number,playing:boolean){
    const count=Math.floor(progress)
    const next=playing?beams[count]:undefined
    if(next!==moving){
      if(moving)tint(moving,false)
      if(next)tint(next,true)
      moving=next
    }
    beams.forEach((b,i)=>{
      const t=clamp(progress-i)
      b.visible=i<count||b===moving
      b.position.y=ground+(b===moving ? .38*(1-t*t*(3-2*t)):0)
      shadows[i].visible=i<count
    })
  }
  function finish(){
    if(moving)tint(moving,false)
    for(const m of highlight.values())m.dispose()
  }
  return {deck,ground,lay,finish}
}

function rails({p,plan,rows,narrow,steps}:Layout){
  const metal=buildModel(p,plan,{start:0,end:p.length},undefined,false)
  const scale=narrow ? .76:1
  const stages=steps.map(()=>new T.Group())
  const stagePart=(object:T.Object3D,index:number)=>stages[index].add(object)
  const ribbons:T.Mesh[]=[]
  for(const mesh of [...metal.children]){
    if(!(mesh instanceof T.Mesh)){stagePart(mesh,2);continue}
    if(mesh.name==='route'){ribbons.push(mesh);continue}
    const {color,position}=mesh.geometry.attributes
    const start=position.getX(0)
    const moving=mesh.name==='blade'||mesh.name==='stub'||!!mesh.morphTargetInfluences
    if(moving)stagePart(mesh,2)
    else if(start===0||steps.length<6)stagePart(mesh,1)
    else if(mesh.name==='rail'&&start<plan.frog/2)stagePart(mesh,3)
    else stagePart(mesh,4)
    const steel=new T.Color(0x687683),edge=new T.Color(0xf5fbff)
    const blade=new T.Color(0xd56223),top=new T.Color(0xffbf79)
    for(let i=0;i<color.count;i++){
      const bright=position.getY(i)>plan.height*.905
      const paint=moving?(bright?top:blade):(bright?edge:steel)
      const m=bright?1:.75+.22*Math.sin(position.getY(i)*24)
      color.setXYZ(i,paint.r*m,paint.g*m,paint.b*m)
    }
    mesh.material.metalness=.69
    mesh.material.roughness=.26
  }
  const base:T.Matrix4[]=[], rib:T.Matrix4[]=[], clips:T.Matrix4[]=[], studs:T.Matrix4[]=[], washers:T.Matrix4[]=[], nuts:T.Matrix4[]=[], screws:T.Matrix4[]=[], collars:T.Matrix4[]=[], supports:T.Matrix4[]=[]
  const block=(list:T.Matrix4[],x:number,y:number,z:number,w:number,h:number,d:number)=>
    list.push(new T.Matrix4().makeScale(w*scale,h,d).setPosition(x,y,z))
  for(const {x,seats} of rows){
    for(let j=0;j<seats.length;j++){
      const lo=seats[j]
      while(j+1<seats.length && seats[j+1]-seats[j]<.45*scale)j++
      const hi=seats[j]
      block(base,x,-.016,(lo+hi)/2,.195,.032,hi-lo+.45*scale)
      for(const dir of [-1,1]){
        const z=dir<0?lo:hi
        const at=(d:number)=>z+dir*(plan.foot/2+(d-.075)*scale)
        block(rib,x,.009,at(.087),.16,.018,.019)
        block(clips,x,.027,at(.091),.067,.018,.09)
        block(supports,x,.009,at(.124),.061,.018,.02)
        block(washers,x,.039,at(.107),.05,.006,.05)
        block(nuts,x,.052,at(.107),.039,.021,.039)
        block(studs,x,.034,at(.107),.022,.068,.022)
        for(const dx of [-.054,.054]){
          block(collars,x+dx,.004,at(.184),.048,.008,.048)
          block(screws,x+dx,.017,at(.184),.036,.02,.036)
        }
      }
    }
  }
  function batch(parts:T.Matrix4[],geometry:T.BufferGeometry,color:number,metalness=.6) {
    const mat = new T.MeshStandardMaterial({color,metalness,roughness:.43})
    const m = new T.InstancedMesh(geometry,mat,parts.length)
    parts.forEach((v,i)=>m.setMatrixAt(i,v))
    stagePart(m,parts===base||parts===rib?0:steps.length-1)
  }
  const box=(r:number)=>new RoundedBoxGeometry(1,1,1,1,r)
  const cylinder=(n:number)=>new T.LatheGeometry([
    [0,-.5],[.455,-.5],[.5,-.4],[.5,.4],[.455,.5],[0,.5]
  ].map(([x,y])=>new T.Vector2(x,y)),n)
  batch(base,box(.075),0x525b62)
  batch(rib,box(.08),0x414951)
  batch(clips,box(.12),0x88705c)
  batch(supports,box(.08),0x776451)
  batch(washers,cylinder(24),0x434853)
  batch(nuts,cylinder(6),0xacb1b1)
  batch(studs,cylinder(16),0x43464a)
  batch(collars,cylinder(20),0x31383e)
  batch(screws,cylinder(6),0x858a8d)

  metal.add(...stages)
  metal.traverse(o=>{if((o instanceof T.Mesh))o.castShadow=o.receiveShadow=true})
  const heights=[.46,.86,.54,.75,.73,.38]
  const surfaces=stages.map(stage=>{
    const copies=new Map<T.MeshStandardMaterial,T.MeshStandardMaterial>()
    stage.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      const original=o.material
      if(!copies.has(original))copies.set(original,original.clone())
      o.material=copies.get(original)!
    })
    return [...copies.values()]
  })

  function placeSteel(progress:number){
    metal.visible=progress>0
    stages.forEach((stage,i)=>{
      const phase=clamp(progress-i)
      stage.visible=phase>0
      const t=clamp((phase-.12)/.77)
      stage.position.y=heights[i]*(1-t*t*(3-2*t))
      for(const material of surfaces[i]){
        material.emissive.setHex(0xea8b17)
        material.emissiveIntensity=.33*(1-t*t)
        const fade=clamp(phase/.12)
        if(material.transparent!==(fade<1)){
          material.transparent=fade<1
          material.depthWrite=fade===1
          material.needsUpdate=true
        }
        material.opacity=fade
      }
    })
  }

  function route(value:number,overview:boolean){
    changeRoute(metal,value)
    for(const r of ribbons){
      r.visible=r.visible&&overview
      r.castShadow=r.receiveShadow=false
    }
  }
  return {metal,placeSteel,route}
}

export function assembly(data:Layout){
  const {deck,ground,lay,finish}=foundation(data)
  const {metal,placeSteel,route}=rails(data)
  const root=new T.Group()
  root.add(deck,metal)
  route(0,false)
  placeSteel(data.isKit?0:data.steps.length)
  return {root,ground,lay,placeSteel,route,finish}
}
