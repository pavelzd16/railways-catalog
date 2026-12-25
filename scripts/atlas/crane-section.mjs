// ГОСТ Р 53866-2010, рис. 1–2, табл. 1–2. Начало координат в середине низа подошвы.
// Все построения в мм. Округление только при выводе.
const {sqrt, hypot, atan, atan2, cos, sin, PI} = Math
const halfPi = PI / 2
const polar = ([x,y],r,t) => [x+r*cos(t),y+r*sin(t)]
const mirror = ([x,y]) => [-x,y]
const formatMm = x => String(+x.toFixed(2)).replace('.',',')
const pt = p => p.map(n => +n.toFixed(5)).join(' ')
function angle(t) {
  const s = Math.round(t*180/PI*3600)
  return Math.floor(s/3600)+'°'+String(Math.floor(s/60)%60).padStart(2,'0')+'′'+String(s%60).padStart(2,'0')+'″*'
}

export function craneGeometry(rows) {
  const get = name => rows.find(([key])=>key===name)[1]
  const number = s => Number(String(s).replace(',','.'))
  const val = name => number(get(name))
  const parts = name => get(name).split(' / ').map(number)
  const H=val('Высота рельса'), b=val('Ширина головки b')/2, b1=val('Ширина головки b₁')/2
  const tapered=rows.some(([key])=>key==='Толщина шейки S₁')
  const w=val(tapered?'Толщина шейки S₁':'Толщина шейки')/2, f=val('Ширина подошвы')/2
  const h=H-val('Головка h₁'), k=val('Подошва h₂'), edge=val('Перо h₄')
  const R=val('Радиус поверхности катания'), [ra,rb]=parts('Радиусы Rₐ / Rб')
  const [r,r1,r2]=parts('Радиусы r / r₁ / r₂')
  const m=(b1-b)/(H-h), n=(k-edge)/f
  const slope=atan(m), foot=atan(n)
  // Продолжение дуги RБ пересекает продолжение грани 1:10 на уровне h.
  const w2=tapered?val('Толщина шейки S₂')/2:w
  const under=tapered?H-val('Высота h₃'):h
  const A=[w+ra,k-n*(w+ra)+ra*hypot(1,n)]
  const B=[w2+rb,h-sqrt(rb**2-(w2+rb-b1)**2)]
  let tilt=0
  if(tapered){
    // КР70. Решаем по общей касательной дуг RА, RБ с толщинами S₁ и S₂.
    for(let i=0;i<8;i++){
      A[0]=w+ra*cos(tilt)
      B[0]=w2+rb*cos(tilt)
      A[1]=k-n*A[0]+ra*hypot(1,n)
      B[1]=under+n*B[0]-rb*hypot(1,n)
      tilt=atan((w2-w)/(B[1]-A[1]))
    }
  }else if(B[1]<A[1]){
    // КР140. Прямой участок исчезает. RБ касается RА изнутри,
    // проходит через (b₁/2,h) и не меняет минимальную толщину S.
    const d=hypot(b1-A[0],h-A[1]), dr=rb-ra
    tilt= Math.acos((d*d+dr*dr-rb*rb)/(2*d*dr))-atan2(h-A[1],b1-A[0])
    B.splice(0,2,...polar(A,dr,-tilt))
  }
  const atA=polar(A,ra,PI-tilt), atB=B[1]<A[1]?atA:polar(B,rb,PI-tilt)
  const O=[0,H-R]
  // Центры обеих дуг r лежат на прямой, смещённой от грани внутрь на r.
  function fillet([x,y],distance,side) {
    const d=(b+m*(H-y)-x)*cos(slope)-r
    const l=side*sqrt(distance**2-d**2)
    return [x+d*cos(slope)-l*sin(slope),y+d*sin(slope)+l*cos(slope)]
  }
  const U=fillet(O,R-r,1)
  const lx=(b+m*(H-under-r*hypot(1,n))-r*hypot(1,m))/(1+m*n)
  const L=tapered?[lx,under+n*lx+r*hypot(1,n)]:fillet(B,rb+r,1)
  const alpha=atan2(U[0],U[1]-O[1]), beta=tapered?halfPi-foot:atan2(L[1]-B[1],B[0]-L[0])
  const onHead=polar(L,r,-beta)
  const F=[f-r1,k-n*(f-r1)-r1*hypot(1,n)]
  const D=[f-r2,r2]
  const top=polar(O,R,halfPi-alpha), upper=polar(U,r,slope), lower=polar(L,r,slope)
  const joint=polar(B,rb,PI-beta), heel=polar(A,ra,1.5*PI-foot), toe=polar(F,r1,halfPi-foot)
  const axis=val('Центр тяжести от основания')
  return {tapered,under,tilt,onHead,atA,atB,w2,H,b,b1,w,f,h,k,edge,R,ra,rb,r,r1,r2,slope,foot,alpha,beta,O,U,L,B,A,F,D,top,upper,lower,joint,heel,toe,axis}
}

export function craneSection(rows) {
  const g=craneGeometry(rows)
  // Общая высота на листе — 130 единиц чертежа. Подписи выводим в мм.
  const unit=g.H/130
  const {slope,foot,alpha,beta,tilt,tapered}=g
  const {H,b,b1,w,w2,f,h,k,edge,R,ra,rb,r,r1,r2,U,L,B,A,F,D,top,upper,lower,joint,heel,toe,axis,atA,atB,onHead,under}=
    Object.fromEntries(Object.entries(g).map(([key,v])=>[key,Array.isArray(v)?v.map(t=>t/unit):v/unit]))
  const fmt=x=>formatMm(x*unit),ref=x=>fmt(x)+'*'
  const ink='#14364e',blue='#215979',light='#718fa2',orange='#af410b'
  const arc=(radius,end,ccw=0)=>'A'+radius+' '+radius+' 0 0 '+ccw+' '+pt(end)
  const outline='M'+pt(mirror(top))+arc(R,top)+arc(r,upper)+'L'+pt(lower)+arc(r,onHead)+(tapered?'L'+pt(joint):'')
    +arc(rb,atB,1)+'L'+pt(atA)+arc(ra,heel,1)+'L'+pt(toe)+arc(r1,[f,F[1]])
    +'L'+pt([f,r2])+arc(r2,[D[0],0])+'H'+(-D[0])+arc(r2,[-f,r2])+'V'+F[1]
    +arc(r1,mirror(toe))+'L'+pt(mirror(heel))+arc(ra,mirror(atA),1)+'L'+pt(mirror(atB))
    +arc(rb,mirror(joint),1)+(tapered?'L'+pt(mirror(onHead)):'')+arc(r,mirror(lower))+'L'+pt(mirror(upper))+arc(r,mirror(top))+'Z'
  let s='<g class="supplement" transform="translate(493 979) scale(5.1 -5.1)" stroke-linejoin="round">'
  s+='<defs><pattern id="krHatch" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#f3f8fa"/><path d="M0 0L3 3" stroke="#ccdae2" stroke-width=".2"/></pattern></defs>'
  s+='<path d="'+outline+'" fill="url(#krHatch)" stroke="'+ink+'" stroke-width=".78"/>'
  let labels=''
  function path(d,color=light,width=.22,dash=''){
    s+='<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="none"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'
  }
  const line=(p,q,...args)=>path('M'+pt(p)+'L'+pt(q),...args)
  function label(x,y,value,size=4.25,color=ink,vertical=false){
    labels+='<text transform="translate('+pt([x,y])+')'+(vertical?' rotate(90)':'')+' scale(1 -1)" text-anchor="middle" font-size="'+size+'" font-weight="600" fill="'+color+'" paint-order="stroke" stroke="white" stroke-width="1">'+value+'</text>'
  }
  function arrow(p,t,color=blue,len=2.35){
    s+='<path d="M'+pt(p)+'L'+pt(polar(p,len,t+.19))+'L'+pt(polar(p,len,t-.19))+'Z" fill="'+color+'"/>'
  }
  function span(x1,x2,y,value,at=(x1+x2)/2){
    line([x1,y],[x2,y],blue,.29)
    arrow([x1,y],0);arrow([x2,y],PI)
    label(at,y+1,value,String(value).includes('*')?4.1:4.9)
  }
  function width([x,y],level,value=ref(2*x)){
    for(const i of [-x,x])line([i,y],[i,level+Math.sign(level-y)*1.6])
    span(-x,x,level,value)
  }
  function height(x,p,q,value=ref(q[1]-p[1]),offset=0){
    const y=p[1],z=q[1]
    line(p,[x+Math.sign(x-p[0])*1.5,y]);line(q,[x+Math.sign(x-q[0])*1.5,z])
    const short=z-y<12
    line([x,short?y-3:y],[x,short?(y+z)/2+offset+7:z],blue,.29)
    arrow([x,y],short?-halfPi:halfPi);arrow([x,z],short?halfPi:-halfPi)
    label(x-1,(z+y)/2+offset,value,String(value).includes('*')?4.05:4.6,ink,true)
  }
  function call(p,x,y,value,len=11,color=orange){
    const q=[x+Math.sign(p[0]-x)*len/2,y]
    path('M'+pt(p)+'L'+pt(q)+'H'+(2*x-q[0]),color,.3)
    arrow(p,atan2(y-p[1],q[0]-p[0]),color)
    label(x,y+1,value,4.25,color)
  }
  // Дуги углов привязаны к центрам соответствующих скруглений.
  function sweep(o,t,u,radius,x,y){
    for(const a of [t,u])line(o,polar(o,radius+1.6,a),light,.22)
    const p=polar(o,radius,t),q=polar(o,radius,u)
    path('M'+pt(p)+arc(radius,q,1),blue,.3)
    arrow(p,t+halfPi+.07,blue,1.8);arrow(q,u-halfPi-.07,blue,1.8)
    const mid=polar(o,radius,(t+u)/2)
    line(mid,[x+Math.sign(mid[0]-x)*(u-t===halfPi?4:10),y],blue,.25)
    label(x,y,u-t===halfPi?'90°*':angle(u-t),3.95,blue)
  }
  line([0,-29],[0,134],orange,.3,'5 1 1 1')
  line([-82,axis],[55,axis],orange,.3,'5 1 1 1')
  label(-66,axis+1,'X',4,orange);label(53,axis+1,'X',4,orange)
  label(3,132,'Y',4,orange);label(8,-28.5,'Y',4,orange)
  for(const p of [U,L,B,A,F,D]){
    for(const [x,y] of [p,mirror(p)]){
      line([x-1.6,y],[x+1.6,y],blue,.24);line([x,y-1.6],[x,y+1.6],blue,.24)
    }
  }
  for(const i of [-1,1]){
    line([b*i,H],[b1*i,h],light,.26,'1 1')
    if(tapered)line([0,under],[b1*i,h],light,.25,'2 1')
    line([0,k],[f*i,edge],light,.25,'2 1')
  }
  // Головка. Отдельно показаны хорды и расстояния между центрами r.
  width([b1,h],153,fmt(2*b1));width([b,H],146,fmt(2*b));width(top,139)
  width(U,U[1]);width(upper,114);width(lower,107);width(L,100);width(onHead,93)
  if(tapered){
    width(joint,86)
    height(61,[0,under],[b,H],fmt(H-under))
    call([28,under+28/4],37,81,'1:4')
  }
  const tick=polar([0,H-R],R+31,halfPi-alpha)
  for(const i of [-1,1])line([i*top[0],top[1]],[i*tick[0],tick[1]])
  const end=polar([0,H-R],R+29,halfPi-alpha)
  path('M'+pt(mirror(end))+arc(R+29,end),blue,.3)
  arrow(mirror(end),alpha);arrow(end,PI-alpha)
  label(0,160,angle(2*alpha),4.15,blue)
  height(Math.max(52,b1+5),[b1,h],[b,H],fmt(H-h))
  for(const [i,p] of [onHead,L,lower,U,upper,top,[b,H]].entries()){
    const x=71+i*7
    height(x,[f,0],p,i===6?fmt(H):ref(p[1]))
  }
  height(-84,[-f,0],[0,axis],fmt(axis))
  height(-84,[0,axis],[-b,H],fmt(H-axis))
  height(-76,[-f,0],mirror(B));height(-68,[-f,0],mirror(A))
  const wide=b>50
  height(wide?-37:-29,[0,k],tapered?[0,under]:[-b1,h],ref(under-k),13)
  // Шейка и проекции центров сопряжений.
  if(tapered){
    span(-w,w,atA[1],fmt(2*w))
    span(-w2,w2,atB[1],fmt(2*w2))
  }else span(-w,w,48,fmt(2*w))
  line(mirror(B),[-B[0],60]);span(-B[0],0,58,ref(B[0]),tapered?-20:wide?-14:-23)
  line(mirror(A),[-A[0],37]);span(-A[0],0,tapered?34:38,ref(A[0]),tapered?-20:-10)
  height(9,[0,0],[0,k],fmt(k))
  height(44,[f,0],heel)
  height(55,[f,0],[f,edge],fmt(edge),16)
  height(-45,[-f,0],mirror(toe),ref(toe[1]),16)
  height(-53,[-f,0],mirror(F),ref(F[1]),18)
  height(-61,[-f,0],mirror(D),ref(r2),19)
  for(const x of [-w,w])line([x,atA[1]],[x,3],light,.2,'2 1')
  span(-f,-w,5,ref(f-w),-31);span(w,f,5,ref(f-w),30)
  width(heel,-6);width(F,-12);width(toe,-18);width(D,-24);width([f,0],-30,fmt(2*f))
  sweep(mirror(U),halfPi+alpha,PI-slope,14,wide?-72:-62,138)
  sweep(mirror(L),PI-slope,PI+beta,14,wide?-72:-62,91)
  sweep(mirror(B),tilt,beta,15,-58,78)
  sweep(mirror(A),foot-halfPi,tilt,10,wide?-62:-54,35)
  sweep(F,0,halfPi-foot,11,41,31)
  sweep(D,-halfPi,0,6,76,-7)
  call(polar(U,r,1),60,136,'R'+fmt(r))
  call([-b-16*Math.tan(slope),H-16],wide?-69:-59,112,'1:10',14)
  call(polar(L,r,-.55),wide?64:55,85,'R'+fmt(r))
  if(tapered)call([-12,H-R+sqrt(R**2-12**2)],-47,151,'R'+fmt(R),13)
  else call([12,H-R+sqrt(R**2-12**2)],17,83,'R'+fmt(R),13)
  call(polar(B,rb,PI-.39),41,70,'R'+fmt(rb))
  call(polar(A,ra,PI+.36),32,48,'R'+fmt(ra))
  const pick=(heel[0]+toe[0])/2
  call([pick,k-pick*Math.tan(foot)],33,23,'1:4')
  call(polar(F,r1,.55),81.5,26,'R'+fmt(r1))
  call(mirror(polar(D,r2,-.69)),-76,-8,'R'+fmt(r2))
  return s+labels+'</g>'
}
