import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { assembly } from './assembly.ts'
import { bearerDesign } from './bearers.ts'
import type { Layout } from './layout.ts'

function release(root:T.Group) {
  const resources = new Set<{ dispose(): void }>()
  root.traverse(node => {
    if (!(node instanceof T.Mesh)) return
    if (node instanceof T.InstancedMesh) resources.add(node)
    resources.add(node.geometry)
    for (const mat of [node.material].flat()) {
      resources.add(mat)
      for (const value of Object.values(mat)) if (value instanceof T.Texture) resources.add(value)
    }
  })
  for (const resource of resources) resource.dispose()
  root.removeFromParent()
  root.clear()
}

type Tween<A>={a:A;b:A;start:number;duration:number}
export function mountTrack(host:HTMLElement,onLost:()=>void) {
  let data:Layout
  let model:ReturnType<typeof assembly>|undefined
  let detail:T.Group|undefined
  let overview=false
  let lastView='wood', lastX=0
  const renderer = new T.WebGLRenderer({antialias:true, alpha:true})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(36,1,.015,520)
  const canvas=renderer.domElement
  const controls=new OrbitControls(camera,canvas)
  controls.mouseButtons.LEFT=T.MOUSE.PAN
  controls.mouseButtons.RIGHT=T.MOUSE.ROTATE
  controls.minDistance=.36
  controls.maxDistance=300
  controls.maxPolarAngle=Math.PI*.489
  controls.zoomToCursor=true
  controls.screenSpacePanning=false
  controls.zoomSpeed=1.25
  const room=new RoomEnvironment()
  const pmrem=new T.PMREMGenerator(renderer)
  const env=pmrem.fromScene(room,.035)
  scene.environment=env.texture
  scene.environmentIntensity=.67
  pmrem.dispose()
  room.dispose()
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.98
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const key=new T.DirectionalLight(0xfff3e5,2.38)
  key.position.set(12,9,-7)
  key.target.position.set(15,0,1)
  key.castShadow=true
  key.shadow.mapSize.set(Math.min(renderer.capabilities.maxTextureSize,4096),1024)
  Object.assign(key.shadow.camera,{left:-17,right:17,top:7,bottom:-7,near:.1,far:28})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias=-.00015
  key.shadow.normalBias=.002
  const rim=new T.DirectionalLight(0xc5e3ff,1.28)
  rim.position.set(3,3,5)
  const plane=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:.21,color:0x273340}))
  plane.position.set(15,-.214,0)
  plane.rotation.x=-Math.PI/2
  plane.receiveShadow=true
  scene.add(key,key.target,rim,new T.HemisphereLight(0xfff8f6,0xcfd4d9,.51),plane)
  canvas.addEventListener('webglcontextlost',onLost)
  host.prepend(canvas)
  canvas.setAttribute('aria-label','Интерактивная модель. Щелчок по детали переносит её в центр. Перетаскивайте левой кнопкой для перемещения, правой для поворота. Колесо меняет масштаб.')
  let dirty=true,frame=0,mode='wood'
  let move:(Tween<T.Vector3>&{c:T.Vector3;d:T.Vector3})|null=null
  let route:Tween<number>|null=null
  let value=0, installation=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const world=new T.Vector3()
  const measure=host.parentElement!.querySelector<HTMLElement>('.track-measure')!
  let end=0, showLength=false
  function dimension(){
    measure.hidden=true
    if(!showLength||end<1||move||!['wood','follow'].includes(mode))return
    const {x:last,length,z}=data.rows[end-1]
    const a=world.set(last+.49,-.16,z+length/2).project(camera).clone()
    const b=world.set(last+.49,-.16,z-length/2).project(camera)
    if([a,b].some(p=>Math.max(Math.abs(p.x),Math.abs(p.y))>.96||p.z>1))return
    const dx=(b.x-a.x)*host.clientWidth/2,dy=(a.y-b.y)*host.clientHeight/2
    const width=Math.hypot(dx,dy)
    if(width<108)return
    measure.hidden=false
    Object.assign(measure.style,{left:50*(a.x+1)+'%',top:50*(1-a.y)+'%',width:width+'px',
      transform:'rotate('+Math.atan2(dy,dx)+'rad)'})
    measure.firstElementChild!.textContent=length.toFixed(2).replace('.',',')+' м'
  }
  function draw(now:number){
    frame=0
    if(move){
      const t=Math.min(1,(now-move.start)/move.duration)
      const u=t*t*(3-2*t)
      controls.target.lerpVectors(move.a,move.b,u)
      camera.position.lerpVectors(move.c,move.d,u)
      controls.update()
      if(t>=1)move=null
    }
    if(route){
      const t=Math.min(1,(now-route.start)/route.duration)
      value=T.MathUtils.lerp(route.a,route.b,t*t*(3-2*t))
      model?.route(value,overview)
      dirty=true
      if(t>=1)route=null
    }
    if(dirty)renderer.shadowMap.needsUpdate=true
    dirty=false
    renderer.render(scene,camera)
    dimension()
    if(move||route)request()
  }
  function request(){
    if(!frame)frame=requestAnimationFrame(draw)
  }
  function place(target:T.Vector3,delta:T.Vector3,animate:boolean){
    const dest=delta.clone().add(target)
    move=null
    if(animate&&!reduced){
      move={a:controls.target.clone(),b:target,c:camera.position.clone(),d:dest,
        start:performance.now(),duration:Math.min(820,370+Math.abs(target.x-controls.target.x)*18)}
    }else{
      controls.target.copy(target)
      camera.position.copy(dest)
      controls.update()
    }
    request()
  }
  function view(name:string,animate=true,x=0){
    if(!model)return
    const {p:project,plan,solo,rows,primary,middle,pitch,narrow}=data
    const ratio=camera.aspect
    const p=Math.max(1,1.12/ratio)
    const v=(a:number,b:number,c:number)=>new T.Vector3(a,b,c)
    mode=lastView=name
    lastX=x
    const single=name==='beam'||name==='end'
    overview=name==='all'&&!data.isKit
    model.route(value,overview)
    if(detail){release(detail);detail=undefined;dirty=true;animate=false}
    plane.position.y=model.ground-.002
    if(model.root.visible===single)dirty=true
    model.root.visible=!single
    if(single){
      const views=bearerDesign(data.item).views
      const part=name==='beam'?views[1]:views[views.length-1]
      detail=part.build()
      const box=new T.Box3().setFromObject(detail)
      const size=box.getSize(new T.Vector3())
      detail.position.copy(box.getCenter(new T.Vector3())).negate()
      plane.position.y=-size.y/2-.002
      scene.add(detail)
      dirty=true
      const direction=new T.Vector3(...part.camera).normalize()
      // Include depth in the fit, especially at the near end of a beam.
      const right=new T.Vector3().crossVectors(camera.up,direction).normalize()
      const up=new T.Vector3().crossVectors(direction,right)
      const slope=Math.tan(T.MathUtils.degToRad(camera.fov/2))
      let distance=controls.minDistance
      for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5]){
        const corner=v(x,y,z).multiply(size)
        const extent=Math.max(Math.abs(corner.dot(right))/ratio,Math.abs(corner.dot(up)))
        distance=Math.max(distance,corner.dot(direction)+extent*1.28/slope)
      }
      place(v(0,0,0),direction.multiplyScalar(distance),false)
      return
    }
    if(name==='all'){
      const vertical=ratio<1&&project.length>data.max-data.min
      const length=project.length, width=data.max-data.min
      const d=1.86*(vertical?Math.max(length,width/ratio):Math.max(length/ratio,width))
      place(v(length/2,0,(data.max+data.min)/2),vertical?v(-d*.015,d,0):v(0,d,d*.015),animate)
    }else if(solo){
      place(v(project.length/2,.01,rows[0].z),v(1,.67,.47).normalize().multiplyScalar(Math.max(4.5,8.35/ratio)),animate)
    }else if(name==='wood'){
      const portrait=ratio<1.55
      const short=project.layout==='trap'
      const near=project.length-(portrait?(short?3.15:4):1.55)
      const scale=short ? (portrait ? .89:.81):Math.max(1,rows[rows.length-1].length/5.25)
      place(v(near,-.1,middle(near)),(portrait?
        v(9.55,5.95,1.65).multiplyScalar(Math.max(1.05,1.24/ratio)):v(5.85,3.38,4.04)).multiplyScalar(scale),animate)
    }else if(name==='blade'){
      const slip=project.layout==='slip'
      const scale=slip?1.52:narrow?project.gauge/1.35:1
      const at=plan.toe+(project.layout==='stub' ? .25:.67*scale)
      const portrait=ratio<1.38
      const distance=portrait?Math.max(1.17,1.40/ratio):1.03
      place(v(at,.005,data.double?primary:middle(at)),v(-2.44,1.65,portrait ? .62:1.27).multiplyScalar(scale*Math.min(distance,2.1)),animate)
    }else if(name==='frog'||name==='center'){
      const center=name==='center'||project.layout==='scissors'
      const scale=center?1.85:narrow ? .68:1
      place(v(center?project.length/2:data.frog+.1,.07,center?0:data.frogZ),v(-1.36,2.05,.82).multiplyScalar(scale*Math.min(p,1.55)),animate)
    }else if(name==='fastener'){
      const row=rows.find(r=>r.x>=pitch&&r.z>=primary-.6)??rows[0]
      const z=row.seats[row.seats.length-1]
      place(v(row.x,.052,z+.05),v(-.43,.34,.55).multiplyScalar(Math.min(p,1.45)*(narrow ? .81:1)),animate)
    }else if(name==='install'){
      installation=x
      const smooth=(a:number,b:number)=>T.MathUtils.smoothstep(installation,a,b)
      const first=smooth(2.76,3.44),second=smooth(3.76,4.44)
      const last=data.steps.length-1
      const detail=smooth(last-.14,last+.48)
      const frog=plan.frog||project.length*.65
      const approach=Math.min(3.45,project.length*.35)
      const at=approach+(frog-approach)*(.58*first+.42*second)
      const seat=rows[Math.floor(frog/pitch)]
      const outer=seat.seats[seat.seats.length-1]
      const focus=v(at,.14,middle(at)).lerp(v(seat.x,.08,outer),detail)
      const offset=ratio<1.25?v(-6.2,4.2,1.1).multiplyScalar(Math.max(1,1.12/ratio)):v(-3.9,2.7,3)
      offset.multiplyScalar(1-.22*smooth(1.7,2.5)+.2*first+.15*second)
      offset.lerp(v(-1.28,.97,1.06).multiplyScalar(Math.min(p,1.6)),detail)
      place(focus,offset,animate)
    }else if(name==='follow'){
      const t=Math.min(1,x/4)
      const center=x-.68*t+.43*(1-t)
      const size=.79+.29*Math.min(1,x/project.length)
      const offset=ratio<1.25?v(6.6,5.45,1.55).multiplyScalar(Math.max(1,1.23/ratio)):v(5.1,4.55,3.75)
      place(v(center,-.1,middle(center)),offset.multiplyScalar(size),false)
    }else if(name==='inspect'){
      const delta=camera.position.clone().sub(controls.target)
      if(delta.length()>11)delta.setLength(6)
      const z=data.double?T.MathUtils.lerp(primary,-primary,x/project.length):middle(x)
      place(v(x,0,z),delta,animate)
    }
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    renderer.setPixelRatio(Math.min(2,Math.max(1.3,devicePixelRatio),Math.sqrt(4e6/(w*h))))
    renderer.setSize(w,h)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    if(!['follow','manual','inspect'].includes(mode)) view(mode,false,lastX)
    request()
  }
  // Only a stationary primary click focuses a part. OrbitControls owns the drag.
  const picker=new T.Raycaster()
  let press:T.Vector2|null=null
  canvas.addEventListener('pointerdown',e=>{
    press=e.pointerType==='mouse'&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey
      ? new T.Vector2(e.clientX,e.clientY) : null
  })
  canvas.addEventListener('pointermove',e=>{
    if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>4)press=null
  })
  canvas.addEventListener('pointercancel',()=>{press=null})
  canvas.addEventListener('pointerup',e=>{
    const start=press
    press=null
    if(!start||e.button!==0||Math.hypot(e.clientX-start.x,e.clientY-start.y)>4)return
    const rect=canvas.getBoundingClientRect()
    const pointer=new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
    picker.setFromCamera(pointer,camera)
    const parts:T.Object3D[]=[]
    scene.traverseVisible(o=>{
      if(o instanceof T.Mesh&&o.geometry.type!=='PlaneGeometry')parts.push(o)
    })
    const [hit]=picker.intersectObjects(parts,false)
    if(!hit)return
    const offset=camera.position.clone().sub(controls.target)
    hit.point.y=T.MathUtils.clamp(hit.point.y,-.12,.2)
    place(hit.point,offset,true)
  })
  controls.addEventListener('start',()=>{
    move=null
    mode='manual'
    host.dispatchEvent(new Event('manual'))
  })
  controls.addEventListener('change',()=>{
    if(!model)return
    const target=controls.target
    world.copy(target)
    target.x=T.MathUtils.clamp(target.x,detail?-3:0,detail?3:data.p.length)
    target.z=T.MathUtils.clamp(target.z,data.min,data.max)
    target.y=T.MathUtils.clamp(target.y,-.12,.2)
    camera.position.add(world.subVectors(target,world))
    host.style.setProperty('--x',100*target.x/data.p.length+'%')
    host.dispatchEvent(new CustomEvent('focusmove',{detail:target.x}))
    request()
  })
  const observer=new ResizeObserver(resize)
  observer.observe(host)
  function clear(){
    if(detail){release(detail);detail=undefined}
    model?.finish()
    if(model)release(model.root)
    model=undefined
    move=route=null
  }
  return {
    host,view,
    load(next:Layout,initial:string){
      clear()
      data=next
      value=0
      const length=data.p.length,mid=length/2,z=(data.min+data.max)/2
      const extent=Math.max(6,length/2+1.6)
      key.position.set(mid-2,12,-9+z)
      key.target.position.set(mid,0,z)
      Object.assign(key.shadow.camera,{left:-extent,right:extent,top:11,bottom:-11,near:.1,far:42})
      key.shadow.camera.updateProjectionMatrix()
      model=assembly(data)
      scene.add(model.root)
      plane.position.set(mid,model.ground-.002,z)
      dirty=true
      end=data.rows.length
      showLength=data.isKit
      mode='manual'
      resize()
      view(initial,false)
    },
    route(branch:boolean){
      route={a:value,b:branch?1:0,start:performance.now(),duration:reduced?1:900}
      request()
    },
    zoom(factor:number){
      move=null
      const delta=camera.position.clone().sub(controls.target)
      delta.setLength(T.MathUtils.clamp(delta.length()*factor,.36,300))
      place(controls.target.clone(),delta,false)
    },
    turn(a:number,b:number){
      const offset=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      offset.theta+=a
      offset.phi=T.MathUtils.clamp(offset.phi+b,.02,controls.maxPolarAngle)
      place(controls.target.clone(),new T.Vector3().setFromSpherical(offset),false)
    },
    reset(){view(lastView,true,lastX)},
    progress(steel:boolean,t:number,playing:boolean){
      if(!model)return
      const n=steel?data.rows.length:t
      model.lay(n,!steel&&playing)
      model.placeSteel(steel?t:0)
      end=Math.floor(n)
      showLength=!playing&&!steel
      dirty=true
      request()
    },
    dispose(){
      observer.disconnect()
      cancelAnimationFrame(frame)
      controls.dispose()
      clear()
      key.shadow.dispose()
      plane.geometry.dispose()
      plane.material.dispose()
      env.dispose()
      canvas.removeEventListener('webglcontextlost',onLost)
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
export type Viewer=ReturnType<typeof mountTrack>
