// node scripts/more-sheets.mjs && node scripts/drawing-files.mjs --new
import { readFile, writeFile } from 'node:fs/promises'
import { specialSpecs } from '../src/entities/drawings/special.ts'
import { plates, plateSlug } from '../src/entities/drawings/plates.ts'
import { mm } from '../src/entities/drawings/international.ts'
import { assemblyDrawings } from '../src/entities/drawings/assemblies.ts'
import { shapeFor, railPoints } from './special-section.mjs'

const n = v => +v.toFixed(3)
function page(title, standard, units=true) {
  const elements = [`<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="840" viewBox="0 0 1120 840" role="img">
<title>${title} · ${standard}</title>
<defs><pattern id="sectionFill" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#eff6fa"/><path d="M0 12L12 0" stroke="#b3cddc"/></pattern>
<marker id="tip" orient="auto-start-reverse" markerWidth="9" markerHeight="7" refX="8" refY="3.5"><path d="M0 0L9 3.5L0 7Z" fill="#345369"/></marker></defs>
<rect width="1120" height="840" fill="#fff"/>
<style>text{font-family:Arial,sans-serif;fill:#143750;font-size:23px;font-weight:bold;paint-order:stroke;stroke:white;stroke-width:6px;stroke-linejoin:round}.sub{fill:#4a697c;font-size:19px;font-weight:400}.title{font-size:30px}
.dim,.ext,.axis{stroke:#345369;fill:none;stroke-width:1.45}.dim{marker-start:url(#tip);marker-end:url(#tip)}.ext{stroke:#7893a3;stroke-width:1.2}.axis{stroke:#cc5d2f;stroke-dasharray:16 5 3 5}</style>`]
  const line = (x,y,u,v,cls='ext') => elements.push(`<path class="${cls}" d="M${n(x)},${n(y)}L${n(u)},${n(v)}"/>`)
  const text = (x,y,v,cls='',anchor='middle',angle=0) => elements.push(`<text class="${cls}" text-anchor="${anchor}" transform="translate(${n(x)} ${n(y)}) rotate(${angle})">${v}</text>`)
  function horizontal(x,u,y,from,to,v) {
    line(x,from,x,y+Math.sign(y-from)*7)
    line(u,to,u,y+Math.sign(y-to)*7)
    line(x,y,u,y,'dim')
    text((x+u)/2,y-9,mm(v))
  }
  function vertical(x,y,u,a,b,v) {
    const end=x+Math.sign(x-a)*7
    line(a,y,end,y)
    line(b,u,end,u)
    line(x,y,x,u,'dim')
    if (u-y < mm(v).length*13+25) {
      line(x,y,x,y-40)
      text(x-8,y-9,mm(v),'','start',-90)
    } else text(x-9,(y+u)/2,mm(v),'','middle',-90)
  }
  text(38,53,title,'title','start')
  text(1080,51,standard+(units?'   ·   мм':''),'sub','end')
  line(38,80,1082,80)
  line(38,774,1082,774)
  function finish(id,left,right) {
    text(38,812,left,'sub','start')
    text(1080,812,right,'sub','end')
    return writeFile('public/drawings/'+id+'.svg',elements.join('\n')+'\n</svg>\n')
  }
  return { elements, line, text, horizontal, vertical, finish }
}

for (const p of specialSpecs) {
  const { h,b,k,s,type } = p
  const { elements,line,text,horizontal,vertical,finish } = page(p.code+' · Поперечное сечение',p.standard)
  const scale = Math.min(530/b,461/h)
  const X = v => n(496+(v-b/2)*scale)
  const Y = v => n(653-v*scale)
  const pts=await shapeFor(p)
  elements.push('<path d="M'+pts.map(([x,y])=>X(x)+','+Y(y)).join('L')+'Z" fill="url(#sectionFill)" stroke="#12374d" stroke-width="3.8" stroke-linejoin="round"/>')
  let center=b/2, head=(b-k)/2, web=center-s/2, webHeight=.45*h
  if(type==='switch') {
    web=p.short
    center=48
    head=p.short+p.c-k
    webHeight=.34*h
  }
  if(type==='guard') {
    web=20
    head=20-p.offset
    center=web+s/2
  }
  if(type==='tram') {
    center+=p.shift
    web=center-s/2
    head=center+(b===150?15:p.id==='rt60e'?15.25:15.03)-k
  }
  line(X(center),Y(h)-30,X(center),Y(0)+22,'axis')
  vertical(110,Y(h),Y(0),X(center),X(0),h)
  horizontal(X(0),X(b),739,Y(0),Y(0),b)
  const headY = Y(h - (p.code === 'S49' ? 14 : 18))
  horizontal(X(head),X(head+k),Y(h)-46,headY,headY,k)
  const y=Y(webHeight)
  line(X(web),y,X(web+s),y,'dim')
  text(X(web+s/2),y-9,mm(s))
  if(type==='tram') {
    const lip=head+k+p.groove
    horizontal(X(head+k),X(lip),Y(h)-46,Y(h-10),Y(h-10),p.groove)
    horizontal(X(lip),X(lip+p.lip),Y(h)-46,Y(h-10),Y(h-10),p.lip)
    vertical(872,Y(h),Y(h-p.depth),X(head+k/2),X(lip-14),p.depth)
    text(908,Y(h-p.depth/2),'Желоб','sub','start')
    line(X(head+k),Y(h-9),X(lip),Y(h-9),'axis')
    text(1067,570,'Кромка губы','sub','end')
    text(1067,608,p.rise ? mm(Math.abs(p.rise))+' мм '+(p.rise>0?'выше':'ниже') : 'Вровень','','end')
  } else if(type==='switch') {
    horizontal(X(0),X(p.short),694,Y(0),Y(36),p.short)
    horizontal(X(p.short),X(p.short+p.c),Y(.19*h),Y(webHeight),Y(h-p.level),p.c)
    text(1035,347,'Расчётный уровень','sub','end')
    text(1035,380,mm(p.level)+' мм','','end')
    text(1035,436,'Ширина на уровне','sub','end')
    text(1035,469,mm(p.widthAt)+' мм','','end')
  } else if(type==='guard') {
    horizontal(X(head),X(web),Y(h*.51),Y(h-48),Y(h*.51),p.offset)
    vertical(855,Y(p.toe),Y(0),X(b),X(b),p.toe)
    text(1035,415,'Площадь сечения','sub','end')
    text(1035,449,mm(p.area)+' см²','','end')
  } else if(type==='european') {
    // Размеры до пересечения наклонных граней с осью.
    vertical(896,Y(h),Y(h-p.depth),X(center),X(center),p.depth)
    vertical(896,Y(p.foot),Y(0),X(center),X(b),p.foot)
    const alias = p.alias ? ' · ' + p.alias : ''
    text(1050,421,'Масса 1 м','sub','end')
    text(1050,457,mm(p.mass)+' кг','','end')
    // Находим касательные с уклоном 45° на скруглении головки и у подошвы.
    const left = pts.filter(([x]) => x < center)
    const cap = left.filter(([,v]) => v > h-p.depth).reduce((a,c) => c[1]-c[0]>a[1]-a[0]?c:a)
    const root = left.filter(([,v]) => v < .45*h && v > p.foot/2).reduce((a,c) => c[1]-c[0]<a[1]-a[0]?c:a)
    function radius([x,v], r, y) {
      text(190,y-8,'R'+mm(r),'','start')
      line(190,y,255,y)
      elements.push('<path d="M255,'+y+'L'+X(x)+','+Y(v)+'" class="ext" marker-end="url(#tip)"/>')
    }
    radius(cap,p.top,147)
    radius(root,p.fillet,480)
    await finish('rels-'+p.id, p.code+alias+' · Справочное сечение', 'Сопряжения показаны условно')
    continue
  } else if(type==='foreign') {
    vertical(880,Y(h),Y(h-p.depth),X(center),X(center),p.depth)
    vertical(880,Y(p.foot),Y(0),X(center),X(b),p.foot)
    text(1040,480,'Наклон полки','sub','end')
    text(1040,514,p.angle?mm(p.angle)+'°':'1:4','','end')
  } else {
    vertical(869,Y(p.toe),Y(0),X(b),X(b),p.toe)
    text(1035,374,'Высота шейки','sub','end')
    text(1035,410,mm(p.neck)+' мм','','end')
  }
  await finish('rels-'+p.id, 'Справочное сечение', 'Сопряжения показаны условно')
}

for (const p of plates) {
  const { length:l,width:w,pitch,seat,holes,style }=p
  const {elements,line,text,horizontal,vertical,finish}=page('Подкладка '+p.code+(p.variant?' · Исполнение '+p.variant:''),p.standard)
  const scale=Math.min(705/l,379/w)
  const X=x=>n(519+(x-l/2)*scale)
  const Y=y=>n(414+(w/2-y)*scale)
  const rect=(x,y,a,b,r,fill,stroke='#143750',weight=2.2)=>elements.push(
    `<rect x="${X(x)}" y="${Y(y+b)}" width="${n(a*scale)}" height="${n(b*scale)}" rx="${n(r*scale)}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`)
  rect(0,0,l,w,0,'#eaf3f8','#143750',3.3)
  if (seat) rect(p.start,0,seat,w,0,'url(#sectionFill)','#426278',1.8)
  if(style==='clip') {
    for(const x of [p.start-29,p.start+seat]) {
      for(const y of [0,(w+27)/2]) {
        rect(x,y,29,(w-27)/2,1.3,'#b7d1df')
        rect(x+4,y+(y?6:1),21,(w-27)/2-7,1,'#dfeef5','#6a889c',1.5)
      }
    }
  } else if(style==='spike') {
    for(const x of [p.start-5,p.start+seat+5,holes[0][0]+12,holes[1][0]-12]) {
      rect(x-3,0,6,w,0,'#c7dce9','#517388',1.35)
    }
  } else rect(p.start-4,0,8,w,0,'#c7dce9','#517388',1.35)
  for(const [x,y,a,b,r] of holes) {
    rect(x-a/2,y-b/2,a,b,r,'#fff')
    line(X(x-a/2)-11,Y(y),X(x+a/2)+11,Y(y),'axis')
    line(X(x),Y(y-b/2)+11,X(x),Y(y+b/2)-11,'axis')
  }
  horizontal(X(0),X(l),725,Y(0),Y(0),l)
  vertical(86,Y(w),Y(0),X(0),X(0),w)
  horizontal(X(holes[0][0]),X(holes[1][0]),151,Y(holes[0][1]),Y(holes[1][1]),pitch)
  if (seat) horizontal(X(p.start),X(p.start+seat),658,Y(0),Y(0),seat)
  if(style==='spike') {
    horizontal(X(holes[2][0]),X(holes[3][0]),205,Y(holes[2][1]),Y(holes[3][1]),seat+10)
    const ys=[...new Set(holes.map(a=>a[1]))].sort((a,b)=>a-b)
    text(1076,238,'От низа','sub','end')
    for(const y of ys){
      const x=Math.max(...holes.filter(q=>q[1]===y).map(q=>q[0]))
      const dy=p.id==='dn6-65'?({45:-14,140:14}[y]??0):0
      line(X(x),Y(y),930,Y(y))
      line(930,Y(y),978,Y(y)+dy)
      text(1076,Y(y)+dy+7,mm(y),'','end')
    }
  } else if(style==='clip') {
    if (holes.length===4) vertical(975,Y(w/2+50),Y(w/2-50),X(340),X(340),100)
    else vertical(975,Y(w/2+23),Y(w/2-23),X(355),X(355),46)
    line(X(0)-15,Y(w/2),X(l)+12,Y(w/2),'axis')
  } else {
    vertical(982,Y(holes[2][1]),Y(holes[1][1]),X(holes[1][0]),X(holes[1][0]),holes[2][1]-holes[1][1])
  }
  const sizes=[...new Set(holes.map(([, ,a,b,r])=>r===13?'Ø26':mm(a)+'×'+mm(b)))]
  await finish(plateSlug(p),'Вид сверху · рёбра показаны условно','Отверстия   '+sizes.join('   /   '))
}

// Собственная условная схема. Используем общий вид торца Р65, без размерной сетки.
for (const kit of assemblyDrawings) {
  const {slug, code, parts}=kit
  const kb=code==='КБ-65', ars=code==='АРС-4'
  const {elements,line,text,finish}=page(code+' · Схема узла','Вид со стороны торца',false)
  const steel='#b7d0de', spring='#537891', rust='#f29b55', mat='#4e656a', base='#779bab'
  const box=(x,y,w,h,fill,r=4)=>elements.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="#23435b" stroke-width="2.5"/>')
  const path=(d,fill,stroke='#23435b',width=2.5)=>elements.push('<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+width+'"/>')
  const tag=(x,y,i)=>{
    elements.push('<circle cx="'+x+'" cy="'+y+'" r="20" fill="#18455e"/>')
    elements.push('<text x="'+x+'" y="'+(y+7)+'" text-anchor="middle" style="fill:white;stroke:none;font-size:21px">'+i+'</text>')
  }
  const call=(i,x,y,a,b)=>{
    path('M'+x+' '+y+' L'+a+' '+b,'none','#32617c',1.8)
    elements.push('<circle cx="'+a+'" cy="'+b+'" r="4" fill="#17394e"/>')
    tag(x,y,i)
  }
  const points=await railPoints(await readFile('public/drawings/rels-r65.svg','utf8'),180,150)
  path('M'+points.map(([x,y])=>n(358+(x-75)*1.58)+','+n(550-y*1.58)).join('L')+'Z','url(#sectionFill)')
  box(235,550,246,15,mat,2)
  if (kb) {
    box(68,596,580,13,mat,2)
    box(66,565,584,31,steel)
  } else if(!ars) box(100,565,516,34,base)
  for(const flip of [false,true]) {
    elements.push(flip?'<g transform="translate(716 0) scale(-1 1)">':'<g>')
    if(kb) {
      box(191,511,46,57,base)
      path('M153 516 L175 486 H228 L257 514 L253 527 L222 508 H186 L169 526 Z',spring)
      for(const [x,y] of [[211,486],[112,552]]) {
        box(x-11,y-42,22,44,steel)
        box(x-26,y-10,52,10,mat,2)
        box(x-21,y-33,42,23,rust)
      }
      box(79,551,66,14,base)
    } else if(ars) {
      path('M98 565 V477 Q99 455 117 455 H145 Q162 455 162 481 V565 Z',base)
      path('M208 565 V524 H231 V557 H235 V565 Z',rust)
      path('M224 529 L249 509 L276 514 L275 525 L247 524 L232 541 Z',mat)
      path('M80 522 C95 559 127 551 148 513 Q180 455 217 490 L249 512','none',spring,19)
      box(103,464,61,51,steel,15)
      path('M114 478 L133 468 L153 478 V500 L133 511 L114 500 Z',rust)
    } else {
      box(186,524,48,42,base)
      path('M112 556 C95 493 131 483 165 508 Q179 519 198 504 Q222 484 255 518','none',spring,21)
      box(153,463,29,100,steel)
      box(124,480,88,14,mat,3)
      box(137,442,61,38,rust,5)
    }
    elements.push('</g>')
  }
  call(1,182,242,319,298)
  call(2,340,707,340,558)
  if(kb) {
    call(3,586,707,564,582);call(4,187,707,217,602)
    call(5,621,353,481,500);call(6,160,346,212,464);call(7,70,409,112,533)
  }else if(ars){
    call(3,608,703,591,550);call(4,515,347,514,485)
    call(5,277,392,255,520);call(6,175,682,220,552);call(7,77,376,132,491)
  }else{
    call(3,558,705,534,581);call(4,622,367,496,495)
    call(5,73,385,132,488);call(6,198,327,165,459)
  }
  line(704,126,704,732)
  text(746,174,'Детали узла','title','start')
  parts.forEach(([,label],i)=>{
    const y=244+i*70
    tag(757,y,i+1)
    text(790,y+7,label,'sub','start')
  })
  await finish(slug,'Схема без масштаба · шпала не показана',kb?'Подкладка первого исполнения':ars?'Показаны головки анкера':'Вариант с путевыми шурупами')
}
