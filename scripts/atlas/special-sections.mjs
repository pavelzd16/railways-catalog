// Справочные сечения. Размеры в мм. Ненормированные переходы показаны условно.
import fs from 'node:fs/promises'
import { chromium } from 'playwright'
import { Shape, ExtrudeGeometry, Mesh, MeshStandardMaterial } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { specialSections } from '../../src/entities/drawings/specialSections.ts'

const specs = [
  {
    // ГОСТ Р 55497-2013, рис. 4. Скругления выбраны в пределах интервалов на рисунке.
    profile: 'M12 0 H41 Q42 0 43 0.3 L65 7.67 Q72 10 72 17 V85 Q72 93 64 93 H56 Q46 93 46 83 Q46 77 49 75 Q52 73 52 68 V46 Q52 40 46 40 H3 Q0 40 0 37 V15 Q0 0 12 0 Z',
    length: 244, scale: 7.15, x: 288, y: 272,
    data: [['Ширина полки, мм','72 ± 1,0'],['Высота, мм','93 ± 1,5'],['Толщина стенки, мм','20  +1,5 / −1,0'],['Ширина утолщения, мм','26  +1,5 / −1,0'],['Площадь сечения, см²','38,39'],['Внутреннее скругление, мм','R6 ± 1,5'],['Верхний угол справа, мм','R8…12'],['Нижний угол справа, мм','R6…15']],
    secondary:'Мерные длины заготовок',
    lengths:[['Для перевода 1/9','3 650 мм'],['Для перевода 1/11','4 662 мм'],['Другие мерные длины','7 320 и 9 340 мм'],['Нарезка по проекту','По заявке']],
    caption:'СП850  /  Заготовка под контррельсовый уголок',
    note:'Показано сечение проката до обработки торцов.',
  },
  {
    // ТУ 14-1-3188-10. Заводской каталог, с. 21. Только габариты 129, 65, 25.
    profile: 'M9 0 H42 Q51 0 51 9 V35 Q51 48 64 48 H96 Q97 48 98 47.4 L109 40 H120 Q129 40 129 49 V56 Q129 65 120 65 H9 Q0 65 0 56 V9 Q0 0 9 0 Z',
    length: 290, scale: 5.85, x: 176, y: 385,
    data:[['Ширина профиля, мм','129'],['Общая высота, мм','65'],['Высота края полки, мм','25 ± 1'],['Исполнение','С буртиком'],['Способ изготовления','Горячая прокатка'],['Единица продажи','Тонна']],
    secondary:'Подбор шины',
    lengths:[['Применение','Вагонный замедлитель'],['Место установки','Сортировочная горка'],['Длина шины','По заявке'],['Крепёжные отверстия','По чертежу'],['Профиль поставки','По типу замедлителя']],
    caption:'Тормозная шина вагонного замедлителя',
    note:'Показан вариант с буртиком. Переходы и скругления условные.',
  },
]
const navy='#14364e',blue='#215979',orange='#bf470b'
function points(path) {
  const sh=new Shape()
  for (const token of path.match(/[A-Z][^A-Z]*/g)) {
    const [a,b,c,d]=token.slice(1).trim().split(/ +/).map(Number)
    switch(token[0]){
      case 'M': sh.moveTo(a,b);break
      case 'H': sh.lineTo(a,sh.currentPoint.y);break
      case 'V': sh.lineTo(sh.currentPoint.x,a);break
      case 'Q': sh.quadraticCurveTo(a,b,c,d);break
      case 'L': sh.lineTo(a,b);break
      case 'Z': sh.closePath();break
      default: throw Error(token)
    }
  }
  return sh.getPoints(32).slice(0,-1).map(p=>[p.x,p.y])
}

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
async function model(d,p){
  const [[,w],[,h]]=d.sheets[0].rows
  const shape=new Shape()
  points(p.profile).forEach(([x,y],i)=>shape[i?'lineTo':'moveTo']((x-w/2)/1000,(h-y)/1000))
  shape.closePath()
  const geo=new ExtrudeGeometry(shape,{depth:p.length/1000,bevelEnabled:false})
  geo.translate(0,0,-p.length/2000)
  const mesh=new Mesh(toCreasedNormals(geo,.45),[
    new MeshStandardMaterial({color:0xc2ced8,metalness:.48,roughness:.48}),
    new MeshStandardMaterial({color:0x9caebd,metalness:.73,roughness:.36}),
  ])
  mesh.name=d.code
  const buffer=await new GLTFExporter().parseAsync(mesh,{binary:true})
  await fs.writeFile('public/drawings/'+d.slug+'.glb',new Uint8Array(buffer))
}
function sheet(d,p,sp){
  const X=x=>p.x+x*p.scale, Y=y=>p.y+y*p.scale
  let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1273" font-family="Arial,sans-serif"><title>'+p.caption+'</title>'
  const rect=(x,y,w,h,fill)=>{s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'}
  const text=(x,y,msg,size=24,color=navy,anchor='start',weight=400,attr='')=>{
    s+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+anchor+'" font-weight="'+weight+'" '+attr+'>'+msg+'</text>'
  }
  const line=(x,y,u,v,col='#7590a4',thick=1.6)=>{s+='<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="'+col+'" stroke-width="'+thick+'"/>'}
  function measure(x,y,n,msg,vertical=false){
    s+='<g transform="translate('+x+' '+y+')'+(vertical?' rotate(-90)':'')+'">'
    line(0,0,n,0,blue,2)
    s+='<path d="M0 0l16 -4v8Z M'+n+' 0l-16 -4v8Z" fill="'+blue+'"/>'
    text(n/2,-11,msg,30,navy,'middle',700)
    s+='</g>'
  }
  function horizontal(a,b,ya,yb,level,msg){
    for(const [x,y] of [[a,ya],[b,yb]])line(X(x),Y(y),X(x),level+(level>Y(y)?14:-14))
    measure(X(a),level,(b-a)*p.scale,msg)
  }
  function vertical(a,b,xa,xb,level,msg){
    for(const [y,x] of [[a,xa],[b,xb]])line(X(x),Y(y),level+(level>X(x)?14:-14),Y(y))
    measure(level,Y(b),(b-a)*p.scale,msg,true)
  }
  function call(a,b,x,y,msg){
    let u=X(a),v=Y(b),dir=x<u?1:-1
    line(u,v,x+dir*30,y+7,orange,2);line(x+dir*30,y+7,x,y+7,orange,2)
    s+='<circle cx="'+u+'" cy="'+v+'" r="4" fill="'+orange+'"/>'
    text(x,y,msg,24,'#983c0b',dir===1?'start':'end',700,'stroke="white" stroke-width="4" paint-order="stroke"')
  }
  rect(0,0,1800,1273,'white');rect(42,33,8,47,orange)
  text(69,70,p.caption,38,navy,'start',700)
  text(1755,68,d.standard+'  ·  Размеры в мм',25,blue,'end',600)
  line(42,106,1755,106,'#a9becc')
  text(60,169,'Поперечное сечение',27,navy,'start',700)
  text(1050,169,d.sku,22,blue,'end',600)
  s+='<defs><pattern id="metal" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="#edf4f8"/><path d="M0 13L13 0" stroke="#bfd3df" stroke-width="1"/></pattern></defs>'
  const outline=points(p.profile).map(([a,b])=>X(a).toFixed(2)+','+Y(b).toFixed(2)).join(' ')
  s+='<polygon points="'+outline+'" stroke="'+navy+'" stroke-width="4" fill="url(#metal)" stroke-linejoin="round"/>'
  if(sp){
    horizontal(0,72,15,17,202,'72 ± 1,0')
    horizontal(42,72,0,17,252,'30')
    vertical(0,93,42,64,1000,'93 ± 1,5')
    vertical(0,40,12,3,155,'40')
    vertical(40,75,3,49,155,'35')
    vertical(0,10,42,70,878,'10')
    horizontal(52,72,69,85,998,'20')
    horizontal(46,72,83,85,1067,'26')
    call(3,3.75,210,356,'R12')
    call(71.3,13,967,436,'R8…12')
    call(50.5,41.5,348,651,'R6 ± 1,5')
    call(50.7,73.2,364,770,'R6')
    call(48.5,90.5,392,959,'R10')
    call(70,91,949,969,'R6…15')
  }else{
    horizontal(0,129,56,56,892,'129')
    vertical(0,65,9,9,99,'65')
    vertical(40,65,120,120,1020,'25')
    call(115,40,925,510,'Буртик')
    call(76,48,564,564,'Полка')
    call(26,0,229,290,'Головка')
  }
  const table=(title,rows,top)=>{
    rect(1115,top,640,57,navy)
    text(1135,top+38,title,25,'white','start',700)
    if(top===135)text(1735,top+38,'Значение',23,'white','end',700)
    rows.forEach(([key,value],i)=>{
      const y=top+57+i*54
      rect(1115,y,640,54,i%2?'#f7fafc':'#eaf1f6')
      text(1135,y+35,key,23)
      text(1735,y+35,value,23,top===135&&i<2?orange:blue,'end',700)
    })
    return top+57+54*rows.length
  }
  let bottom=table('Параметр',p.data,135)
  bottom=table(p.secondary,p.lengths,bottom+24)
  rect(1115,bottom+25,640,118,'#edf4f8')
  text(1135,bottom+67,sp?'Указаны длины заготовок до сборки.':'Сечение приведено для справки.',23,navy,'start',600)
  text(1135,bottom+107,sp?'Допуски по длине сверяют с заказом.':'Уточните тип замедлителя при заказе.',22,blue)
  text(60,1152,p.note,23,blue)
  line(42,1206,1755,1206,'#a9becc')
  text(42,1248,'#ПроРельс',25,navy,'start',700)
  text(245,1247,d.sheets[0].point,20,blue)
  text(1755,1247,'Справочно   /   Без масштаба   /   Сверьте с чертежом партии',20,blue,'end')
  return s+'</svg>'
}

const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  for(const [i,d] of specialSections.entries()){
    const p=specs[i],base='public/drawings/full/'+d.slug
    await model(d,p)
    const svg=sheet(d,p,i===0)
    await fs.writeFile(base+'.svg',svg)
    await page.setContent('<style>@page{size:420mm 297mm;margin:0}body{margin:0}svg{display:block;width:420mm;height:296.8mm}</style>'+svg)
    await page.pdf({path:base+'.pdf',preferCSSPageSize:true,printBackground:true})
  }
}finally{await browser.close()}
