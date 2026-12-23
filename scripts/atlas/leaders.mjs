// Координаты — точки выносок на эскизе 448 × 336, не размеры в мм.
// Номиналы берём из размерных таблиц, никогда не измеряем по рисунку.
export function leaders(d, raw, rows) {
  const {code:c,series}=d
  const get=key=>rows.find(([k])=>k===key)?.[1]
  const num=v=>Number(String(v).replace(',','.'))
  const fmt=v=>String(v).replace('.',',')
  const radius=v=>'R'+fmt(v)
  const split=k=>String(get(k)).split(' / ')
  const contour=raw.match(/<path d="([^"]+)"[^>]*fill="url\(#/)[1]
  if(/[ACQHV]/i.test(contour))throw Error(c+' requires a polyline')
  const pts=Array.from(contour.matchAll(/(-?[\d.]+),(-?[\d.]+)/g),m=>[+m[1]*.4,+m[2]*.4])
  if(pts.length<10)throw Error(c+' empty outline')
  // Привязка маркера к ближайшей точке контура уже построенного профиля.
  function snap(x,y) {
    let best=Infinity, point
    for(let i=1;i<pts.length;i++){
      const [a,b]=pts[i-1],u=pts[i][0]-a,v=pts[i][1]-b
      const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
      const dist=Math.hypot(a+t*u-x,b+t*v-y)
      if(dist<best){best=dist;point=[a+t*u,b+t*v]}
    }
    if(!point||best>16)throw Error(c+' misplaced marker '+x+' '+y+' '+best)
    return point.map(v=>+v.toFixed(2))
  }
  const K=num(rows[1][1]), B=num(rows[2][1])
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs),bot=Math.max(...ys),top=Math.min(...ys)
  const mid=(left+right)/2,scale=(right-left)/B,head=K*scale/2
  let out=''
  function call(x,y,tx,ty,value) {
    if(!value||/undefined|NaN/.test(value))throw Error(c+' invalid annotation')
    const [a,b]=snap(x,y)
    const sign=tx>a?1:-1
    const edge=tx+sign*3
    const shelf=value==='1:1.804'?32:10
    out+='<g class="profile-callout"><path d="M'+a+' '+b+'L'+(tx-sign*shelf)+' '+(ty+2)+'H'+edge+'" stroke="#98501f" stroke-width=".66" fill="none"/><circle cx="'+a+'" cy="'+b+'" r="1.25" fill="#aa430b"/><text x="'+edge+'" y="'+ty+'" fill="#913808" stroke="white" stroke-width="2.1" paint-order="stroke" text-anchor="'+(sign===1?'end':'start')+'" font-family="Arial,sans-serif" font-weight="700" font-size="9.4">'+fmt(value)+'</text></g>'
  }
  // Добавочные размеры лежат поверх старого листа. Контур, таблицу и старые выноски не сдвигаем.
  function dimension(x,y,length,value,vertical=false,labelAt,short=+length.toFixed(2)<24) {
    const n=+length.toFixed(2)
    const a=short?-4:4, label=labelAt??(short?-10:n/2)
    const transform='translate('+x.toFixed(2)+' '+y.toFixed(2)+')'+(vertical?' rotate(-90)':'')
    out+='<g transform="'+transform+'"><path stroke="#2d526c" stroke-width=".7" d="M'+(short?-6:0)+' 0H'+(short?n+6:n)+'"/>'+
      '<path fill="#2d526c" d="M0 0l'+a+' -1.2v2.4ZM'+n+' 0l'+(-a)+' -1.2v2.4Z"/>'+
      '<text x="'+label+'" y="-2.5" text-anchor="middle" font-weight="600" font-size="9.4" fill="#122e45" stroke="white" stroke-width="2" paint-order="stroke">'+fmt(value)+'</text></g>'
  }
  function guide(x,y,u,v,dash=false) {
    out+='<path stroke="#6e8799" stroke-width=".55" '+(dash?'stroke-dasharray="8 2 1 2" ':'')+'d="M'+x.toFixed(2)+' '+y.toFixed(2)+'L'+u.toFixed(2)+' '+v.toFixed(2)+'"/>'
  }
  // Оставить просвет вокруг прежних вертикальных подписей высоты шейки и подошвы.
  function acrossHeight(x,y,end,dash=false) {
    guide(x,y,right+26,y,dash)
    guide(right+40,y,end,y,dash)
  }
  const crown=(v,x=315,y=49)=>call(mid+6,top,x,y,radius(v))
  if(c.startsWith('КР')){
    const [r,r1,r2]=split('Радиусы r / r₁ / r₂')
    crown(get('Радиус поверхности катания'),343,49)
    const h1=num(get('Головка h₁'))*scale
    call(mid+head+2,top+h1*.45,349,82,'1:10')
    call(mid+head+3,top+h1-2,348,top+h1-9,radius(r))
    call(left+42,bot-32,81,247,'1:4')
    call(left+3,bot-num(get('Перо h₄'))*scale+2,72,270,radius(r1))
    call(left+1,bot-1,74,304,radius(r2))
    call(right,bot-8,358,303,'h₄ '+fmt(get('Перо h₄')))
  } else if(['Р38','Р43','Р8','Р11','Р18','Р24'].includes(c)){
    const mine=c==='Р38'||c==='Р43'
    const depth=num(get('Высота головки по оси'))*scale
    if(c==='Р43')crown(300,252,80)
    else if(mine)crown(300)
    const bottom=mine?get('Скругление низа головки'):split('Скругления головки сверху / снизу')[1]
    call(mid+head-1,top+depth-(mine?17:c==='Р18'?26:c==='Р24'?15:12),322,100,bottom)
    if(mine){
      call(mid+head*.64,top+depth-10,319,121,'1:3')
      call(mid+39,bot-27,318,c==='Р43'?239:240,'1:3')
      const [a,b]=split('Скругления пера')
      if(c==='Р43')call(left+2,bot-14,152,283,a)
      else call(left+2,bot-14,96,262,a)
      call(left+1,bot-1,94,302,b)
      if(c!=='Р43')call(right,bot-8,340,302,'Перо '+get('Высота пера'))
    }
    if(c==='Р43'){
      // ГОСТ 30165-94, рис. 3. Цепочка высот привязана к оси отверстий, не к центру тяжести.
      const axisHeight=num(get('Ось отверстий от основания'))
      const neutralHeight=num(get('Нейтральная ось на чертеже от низа'))
      const axis=bot-axisHeight*scale, neutral=bot-neutralHeight*scale
      const upper=axis-32.8*scale, lower=axis+28.7*scale
      const halfWeb=num(get('Высота шейки'))/2
      const shoulder=axis+halfWeb*scale
      guide(101,axis-halfWeb*scale,mid,axis-halfWeb*scale)
      guide(101,shoulder,mid,shoulder)
      acrossHeight(46,axis,391,true)
      guide(21,neutral,60,neutral,true)
      guide(80,neutral,mid+16,neutral,true)
      out+='<g font-size="8" fill="#215979" stroke="white" paint-order="stroke" stroke-width="1.6">'+
        '<text x="119" y="'+(neutral-3).toFixed(2)+'">Нейтральная ось</text>'+
        '<text x="119" y="'+(axis+10).toFixed(2)+'">Ось отверстий</text></g>'
      guide(21,bot,left,bot)
      dimension(26,bot,neutralHeight*scale,neutralHeight,true)
      dimension(50,bot,axisHeight*scale,axisHeight,true)
      dimension(105,axis,halfWeb*scale,halfWeb,true)
      dimension(105,shoulder,halfWeb*scale,halfWeb,true)
      for(const y of [upper-5.7*scale,upper])guide(mid+14,y,414,y)
      guide(mid+14,lower,301,lower)
      guide(326,lower,434,lower)
      dimension(385,axis,32.8*scale,32.8,true)
      dimension(385,lower,28.7*scale,28.7,true)
      dimension(409,upper,5.7*scale,5.7,true)
      call(mid+16,upper-4,279,143,'R5')
      call(mid+13,axis+25,295,213,'R350')
      const toe=num(get('Высота пера'))
      const bend=num(get('От оси до перелома подошвы'))
      const bendX=mid+bend*scale
      guide(right,bot-toe*scale,338,bot-toe*scale)
      dimension(333,bot,toe*scale,toe,true,undefined,false)
      guide(bendX,bot-(axisHeight-halfWeb-bend/3)*scale,bendX,305)
      guide(mid,bot,mid,301)
      dimension(mid,301,bend*scale,bend)

      // Дополнительные размеры общих участков профиля. Участок сопряжения
      // R10 из ГОСТ 7173-54 к этому сечению с R12 не относится.
      const ref=v=>fmt(+v.toFixed(1))+'*'
      const chord=46, drop=0.9, corner=drop+13, side=corner+16.5
      for(const x of [mid-chord*scale/2,mid+chord*scale/2])guide(x,51,x,top+drop*scale)
      dimension(mid-chord*scale/2,55,chord*scale,ref(chord))
      guide(mid+head,top,434,top)
      guide(mid+chord*scale/2,top+drop*scale,434,top+drop*scale)
      guide(mid+head,top+corner*scale,386,top+corner*scale)
      guide(mid+head,top+side*scale,411,top+side*scale)
      dimension(381,top+corner*scale,corner*scale,ref(corner),true,corner*scale+17)
      dimension(405,top+side*scale,side*scale,ref(side),true)
      dimension(429,top+drop*scale,drop*scale,ref(drop),true,15)
      for(const h of [drop,corner,side]){
        guide(94,top+h*scale,mid-(h===drop?chord*scale/2:head),top+h*scale)
      }
      dimension(100,top+corner*scale,(corner-drop)*scale,ref(corner-drop),true,undefined,false)
      dimension(100,top+side*scale,(side-corner)*scale,ref(side-corner),true)

      // Общая высота до верхней выносной линии размера 5,7.
      // Не дробим её на части, относящиеся к другому сопряжению.
      const transitionTop=upper-5.7*scale
      const span=transitionTop-(top+side*scale)
      guide(94,transitionTop,mid-14,transitionTop)
      out+='<path stroke="#2d526c" stroke-width=".7" d="M100 '+(top+side*scale)+'V'+transitionTop+'"/>'+
        '<path fill="#2d526c" d="M100 '+(top+side*scale)+'l-1.2 4h2.4ZM100 '+transitionTop+'l-1.2 -4h2.4Z"/>'+
        '<text x="104" y="'+(transitionTop-3)+'" font-size="9.4" font-weight="600" fill="#122e45">'+ref(span/scale)+'</text>'

      // Ширина шейки на уровнях +32,8 и −28,7 от оси отверстий.
      // Учитываем стрелу дуги R350 по обе стороны от оси симметрии.
      const web=num(get('Толщина шейки'))
      for(const [dy,labelY] of [[32.8,162],[-28.7,218]]){
        const width=web+2*(350-Math.sqrt(350**2-dy**2))
        const y=axis-dy*scale, half=width*scale/2
        const x=mid-half, r=mid+half
        guide(x,y,r,y)
        guide(x,y,196,labelY)
        guide(196,labelY,172,labelY)
        out+='<path fill="#2d526c" d="M'+x+' '+y+'l4 -1.2v2.4ZM'+r+' '+y+'l-4 -1.2v2.4Z"/>'+
          '<text x="184" y="'+(labelY-2)+'" font-size="9.4" text-anchor="middle" fill="#122e45" font-weight="600" stroke="white" stroke-width="2" paint-order="stroke">'+ref(width)+'</text>'
      }

      const edge=toe+3
      const slopeEnd=edge+6.8
      const offset=3*(axisHeight-halfWeb-slopeEnd) // Уклон 1:3 от оси.
      const joint=mid+offset*scale
      guide(joint,bot-slopeEnd*scale,joint,285)
      dimension(mid,281,offset*scale,ref(offset))
      acrossHeight(bendX,bot-edge*scale,386)
      acrossHeight(joint,bot-slopeEnd*scale,410)
      guide(right,bot,434,bot)
      dimension(381,bot,edge*scale,ref(edge),true,edge*scale/2)
      dimension(405,bot,slopeEnd*scale,ref(slopeEnd),true)
      dimension(429,bot,bot-lower,ref(axisHeight-28.7),true)
      const yJoint=bot-slopeEnd*scale, yBend=bot-edge*scale, yToe=bot-toe*scale
      guide(83,lower,mid-web*scale/2,lower)
      guide(83,yJoint,mid-offset*scale,yJoint)
      guide(83,yBend,mid-bend*scale,yBend)
      guide(83,yToe,left,yToe)
      dimension(89,yJoint,yJoint-lower,ref(axisHeight-28.7-slopeEnd),true,undefined,false)
      dimension(89,yBend,yBend-yJoint,ref(slopeEnd-edge),true,-11,false)
      dimension(110,yToe,yToe-yBend,ref(edge-toe),true,-10)
      call(left+16,bot-20,125,264,'1:6*')
      // Длина наклонной грани подошвы от перехода R15 до перелома.
      const run=bend-offset, rise=slopeEnd-edge
      const slope=Math.hypot(run,rise)
      out+='<g transform="translate('+(mid-bend*scale)+' '+yBend+') rotate('+(-Math.atan2(rise,run)*180/Math.PI)+')">'
      guide(0,0,0,19)
      guide(slope*scale,0,slope*scale,19)
      dimension(0,16,slope*scale,ref(slope))
      out+='</g>'
      out+='<text x="220" y="337" text-anchor="middle" fill="#215979" font-size="8.6">* Справочные размеры и уклоны. Расчётные размеры округлены до 0,1 мм.</text>'
    }
    // ГОСТ 6368-82, черт. 2–4. Хорда верха, ось отверстия от верха и уклоны граней.
    const extra={
      Р11:{chord:19.4, side:17.25, offset:45.5, slope:2.78, toe:'R3,5', edge:4, span:33.3},
      Р18:{chord:24.2, side:20.9, offset:51, slope:1.804, toe:'R4', edge:4.25, span:36.1},
      Р24:{chord:30.7, side:26.3, offset:61.5, slope:4.49, toe:'R3', edge:6.75},
    }[c]
    if(extra){
      const {chord,side,offset,slope,toe,edge,span}=extra
      const half=chord*scale/2, level=top+offset*scale
      for(const x of [mid-half,mid+half])guide(x,49,x,top+2)
      dimension(mid-half,52,2*half,chord)
      guide(mid+head,top,400,top)
      acrossHeight(mid,level,400,true)
      dimension(394,level,offset*scale,offset,true)
      guide(98,top+side*scale,mid-head+3,top+side*scale)
      dimension(103,top+side*scale,side*scale,side,true)
      const foot=bot-num(get('Высота подошвы по оси'))*scale
      call(mid-head*.6,top+depth-head*.6/slope,118,top+side*scale+(c==='Р18'?18:-5),'1:'+slope)
      call(mid+head*.65,foot+head*.65/slope,312,foot-9,'1:'+slope)
      call(right-2,bot-edge*scale+3,334,bot-23,toe)
      acrossHeight(right,bot-edge*scale,404)
      guide(right,bot,404,bot)
      dimension(398,bot,edge*scale,edge,true)
      if(span){
        const halfSpan=span*scale/2
        for(const x of [mid-halfSpan,mid+halfSpan])guide(x,foot+halfSpan/slope,x,bot+16)
        dimension(mid-halfSpan,bot+13,2*halfSpan,span)
      }
      if(c==='Р18'){
        crown(80)
        call(left+28,bot-18,126,bot-37,'1:3,8')
      }
      if(c==='Р24'){
        crown(200)
        call(mid-12,top+depth+20,115,165,'R150')
        call(mid+12,bot-58,299,214,'R150')
      }
    }
  } else if(series==='A'||series==='CR'||series==='QU'){
    const din=series==='A',qu=series==='QU'
    const base=din?get('Высота у шейки'):get('Высота по оси')
    const y=bot-num(base)*scale
    const web=num(get('Толщина шейки'))*scale/2
    const toe=qu?split('Радиусы края подошвы')[0]:get('Верхнее скругление края')
    const toeHeight=num(String(get('Высота у края до скругления')).replace('≈',''))
    call(left+2,bot-toeHeight*scale+2,din?92:93,bot-toeHeight*scale-13,radius(toe))
    call(mid-web-4,y+1,din?141:119,y-(din?12:6),radius(qu?get('Нижний переход к шейке'):get('Радиус перехода к подошве')))
    if(qu){
      crown(get('Радиус поверхности катания'),334,69)
      call(mid-head+2,top+3,82,96,radius(get('Скругление головки')))
      call(mid-head-2,top+25,83,120,'1:10')
      call(mid+web+7,top+num(get('Глубина головки'))*scale+10,330,141,radius(get('Верхний переход к шейке')))
      call(right-1,bot-1,352,289,radius(split('Радиусы края подошвы')[1]))
    }
    if(din)call(left+1,bot-1,60,bot+20,radius(get('Нижнее скругление края')))
  } else if(series==='S'||series==='UIC'){
    const r=get('Радиус поверхности катания по оси')
    if(r)crown(r,319,60)
    if(get('Уклон боковой грани'))call(mid+head,top+35,319,101,get('Уклон боковой грани'))
    if(get('Уклон нижней грани головки'))call(mid+head*.66,top+num(rows[4][1])*scale-8,310,top+num(rows[4][1])*scale-12,get('Уклон нижней грани головки'))
    call(mid+26,bot-num(rows[5][1])*scale+8,302,223,get('Уклон полки у шейки'))
    if(get('Уклон полки у края'))call(right-13,bot-12,348,249,get('Уклон полки у края'))
  } else if(c.startsWith('РТ')){
    const [a,b]=split('Переходы к шейке вверху / внизу')
    const [u,v]=split('Скругления пера сверху / снизу')
    const [under,foot]=split('Уклон под головкой / на подошве')
    const x=mid+(c==='РТ60Е'?7.09:c==='РТ62Е'?8.96:0)*scale
    call(x-10,119,108,136,a)
    call(x-12,240,111,220,b)
    call(x-27,112,101,110,under)
    call(x+61,127,322,147,get('Радиус под губой'))
    call(left+34,250,81,234,foot)
    call(left+1,bot-8,64,252,u)
    call(left+1,bot-1,80,278,v)
    call(right,bot-6,334,275,'Перо '+fmt(get('Высота пера подошвы')))
  } else if(c.startsWith('ОР')){
    const axis=left+48*scale
    call(axis+3*scale,top,307,58,split('Дуги поверхности катания')[0])
    call(axis+17*scale,top+2,311,79,split('Дуги поверхности катания')[1])
    call(axis+33*scale,top+5,315,100,'R15')
    call(axis-29*scale,top+5, 70,87,'R8')
    call(axis-34*scale,top+23,75,116,'1:3')
    call(right-2,bot-18,366,244,'R4')
    call(right-1,bot-1,350,278,'R4')
    call(axis+num(rows[3][1])*scale*.55,bot-36,314,183,get('Сопряжения шейки с подошвой'))
    call(right-31,bot-24,336,219,'1:7')
  } else if(c.startsWith('РК')){
    call(left+8,top,99,66,get('Верхняя дуга'))
    call(left+17,top+3,266,72,get('Радиус головки справа'))
    call(mid-6,top+32,269,102,'1:10')
    call(mid+3,top+61,274,130,get('Верхний переход к шейке справа'))
    call(left+10,top+54,99,123,get('Уклон под головкой'))
    call(left+18,bot-28,102,206,split('Переходы к подошве')[0])
    call(right-26,bot-20,274,212,split('Переходы к подошве')[1])
    call(right-9,bot-14,281,235,'1:4')
  } else if(series==='Special'||series==='ASCE'){
    const depth=num(get('Глубина головки по оси')??rows[4][1])*scale
    if(get('Радиус поверхности катания'))crown(String(get('Радиус поверхности катания')).slice(1),310,59)
    const [a,b]=split('Скругления головки сверху / снизу')
    call(mid-head+2,top+3,90,94,get('Верхнее скругление головки')??a)
    if(b)call(mid-head+2,top+depth-9,96,132,b)
    if(get('Переходы к шейке сверху / снизу')){
      const [u,v]=split('Переходы к шейке сверху / снизу')
      call(mid+num(rows[3][1])*scale/2+4,top+depth+7,294,top+depth+18,u)
      call(mid-num(rows[3][1])*scale/2-3,bot-num(rows[5][1])*scale,113,199,v)
    }
    if(get('Край подошвы сверху / снизу')){
      const [u,v]=split('Край подошвы сверху / снизу')
      call(left+3,bot-18,71,227,u)
      call(left+1,bot-1,80,278,v)
    }
    if(get('Переход к подошве'))call(mid-9,bot-24,118,213,get('Переход к подошве'))
    if(get('Край подошвы'))call(left+1,bot-12,77,230,get('Край подошвы'))
  }
  if(c==='Р33'){
    // Размеры по карточке ЕВРАЗ НТМК, дополнительные отрезки получены делением по оси.
    out+='<g stroke="#215979" stroke-width=".6"><path d="M119.25 281V273M198.4 281V270M277.5 281V273M119.25 277H277.5M116 280l6 -6M195 280l6 -6M274 280l6 -6"/></g><g font-size="9" fill="#215979" text-anchor="middle"><text x="159" y="274">55*</text><text x="238" y="274">55*</text><text x="107" y="223">* Расчёт от оси</text></g>'
  }
  return out?'<g transform="translate(30 126) scale(2.388392857)">'+out+'</g>':''
}
