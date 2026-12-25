// Координаты сечения в мм от оси подошвы. Координаты надписей и размерных линий
// в единицах листа. Исходная полилиния используется только для контура и привязки стрелок.
const fmt=n=>typeof n==='number'?String(+n.toFixed(5)).replace('.',','):n
const ref=(v,places=2)=>fmt(+v.toFixed(places))+'*'
const num=n=>Number(String(n).replace('≈','').replace(',','.'))
const point=([x,y])=>[+x.toFixed(3),+y.toFixed(3)].join(' ')
const ink='#14364e',blue='#215979',light='#7693a6',orange='#af410b'
const rad=Math.PI/180
function dms(t){
  const n=Math.round(t/rad*3600)
  return Math.floor(n/3600)+'°'+String(Math.floor(n/60)%60).padStart(2,'0')+'′'+String(n%60).padStart(2,'0')+'″*'
}
export function dimensionedRail(d,raw,rows){
  const code=d.code, data=Object.fromEntries(rows), get=k=>num(data[k])
  const [H,K,B,W,neck]=rows.slice(0,5).map(row=>num(row[1]))
  const main=/^Р(50|65|75)$/.test(code),mine=/^Р(38|43)$/.test(code),is43=code==='Р43'
  const f=B/2, b=K/2, w=W/2, head=get('Высота головки по оси'), root=H-head-neck
  const mx=540,base=813,scale=535/H
  const X=x=>mx+x*scale,Y=y=>base-y*scale,P=([x,y])=>[X(x),Y(y)]
  const path=raw.match(/<path d="([^"]+)"[^>]*fill="url\(#/)[1]
  const points=Array.from(path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g),m=>[+m[1],+m[2]])
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const x0=(Math.max(...xs)+Math.min(...xs))/2,y0=Math.max(...ys),unit=(y0-Math.min(...ys))/H
  if(Math.abs((Math.max(...xs)-Math.min(...xs))/unit-B)>.01)throw Error('Контур '+code)
  const contour=points.map(([x,y])=>P([(x-x0)/unit,(y0-y)/unit]))
  let s='<g class="supplement" stroke-linejoin="round"><defs><pattern id="sectionLines" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="#f3f8fa"/><path d="M0 13L13 0" stroke="#cadbe4" stroke-width="1"/></pattern></defs>'
  let labels=''
  const line=(p,q,color=light,width=1.15,dash='')=>{
    s+='<path d="M'+point(p)+'L'+point(q)+'" stroke="'+color+'" stroke-width="'+width+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'
  }
  function text(x,y,value,size=20,color=ink,v=false){
    labels+='<text transform="translate('+point([x,y])+')'+(v?' rotate(-90)':'')+'" text-anchor="middle" font-size="'+size+'" fill="'+color+'" font-weight="600" paint-order="stroke" stroke="white" stroke-width="5">'+fmt(value)+'</text>'
  }
  function arrow([x,y],a,color=blue,len=11){
    const corner=t=>point([x+len*Math.cos(t),y+len*Math.sin(t)])
    s+='<path d="M'+point([x,y])+'L'+corner(a-.19)+'L'+corner(a+.19)+'Z" fill="'+color+'"/>'
  }
  function dim(p,q,v,value,at){
    const i=v?1:0,len=Math.abs(q[i]-p[i]),a=v?-Math.PI/2:0
    const small=len<29,extra=small?16:0,dx=v?0:extra,dy=v?extra:0
    line([p[0]-dx,p[1]+dy],[q[0]+dx,q[1]-dy],blue,1.45)
    arrow(p,a+(small?Math.PI:0));arrow(q,a+(small?0:Math.PI))
    const pos=at??(p[i]+q[i])/2
    text(v?p[0]-5:pos,v?pos:p[1]-5,value,String(value).includes('*')?19:21,ink,v)
  }
  function h(x1,x2,y,value,from,at){
    for(const x of [x1,x2])if(from!=null)line(P([x,from]),[X(x),y+Math.sign(y-Y(from))*7])
    dim([X(x1),y],[X(x2),y],false,value,at)
  }
  function v(x,lo,hi,value,from,at){
    for(const y of [lo,hi])if(from!=null)line(P([from,y]),[x+Math.sign(x-X(from))*7,Y(y)])
    dim([x,Y(lo)],[x,Y(hi)],true,value,at)
  }
  const width=(half,level,y,value)=>h(-half,half,y,value,level)
  function call(x,y,tx,ty,value){
    const [a,b]=P([x,y])
    let closest,dist=Infinity
    for(let i=1;i<contour.length;i++){
      const [u,v]=contour[i-1],dx=contour[i][0]-u,dy=contour[i][1]-v
      const t=Math.max(0,Math.min(1,((a-u)*dx+(b-v)*dy)/(dx*dx+dy*dy||1)))
      const p=[u+t*dx,v+t*dy],gap=Math.hypot(a-p[0],b-p[1])
      if(gap<dist){dist=gap;closest=p}
    }
    const half=String(value).length*6.2+5, q=[tx+Math.sign(a-tx)*half,ty]
    line(closest,q,orange,1.5);line(q,[2*tx-q[0],ty],orange,1.5)
    arrow(closest,Math.atan2(ty-closest[1],q[0]-closest[0]),orange)
    text(tx,ty-5,value,20,orange)
  }
  function angle(x,y,slope,up,labelX,labelY){
    const a=Math.atan(1/slope),dir=up?-1:1,center=P([x,y])
    const ray=(r,t)=>[center[0]+r*Math.cos(t),center[1]+dir*r*Math.sin(t)]
    const radius=75
    for(const t of [0,a])line(center,ray(radius+8,t))
    const start=ray(radius,0),end=ray(radius,a)
    s+='<path d="M'+point(start)+'A75 75 0 0 '+(up?0:1)+' '+point(end)+'" stroke="'+blue+'" stroke-width="1.5" fill="none"/>'
    arrow(start,dir*(Math.PI/2+.05),blue,6);arrow(end,dir*(a-Math.PI/2-.05),blue,6)
    line(ray(radius,a/2),[labelX-48,labelY-4],blue)
    text(labelX,labelY,dms(a),18,blue)
  }
  function axis(y,tx,ty,title,color){
    line([60,Y(y)],[1064,Y(y)],color,1.3,'16 4 3 4')
    text(tx,ty,title,18,color)
  }
  const edge=get('Высота пера подошвы')||get('Высота пера')
  const footSlope=main?4:mine?3:({Р8:3.5,Р11:2.78,Р18:1.804,Р24:4.49})[code]
  const narrow=!main&&!mine&&code!=='Р33'
  if(narrow)rebuildNarrow(code,H,b,w,f,root,head,footSlope,P,contour)
  s+='<path d="M'+contour.map(point).join('L')+'Z" fill="url(#sectionLines)" stroke="'+ink+'" stroke-width="3.5"/>'
  line([mx,254],[mx,922],orange,1.4,'18 5 3 5')
  if(code==='Р33'){
    // Каталог 2025 года не задаёт положения осей сопряжений и радиусы.
    width(b,H,163,K)
    h(-b,0,205,ref(b),H);h(0,b,205,ref(b),H)
    v(89,0,H,H,-b)
    h(-w,w,534,W)
    h(0,w,588,ref(w),null,615)
    for(const sign of [-1,1]){
      const project=(a,b,y,n,level)=>h(...(sign<0?[-b,-a]:[a,b]),y,ref(n),level)
      project(w,b,452,b-w,H-27)
      project(w,f,689,f-w,edge)
      project(b,f,235,f-b,edge)
      project(0,f,855,f,0)
    }
    width(f,0,903,B)
    v(983,0,edge,edge,f,751)
    line(P([b,H]),P([f,H]))
    v(1039,edge,H,ref(H-edge),f)
    text(838,494,'Высота шейки',20,blue)
    text(838,530,neck+' мм',25)
    text(540,939,'Справочное сечение. Сопряжения показаны условно.',18,blue)
    return s+labels+'</g>'
  }
  for(const sign of [-1,1]){
    line(P([0,H-head]),P([sign*b,H-head+b/footSlope]),light,1.2,'6 4')
    const stop=mine?get('От оси до перелома подошвы'):main?f:({Р8:f,Р11:16.65,Р18:18.05,Р24:f})[code]
    line(P([0,root]),P([sign*stop,root-stop/footSlope]),light,1.2,'6 4')
  }
  const webHeight=H-head
  if(main){
    // Рис. Г.1–Г.3, Ж.2 и таблица Ж.1. У размеров для шаблонов своя точность.
    const template=d.sheets.find(sheet=>sheet.id.endsWith('-shablony'))
    const vals=template.rows.map(([,value])=>value)
    const [I,II,III,IV,V,VI,VII,VIII,IX,Xw,XI,XII,XIII,XIV,XV,XVI,XVII,XVIII]=vals.map(num)
    if(Math.abs(H-IV-III-XVIII)>.011)throw Error('Размеры III, IV, XVIII '+code)
    const mid=H-get('До линии центров радиусов от верха'),cg=get('От подошвы до центра тяжести')
    const hole=get('От подошвы до оси отверстий'),torsion=get('Центр кручения от подошвы')
    const [upper,lower]=data['Переходы к шейке'].split(', ')
    const [rTop,rLow]=data['Боковая поверхность шейки'].split(' / ')
    const down=num(data['Высота сопряжения дуг']),touch=num(data['От оси до касания с уклоном'])
    const wHi=w+XIII,wLo=w+Xw, y6=down+VII,y5=XVI+VIII
    const y3=H-XVIII-VI
    width(V/2,y3,153,K)
    width(II/2,IV,187,II)
    const A=data['Ширина A по границе R500 / R80'], C=data['Ширина B по границе R80 / R15']
    width(I/2,H-XVIII,221,C)
    width(num(A)/2,H,255,A)
    v(68,0,H,H,-f)
    v(106,0,root,root,0);v(106,root,webHeight,neck,0);v(106,webHeight,H,head,0)
    v(144,0,cg,cg,0);v(144,mid,H,fmt(H-mid),0)
    v(182,0,torsion,torsion,0)
    axis(cg,327,Y(cg)-12,'Центр тяжести',blue)
    line([142,Y(mid)],[767,Y(mid)],light,1.45,'14 5')
    text(370,Y(cg)-41,'Линия центров дуг',18,blue)
    text(354,Y(torsion)+20,'Центр кручения',18,blue)
    if(hole){
      axis(hole,745,Y(hole)+24,'Ось отверстий Ø'+get('Диаметр болтового отверстия'),orange)
      v(1029,0,hole,hole,0)
    }
    v(1068,0,IV,vals[3],II/2)
    v(1029,IV,H,fmt(H-IV),II/2,239)
    v(991,H-XVIII,H,vals[17],I/2,235)
    v(953,IV,H-XVIII,vals[2],II/2,226)
    v(915,y3,H-XVIII,vals[5],V/2)
    v(991,XVII,XVII+IX,vals[8],XII)
    v(953,XVI,y5,vals[7],touch)
    v(915,down,y6,vals[6],wHi)
    v(877,0,down,data['Высота сопряжения дуг'],wLo)
    v(837,0,XVI,vals[15],touch,764)
    v(953,0,XVII,vals[16],XII,761)
    v(991,0,edge,edge,f,754)
    v(220,mid,webHeight,ref(webHeight-mid),0)
    v(220,root,mid,ref(mid-root),0)
    h(-w,w,Y(mid)-29,W)
    h(-II/2,-II/2+XV,314,vals[14],IV,480)
    h(-w-XIV,-w,356,vals[13],y5,472)
    h(w,wHi,Y(y6),vals[12],mid,627)
    h(w,wLo,Y(down),vals[9],mid,638)
    h(-wHi,wHi,Y(y6),ref(2*wHi),null,461)
    h(-wLo,wLo,Y(down),ref(2*wLo),null,461)
    v(258,down,mid,ref(mid-down),-wLo)
    v(258,mid,y6,ref(y6-mid),-wHi)
    h(-w-XI,-w,774,vals[10],XVI,480)
    h(0,touch,775,data['От оси до касания с уклоном'],XVI,613)
    h(0,XII,846,vals[11],XVII)
    h(-f,0,846,ref(f),0)
    width(f-2,0,881,ref(B-4));width(f,0,918,B)
    call(-b+4,H-5,320,251,'R15')
    call(-II/2,IV-5,301,318,'1:20')
    call(4,H,723,201,'R500')
    call(I/2-3,H-XVIII,772,235,'R80')
    call(b-1,y3-3,771,334,'R5')
    call(-w-7,y5,318,371,'1:4')
    call(-w-3,y6+3,323,422,upper)
    call(w+2,y6-7,706,461,rTop)
    call(w+1,down+6,726,652,rLow)
    call(-w-6,down-11,364,650,lower)
    call(-f+22,root-(f-22)/4,253,731,'1:4')
    call(f-1,edge,811,709,'R4')
    call(-f+1,1,245,854,'R2')
    angle(0,root,4,false,704,724)
    angle(0,webHeight,4,true,755,390)
    text(538,945,'Шаблоны по рис. Ж.2 и табл. Ж.1. Знак ≈ и звёздочка обозначают расчётные размеры.',17,blue)
  }
  if(mine||narrow){
    const gauge=gauges[code]
    const axisHeight=root+neck/2
    const neutral=mine?get('Нейтральная ось на чертеже от низа'):gauge.neutral
    const cap=mine?13:gauge.cap, radius=mine?300:gauge.crown
    const corner=mine?(is43?2:4):gauge.corner
    const footEdge=mine?edge:gauge.edge
    const bend=mine?get('От оси до перелома подошвы'):gauge.bend
    const toe=mine?4:gauge.toe
    const [upper,lower]=mine?(is43?[12,15]:[7,7]):[5,5]
    const chord=radius?(b-cap)*radius/(radius-cap):b-cap
    const sag=radius?radius-Math.sqrt(radius**2-chord**2):0
    const ySide=radius?H-radius+Math.sqrt((radius-cap)**2-(b-cap)**2):H-cap
    const low=webHeight+(b-corner)/footSlope+corner*Math.hypot(1,1/footSlope)
    const reach=webHeight+b/footSlope
    width(b,low,157,K)
    h(-b,0,189,ref(b),H);h(0,b,189,ref(b),H)
    width(gauge?.chord?gauge.chord/2:chord,H-sag,223,is43?'46*':gauge?.chord||ref(2*chord))
    if(radius)width(b-cap,ySide,257,ref(2*(b-cap)))
    width(b-corner,low,Y(low)-5,ref(2*(b-corner)))
    v(70,0,H,H,-f)
    v(108,0,neutral,neutral,0)
    v(108,neutral,H,code==='Р8'?fmt(H-neutral):ref(H-neutral),-b)
    v(146,0,axisHeight,fmt(axisHeight),0)
    v(146,axisHeight,H,fmt(H-axisHeight),-b)
    v(184,0,root,fmt(root),0)
    v(184,root,webHeight,neck,0)
    v(184,webHeight,H,head,0)
    v(222,root,axisHeight,neck/2,0)
    v(222,axisHeight,webHeight,neck/2,0)
    axis(neutral,341,Y(neutral)-9,'Нейтральная ось',blue)
    axis(axisHeight,341,Math.max(Y(axisHeight),Y(neutral))+23,'Ось отверстий',orange)
    const dy=(Y(axisHeight)-Y(neutral))
    h(-w,w,Y(axisHeight)+(dy>0?0:-17),W)
    // Уровни, отмеченные на исходном чертеже как справочные, даём
    // с опубликованной точностью, не используем как точки касания.
    const drop=is43?13.9:mine?H-ySide:gauge.drop
    const flat=is43?30.4:mine?H-low:gauge.flat
    v(1066,H-drop,H,ref(drop),b,224)
    v(1028,H-flat,H,ref(flat),b)
    if(!is43)v(990,mine?reach:H-gauge.side,H,mine?ref(H-reach):gauge.side,b)
    v(952,webHeight,H-flat,ref(head-flat),b,427)
    if(radius)v(914,H-sag,H,is43?'0,9*':ref(sag),chord,243)
    if(radius)v(876,is43?H-drop:ySide,H-sag,is43?'13*':ref(H-sag-ySide),b,228)
    v(838,is43?H-flat:low,is43?H-drop:ySide,is43?'16,5*':ref(ySide-low),b)
    if(narrow){
      v(800,H-gauge.low,H,ref(gauge.low),b,235)
      v(1066,0,gauge.heel,ref(gauge.heel),w,742)
      const m=1/footSlope
      const xHead=b-corner+corner/Math.hypot(1,footSlope)
      const xToe=f-toe, n=bend?(root-m*bend-footEdge)/(f-bend):m
      const yToe=(bend?footEdge:root-m*f)+n*toe-toe*Math.hypot(1,n)
      const tangent=xToe+toe*n/Math.hypot(1,n)
      width(xHead,webHeight+m*xHead,315,ref(2*xHead))
      width(tangent,yToe+toe/Math.hypot(1,n),803,ref(2*tangent))
      v(914,0,yToe,ref(yToe),f,749)
      if(code==='Р24'){
        v(989,axisHeight-11,axisHeight+11,22,w)
        v(951,axisHeight-11,axisHeight,11,w,664)
        call(-w,63,350,435,'R150')
        call(w,28,720,660,'R150')
      }else{
        const x=w+5, rise=5*Math.hypot(1,m)-x*m
        v(989,root+rise,webHeight-rise,ref(neck-2*rise),w)
        v(951,0,root+rise,ref(root+rise),w,714)
        v(878,0,webHeight-rise,ref(webHeight-rise),w,599)
        h(-x,x,Y(root+rise),ref(2*x),null,449)
        if(code==='Р18'){
          const end=Math.sqrt(5**2-(x-5.5)**2)
          h(-5.5,5.5,771,11,root+rise-end,609)
          h(-5.5,5.5,398,11,webHeight-rise+end,609)
        }
      }
      for(const sign of [-1,1]){
        const xs=sign>0?[b,f]:[-f,-b]
        h(...xs,189,ref(f-b),footEdge)
      }
      text(535,941,'До пересечения продолжений уклонов от оси профиля   '+ref(gauge.reach)+' мм',18,blue)
    }else{
      const bottom=is43?2.5:2
      call(-f+1,1,242,862,'R'+fmt(bottom))
      v(1066,0,bottom,ref(bottom),f,754)
      if(is43){
        // ГОСТ 30165-94, рис. 3. Справочные размеры сохранены отдельно от номиналов.
        const hi=axisHeight+32.8,lo=axisHeight-28.7
        v(990,axisHeight,hi,32.8,w);v(990,lo,axisHeight,28.7,w)
        v(914,hi,hi+5.7,5.7,w,464)
        v(263,hi+5.7,H-30.4,'8,6*',-w,375)
        v(952,0,lo,'33,8*',w)
        for(const [delta,y] of [[32.8,hi],[-28.7,lo]]){
          const half=w+350-Math.sqrt(350**2-delta**2)
          h(-half,half,Y(y),ref(half*2,1),null,472)
        }
        v(876,0,20.8,'20,8*',18.6)
        v(263,20.8,lo,'13*',-18.6,687)
        v(300,14,20.8,'6,8*',-bend,715)
        v(264,11,14,'3*',-f,729)
        call(w+2,axisHeight+25,752,474,'R350')
        call(w+2,axisHeight-21,751,595,'R350')
        call(w+4,hi+4,730,418,'R5')
        h(0,18.6,795,'18,6*',20.8)
        const ends=[[-39,14],[-18.6,20.8]].map(P)
        const offset=ends.map(([x,y])=>[x+8,y+24])
        ends.forEach((p,i)=>line(p,offset[i]))
        line(...offset,blue,1.3)
        const tilt=-Math.atan(1/3)
        arrow(offset[0],tilt);arrow(offset[1],tilt+Math.PI)
        text(439,773,'21,5*',18)
        text(539,942,'* Справочные размеры и уклоны. Ось отверстий показана от подошвы.',18,blue)
      }else{
        const fillet=w+7
        const rise=7*Math.hypot(1,1/3)-fillet/3
        v(989,root+rise,webHeight-rise,ref(neck-2*rise),w)
        v(951,0,root+rise,ref(root+rise),w)
        v(913,0,webHeight-rise,ref(webHeight-rise),w)
        h(-fillet,fillet,Y(root+rise),ref(fillet*2),null,458)
        text(539,940,'* Расчётные размеры. Положение отверстий по поправке к рисунку 2.',18,blue)
      }
    }
    const slope='1:'+fmt(footSlope)
    if(radius)call(3,H,709,212,'R'+radius)
    call(-b+cap*.36,H-cap*.25,340,248,'R'+cap)
    call(b-.5,low-1,739,335,'R'+corner)
    call(-b*.76,webHeight+b*.76/footSlope,322,340,slope)
    call(w+upper*.23,webHeight,708,code==='Р18'?485:is43?455:415,'R'+upper)
    call(-w-lower*.25,root,344,655,'R'+lower)
    call(f-1,footEdge,865,696,'R'+fmt(toe))
    call((bend||f)*.74,root-(bend||f)*.74/footSlope,722,735,slope)
    angle(0,webHeight,footSlope,true,732,code==='Р18'?424:375)
    angle(0,root,footSlope,false,713,683)
    v(1028,0,footEdge,footEdge,f,752)
    if(bend){
      const at=root-bend/footSlope
      v(838,0,at,is43?'14*':ref(at),bend,762)
      if(mine){
        h(0,bend,850,bend,at);h(-f,-bend,850,ref(f-bend),at)
      }else width(bend,at,850,fmt(2*bend))
      call(-f+7,footEdge+1,319,757,is43?'1:6*':code==='Р18'?'1:3,8':'1:'+ref((f-bend)/(at-footEdge)))
    }else{
      h(-f,-w,850,ref(f-w),0);h(w,f,850,ref(f-w),0)
    }
    width(f-toe,footEdge,884,ref(B-2*toe))
    width(f,0,917,B)
  }
  return s+labels+'</g>'
}


// ГОСТ 6368-82, черт. 1–4. В номиналах сохранены также справочные
// координаты с чертежей. Они не подменяют радиусы при построении касаний.
const gauges={
  Р8: {crown:0,cap:5,corner:3,side:13.4,drop:5,flat:11.2,low:15,reach:63,neutral:28.9,toe:2.5,edge:4.3,heel:10},
  Р11:{crown:95,cap:7,corner:2,side:17.25,drop:7.5,flat:15.8,low:20.6,reach:62.5,neutral:39.6,toe:3.5,edge:4,heel:10,chord:19.4,bend:16.65},
  Р18:{crown:90,cap:9,corner:4,side:20.9,drop:7.25,flat:18.6,low:27.25,reach:34.3,neutral:42.9,toe:4,edge:4.25,heel:15,chord:24.2,bend:18.05},
  Р24:{crown:200,cap:10,corner:4,side:26.3,drop:10.1,flat:23.1,low:29.15,reach:132.5,neutral:53.6,toe:3,edge:6.75,heel:14.9,chord:30.7},
}
function rebuildNarrow(code,H,b,w,f,root,head,slope,P,contour){
  const {crown,cap,corner,bend,toe,edge}=gauges[code]
  const side=[],m=1/slope,tilt=Math.atan(m),h=H-head,quarter=Math.PI/2
  function arc(x,y,r,a,z){
    for(let i=0;i<=36;i++){
      const t=a+(z-a)*i/36
      side.push([x+r*Math.cos(t),y+r*Math.sin(t)])
    }
  }
  const theta=crown?Math.asin((b-cap)/(crown-cap)):0
  if(crown)arc(0,H-crown,crown,quarter,quarter-theta)
  else side.push([0,H])
  arc(b-cap,H-crown+(crown-cap)*Math.cos(theta),cap,quarter-theta,0)
  arc(b-corner,h+m*(b-corner)+corner*Math.hypot(m,1),corner,0,tilt-quarter)
  // Центры R5 находятся на расстоянии 5 мм от продолжения уклона.
  function web(level,sign,cy){
    const curved=code==='Р24'
    let x=w+5,y
    for(let i=0;i<10;i++){
      y=level+sign*(m*x-5*Math.hypot(1,m))
      if(curved)x=w+150-Math.sqrt(145**2-(y-cy)**2)
    }
    const turn=curved?Math.asin((y-cy)/145):0
    const a=Math.PI-turn,z=Math.PI-sign*(quarter-tilt)
    if(sign>0)arc(x,y,5,z,a)
    if(curved)arc(w+150,cy,150,sign>0?a:Math.PI,sign>0?Math.PI:a)
    if(sign<0)arc(x,y,5,a,z)
  }
  const axis=(h+root)/2
  web(h,1,axis+11);web(root,-1,axis-11)
  const n=bend?(root-m*bend-edge)/(f-bend):m
  if(bend)side.push([bend,root-m*bend])
  arc(f-toe,(bend?edge:root-m*f)+n*toe-toe*Math.hypot(n,1),toe,quarter-Math.atan(n),0)
  side.push([f,0])
  contour.splice(0,contour.length,...side.map(P),...side.reverse().map(([x,y])=>P([-x,y])))
}
