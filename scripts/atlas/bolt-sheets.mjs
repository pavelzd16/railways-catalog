// node scripts/atlas/bolt-sheets.mjs
import { pair } from './fastener-pair.mjs'
import { pairSheet } from './pair-sheets.mjs'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { hexBolts } from '../../src/entities/drawings/hexBolts.ts'
import { jointBolts } from '../../src/entities/drawings/jointBolts.ts'

function sheet(item) {
  const {drawing, d,l,b,p,grade} = item
  const joint = !grade, example = !b && !item.nut
  const {k,s,D,V,V1,h,e,dw} = example ? jointBolts[d===16?2:0] : item
  const num = v => String(v).replace('.',',')
  const navy='#142f43',blue='#175679',dim='#156d92',gray='#527086',pale='#edf4f8',orange='#d64e06'
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1273" font-family="Arial,sans-serif"><title>'+drawing.heading+'</title>'
  const text=(x,y,t,size=25,c=navy,anchor='start',w=500,extra='')=>svg+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" font-weight="'+w+'" text-anchor="'+anchor+'" '+extra+'>'+t+'</text>'
  const rect=(x,y,w,h,fill)=>svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'
  const path=(a,fill='none',stroke=navy,width=3,extra='')=>svg+='<path d="'+a+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" '+extra+'/>'
  const line=(x,y,u,v,c=dim,w=1.6,extra='')=>path('M'+x+' '+y+' L'+u+' '+v,'none',c,w,extra)
  const axis=(...coords)=>line(...coords,'#7392a6',1.5,'stroke-dasharray="21 6 3 6"')
  function hor(x,u,y,a,z,t) {
    for(const [xx,yy,i] of [[x,a,1],[u,z,-1]]) {
      line(xx,yy,xx,y+Math.sign(y-yy)*10)
      path('M'+xx+' '+y+' l'+i*15+' -4 v8Z',dim,dim,1)
    }
    line(x,y,u,y)
    text((x+u)/2,y-13,t,25,dim,'middle',700)
  }
  function vert(x,y,v,a,t) {
    for(const [yy,i] of [[y,1],[v,-1]]) {
      line(a,yy,x+12,yy)
      path('M'+x+' '+yy+' l-4 '+i*15+' h8Z',dim,dim,1)
    }
    line(x,y,x,v)
    const ty=(y+v)/2
    text(x-12,ty,t,25,dim,'middle',700,'transform="rotate(-90 '+(x-12)+' '+ty+')"')
  }
  rect(0,0,1800,1273,'white')
  rect(46,45,9,47,orange)
  text(78,83,item.caption ? drawing.heading : (joint?'Стыковой болт ':'Болт ')+drawing.code,46,navy,'start',700)
  text(1080,81,drawing.sku,26,gray,'end',600)
  text(1750,80,drawing.standard || 'Эскиз по карточке товара',32,example?orange:blue,'end',700)
  line(45,116,1755,116,'#b4c8d6')
  let top=146
  if(item.caption){
    pairSheet(item,{text,rect,path,line,axis,hor,vert,table,navy,dim,pale,blue,gray})
    return footer()
  }
  const X=109, E=930, y=411, scale=(E-X)/(l+k), A=X+k*scale
  const R=(D||s)*scale/2, r=d*scale/2, root=r-(p||d/8)*scale*.6134
  const stem=joint?(r+root)/2:r, B=E-(b||l*.43)*scale, C=A+(h||0)*scale, f=r-root
  text(54,162,'Вид сбоку',26,navy,'start',700)
  if(joint){
    const t=V*scale/2,u=V1*scale/2
    path('M'+A+' '+(y-R)+' Q'+X+' '+(y-R)+' '+X+' '+(y-R+k*scale)+' V'+(y+R-k*scale)+' Q'+X+' '+(y+R)+' '+A+' '+(y+R)+'Z',pale)
    path('M'+A+' '+(y-t)+' L'+C+' '+(y-u)+' V'+(y+u)+' L'+A+' '+(y+t)+'Z',pale)
    if(!example)hor(A,C,590,y+t+4,y+u+4,'h = '+h)
  }else{
    const ch=R*.111
    path('M'+X+' '+(y-R+ch)+' l'+ch+' -'+ch+' H'+A+' V'+(y+R)+' H'+(X+ch)+' l-'+ch+' -'+ch+'Z',pale)
    for(const j of [-1,1]){
      const mid=y+j*R/2
      line(X+ch,mid,A,mid,navy,2.4)
      path('M'+(X+ch)+' '+mid+' Q'+(X-ch*.46)+' '+(y+j*R*.75)+' '+(X+ch)+' '+(y+j*R),'none',navy,2)
    }
    path('M'+(X+ch)+' '+(y-R/2)+' Q'+(X-ch)+' '+y+' '+(X+ch)+' '+(y+R/2),'none',navy,2)
  }
  path('M'+C+' '+(y-stem)+' H'+B+' V'+(y-r)+' H'+(E-f)+' L'+E+' '+(y-root)+' V'+(y+root)+' L'+(E-f)+' '+(y+r)+' H'+B+' V'+(y+stem)+' H'+C+'Z',pale)
  line(B,y-r,B,y+r,navy,3)
  for(const z of [-1,1])line(B,y+z*root,E,y+z*root,navy,1.6)
  axis(X-34,y,E+39,y)
  if(!example){
    hor(X,A,223,joint ? y-R+k*scale-5 : y-R+6,y-R-4,'k = '+num(k))
    hor(B,E,223,y-r-6,y-root-7,'b = '+b)
  }
  vert(1032,y-r,y+r,E-f+5,'М'+d)
  hor(A,E,655,y+R+5,y+root+6,'L = '+l)
  line(48,698,1078,698,'#c7d7e2')
  if(example){
    text(55,778,'Что проверить перед заказом',30,navy,'start',700)
    const counterpart=d===16?'По ГОСТ 8144-73 для М16 указана длина 72 мм.':'В таблице 1 ГОСТ 11530-2014 длина 135 мм указана для М22.'
    text(55,847,counterpart,27,blue)
    text(55,899,'Для '+drawing.code+' нужен чертёж изготовителя.',27,blue)
    text(55,991,'Сверьте форму подголовка с отверстием накладки,',26)
    text(55,1034,'а длину резьбы и шаг — с ответной гайкой.',26)
    text(55,1130,'Головка, подголовок и резьба на эскизе показаны условно.',24,gray)
  } else {
    text(55,754,joint?'Со стороны стержня':'Вид со стороны головки',26,navy,'start',700)
    const cx=252,cy=937,m=137, z=m/Math.cos(Math.PI/6)
    const circle=(r,fill='none')=>svg+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" stroke="'+navy+'" stroke-width="3"/>'
    if(joint){
      circle(m,pale)
      const q=d*m/D,t=V*m/D
      svg+='<rect x="'+(cx-q)+'" y="'+(cy-t)+'" width="'+(q*2)+'" height="'+(t*2)+'" rx="'+q+'" fill="white" stroke="'+navy+'" stroke-width="3"/>'
      circle(q*.92,pale)
      vert(475,cy-t,cy+t,cx+3,(d===16?'A₁':'V')+' = '+V)
      hor(cx-m,cx+m,1144,cy+4,cy+4,'Ø'+D)
    }else{
      path('M'+Array.from({length:6},(_,j)=>[cx+z*Math.cos(j*Math.PI/3),cy+z*Math.sin(j*Math.PI/3)].join(' ')).join(' L')+'Z',pale)
      circle(m*.92,'white')
      vert(490,cy-m,cy+m,cx+z*.5+4,'S = '+s)
      hor(cx-z,cx+z,1144,cy+5,cy+5,'e ≥ '+num(e))
    }
    axis(cx-180,cy,cx+180,cy)
    axis(cx,cy-162,cx,cy+161)
    line(555,733,555,1160,'#c7d7e2')
    text(605,754,'Шаг резьбы',26,navy,'start',700)
    const x=627, t=137
    let a='M'+x+' 1010'
    for(let i=0;i<3;i++) a+=' l48 -83 h18 l48 83 h23'
    path(a+' v44 H'+x+'Z',pale,'none')
    path(a)
    hor(x+57,x+57+t,850,919,919,'P = '+num(p))
    text(609,1128,'Профиль показан условно',23,gray)
  }
  function table(title,rows) {
    rect(1115,top,640,62,navy)
    text(1137,top+41,title,26,'white','start',700)
    top+=62
    for(const [i,[name,value]] of rows.entries()){
      rect(1115,top,640,64,i%2?'#f7fafc':pale)
      text(1136,top+41,name,24)
      text(1731,top+41,num(value),25,i===0?orange:blue,'end',700)
      top+=64
    }
    top+=22
  }
  table('Основные размеры, мм',[['Номинальный диаметр  d',d],['Длина от опоры головки  L',l],...example?[]:[['Длина резьбы  b',b],['Шаг резьбы  P',p]]])
  if(example) {
    table('По чертежу изготовителя',[['Длина и шаг резьбы','Уточнить'],['Размеры головки','Уточнить'],['Форма подголовка','Уточнить']])
  }else if(joint){
    const n=d===16
    table('Головка и подголовок, мм',[['Диаметр головки  D',D],['Высота головки  k',k],['Высота подголовка  h',h],['У головки  '+(n?'A₁':'V'),V],['У стержня  '+(n?'A':'V₁'),V1],['Ширина  '+(n?'B':'S'),d],['Радиус головки  R',n?11:k]])
  }else{
    table('Шестигранная головка, мм',[['Размер под ключ  S',s],['Высота головки  k',k],['Диаметр по углам  e, мин.',e],['Опорный диаметр  dw, мин.',dw]])
    table('Исполнение',[['Класс точности',grade],['Исполнение 1','Без отверстий']])
  }
  rect(1115,top,640,132,pale)
  text(1136,top+42,example?'Болт без гайки и шайбы':joint?(d===16?'Комплект с гайкой':'Комплект с гайкой и шайбой'):'Крупный шаг, неполная резьба',25,navy,'start',700)
  text(1136,top+80,example?'Размер взят из карточки товара.':joint?'Размеры относятся к болту.':'Класс прочности и покрытие выбирают',23,blue)
  text(1136,top+111,example?'Требуется сверка с изготовителем.':joint?'Комплектность уточняйте при заказе.':'при заказе.',23,blue)
  return footer()
  function footer(){
    line(44,1199,1755,1199,'#a9becc')
    text(47,1244,'#ПроРельс',27,navy,'start',700)
    text(250,1244,drawing.sheets[0].point,23,gray)
    text(1750,1244,'Справочный эскиз   /   Размеры в мм   /   Без масштаба',22,gray,'end')
    return svg+'</svg>'
  }
}

const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  for (const item of process.argv[2]==='pair' ? pair : [...hexBolts,...jointBolts,...pair]) {
    const svg=sheet(item),base='public/drawings/full/'+item.drawing.slug
    await writeFile(base+'.svg',svg)
    await page.setContent('<style>@page{size:420mm 297mm;margin:0}body{margin:0}svg{display:block;width:420mm;height:296.8mm}</style>'+svg)
    await page.pdf({path:base+'.pdf',preferCSSPageSize:true,printBackground:true})
  }
}finally{await browser.close()}
