import * as T from 'three'

// Студийное освещение. Превью и GLB используют одну геометрию.
const material = new T.ShaderMaterial({
  uniforms: { head: {value:0}, diameter: {value:0} },
  vertexShader: `
    varying vec3 N, pos;
    void main() {
      pos=position;
      N=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec3 N, pos;
    uniform float head, diameter;
    float band(float q, float w) {return exp(-q*q/(w*w));}
    void main(){
      vec3 n=normalize(N);
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float y=r.y+.12*r.x;
      float v=.41+.22*n.y+.055*n.x+.095*n.z;
      v+=.29*band(y-.63,.27)+.14*band(y-.95,.15)+.25*band(y+.84,.24);
      v-=.23*band(y+.21,.35);
      v+=.10*band(y-.03,.064);
      v+=.19*band(r.x+.84,.22)+.1*band(r.x-.93,.12);
      v+=.1*pow(1.-abs(n.z),2.);
      float x=(pos.x-head)/diameter;
      float rho=(head < -90. ? length(pos.xz) : length(pos.yz))/diameter;
      v*=1.-.38*exp(-max(x,0.)*12.-max(rho-.5,0.)*12.)*step(-.02,x);
      v*=1.-.36*clamp((.495-rho)*15.,0.,1.)*step(.06,x);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      v+=.12*band(x+.55,.18)*pos.y/diameter+.12*band(x+.62,.05)*(.45+pos.z/diameter);
      v+=.055*grain+.012*sin(2200.*rho+grain*3.);
      gl_FragColor=vec4(vec3(.92,.983,1.04)*v,1.);
    }`
})

const renderer = new T.WebGLRenderer({antialias:true, alpha:true,preserveDrawingBuffer:true})
renderer.setSize(2304,2304)
window.renderBolt = async ({position,normal,index,p,angle}) => {
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setIndex(index)
  material.uniforms.head.value=p.nut ? -100 : (p.k-p.l)/2
  material.uniforms.diameter.value=p.d
  const scene=new T.Scene(), mesh=new T.Mesh(geo,material)
  scene.add(mesh)
  const [yaw,elevation]=angle.map(T.MathUtils.degToRad)
  mesh.rotation.y=yaw
  if(p.clamp) mesh.rotation.x=1.07
  mesh.rotation.z=p.nut ? 0 : p.clamp ? -.15 : p.kit ? .01 : -Math.atan(((p.D || p.s)-p.d)/2/p.l)
  mesh.rotation.order='YZX'
  const cam=new T.OrthographicCamera(-1,1,1,-1,.1,1500)
  cam.position.set(0,800*Math.sin(elevation),800*Math.cos(elevation))
  cam.lookAt(0,0,0)
  cam.updateMatrixWorld()
  mesh.updateMatrixWorld()
  const transform=cam.matrixWorldInverse.clone().multiply(mesh.matrixWorld)
  const box=new T.Box3(),world=new T.Box3(),v=new T.Vector3()
  for(let i=0;i<position.length;i+=3){
    box.expandByPoint(v.fromArray(position,i).applyMatrix4(transform))
    world.expandByPoint(v.fromArray(position,i).applyMatrix4(mesh.matrixWorld))
  }
  const size=box.getSize(v),width=Math.max(size.x/.894,size.y/(p.nut ? .637 : .625))
  const center=box.getCenter(v)
  cam.left=center.x-width/2;cam.right=cam.left+width
  cam.top=center.y+width*.50;cam.bottom=cam.top-width
  cam.updateProjectionMatrix()
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=canvas.height=1536
  ctx.scale(1.28,1.28)
  ctx.fillStyle='white';ctx.fillRect(0,0,1200,1200)
  const shadow=geo.clone(),a=shadow.attributes.position
  for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld)
    a.setXYZ(i,v.x+.23*(v.y-world.min.y),world.min.y,v.z-.17*(v.y-world.min.y))
  }
  const shade=new T.Mesh(shadow,new T.MeshBasicMaterial({color:0x142738,side:T.DoubleSide}))
  scene.add(shade);mesh.visible=false
  renderer.render(scene,cam)
  for(const [blur,opacity,offset] of [[53,.13,12],[23,.11,3],[8,.035,0]]){
    ctx.filter='blur('+blur+'px)';ctx.globalAlpha=opacity
    ctx.drawImage(renderer.domElement,0,offset,1200,1200)
  }
  ctx.filter='none';ctx.globalAlpha=1
  shade.visible=false;mesh.visible=true
  renderer.render(scene,cam)
  ctx.drawImage(renderer.domElement,0,0,1200,1200)
  const small=document.createElement('canvas')
  small.width=small.height=288
  const sc=small.getContext('2d')
  sc.imageSmoothingQuality='high'
  sc.drawImage(canvas,0,0,288,288)
  await Promise.all([document.fonts.load('850 95px Inter','М16×70'),document.fonts.load('720 46px Inter','ГОСТ 7798-70')])
  function label(c,text,x,y,size,color,align='left',weight=720){
    c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px Inter, Arial'
    c.letterSpacing=(-size*.037)+'px'
    c.fillText(text,x,y)
  }
  label(ctx,p.nut?'Гайка М20':p.drawing.code,67,133,98,'#182937','left',850)
  label(ctx,p.drawing.standard || "Стыковой болт",1132,130,48,'#e75609','right')
  label(ctx,p.caption ?? (p.D ? (p.kit ? (p.d===16?'Болт с гайкой':'Болт с гайкой и шайбой') : 'Без гайки и шайбы') : 'Длина резьбы '+p.b+' мм'),69,1130,42,'#526776')
  label(ctx,'#ПроРельс',1132,1130,42,'#88969f','right')
  label(sc,p.drawing.code,15,43,38,'#182937','left',850)
  label(sc,'#ПроРельс',273,272,18,'#798b99','right')
  geo.dispose();shadow.dispose();shade.material.dispose()
  return [canvas.toDataURL('image/webp',.94),small.toDataURL('image/webp',.94)]
}
