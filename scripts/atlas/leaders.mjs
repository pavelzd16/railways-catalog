import {craneSection} from './crane-section.mjs'
import {dimensionedRail} from './rail-section-dimensions.mjs'

// Координаты — точки выносок на эскизе 448 × 336, не размеры в мм.
// Номиналы берём из размерных таблиц, никогда не измеряем по рисунку.
export function leaders(d, raw, rows) {
  const {code:c,series}=d
  if(c.startsWith('КР'))return craneSection(rows)
  if(/^Р(8|11|18|24|33|38|43|50|65|75)$/.test(c))return dimensionedRail(d,raw,rows)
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
  const crown=(v,x=315,y=49)=>call(mid+6,top,x,y,radius(v))
  if(series==='A'||series==='CR'||series==='QU'){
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

  } else if(c.startsWith('ОР')){
    const axis=left+48*scale
    call(axis+3*scale,top,307,58,split('Дуги поверхности катания')[0])
    call(axis+17*scale,top+2,311,79,split('Дуги поверхности катания')[1])
    call(axis+33*scale,top+5,315,100,'R15')
    call(axis-29*scale,top+5, 70,87,'R8')
    call(axis-34*scale,top+23,115,119,'1:3')
    call(right-2,bot-18,366,244,'R4')
    call(right-1,bot-1,350,278,'R4')
    call(axis+num(rows[3][1])*scale*.55,bot-36,314,183,get('Сопряжения шейки с подошвой'))
    call(right-31,bot-24,336,219,'1:7')
  } else if(c.startsWith('РК')){
    call(left+8,top,99,66,get('Верхняя дуга'))
    call(left+17,top+3,266,72,get('Радиус головки справа'))
    call(left+14,top+1,275,93,'1:10')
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
  return out?'<g transform="translate(30 126) scale(2.388392857)">'+out+'</g>':''
}
