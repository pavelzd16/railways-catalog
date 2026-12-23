import {leaders} from './leaders.mjs'
import {r43Drilling} from './r43.mjs'
import {baseDiagram} from './base.mjs'
import {drilling} from './review.mjs'
// From project root: node scripts/atlas/build.mjs
import fs from 'node:fs'
import {chromium} from 'playwright'
import {profiles,weldedSheet} from '../../src/entities/drawings/library.ts'
import {dimensions} from './values.mjs'
const folder='public/drawings/', out=folder+'full/'
fs.mkdirSync(out,{recursive:true})
const navy='#14364e',blue='#215979',orange='#bf470b'
const fmt=x=>typeof x==='number'?String(+x.toFixed(5)).replace('.',','):String(x)
const val=x=>Number(x.replace(',','.'))
const esc=x=>fmt(x).replaceAll('&','&amp;').replaceAll('<','&lt;')
function build(d,sheet){
 const id=sheet.id, code=d.code
 if(/^РП/.test(code)){
  // ГОСТ Р 51045-2014, табл. Б.1
  const section = {РП50:65.99,РП65:82.65,РП75:95.037}[code]
  const [ix,iy,it,w1,w2,w3]={
    РП50:[2011,375,201,285,245,55],РП65:[3540,564,288,435,358,75],РП75:[4491,665,401,509,432,89],
  }[code]
  return fs.readFileSync('scripts/atlas/'+id.slice(5)+'.svg','utf8')
   .replace('Размеры A и B относятся к головке',fmt(section)+' см²   ·   '+fmt(d.mass)+' кг/м')
   .replace('</svg>','<text x="40" y="1049" font-size="17" fill="#14364e">Iₓ / Iᵧ / Iк, см⁴   '+ix+' / '+iy+' / '+it+'      ·      W низ / верх / край, см³   '+w1+' / '+w2+' / '+w3+'</text><text x="250" y="1104" font-size="18" fill="#205d82">Табл. 1, Б.1   ·   Рис. А.'+({РП50:1,РП65:3,РП75:5})[code]+'</text></svg>')
 }
 const raw=fs.readFileSync(folder+id+'.svg','utf8')
 const rows=dimensions(d,sheet)
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1273" font-family="Arial,sans-serif"><title>'+code+' • Размеры профиля</title>'
 function rect(x,y,w,h,fill){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'}
 function text(x,y,label,size=22,fill=navy,anchor='start',weight=400){
  s+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+fill+'" font-weight="'+weight+'">'+esc(label)+'</text>'
 }
 function line(x,y,r,t,color=blue,attr=''){s+='<path d="M'+x+' '+y+' L'+r+' '+t+'" stroke="'+color+'" stroke-width="1.6" '+attr+'/>'}
 rect(0,0,1800,1273,'white')
 rect(42,33,8,47,orange)
 text(69,70,code+'   /   '+d.family+' рельсы',38,navy,'start',700)
 text(1755,68,d.standard+'   ·   Размеры в мм',25,blue,'end',600)
 line(42,106,1755,106,'#a9becc')
 s+=raw.replace('<svg ','<svg id="baseProfile" x="30" y="126" ').replace('width="1120" height="840"','width="1070" height="802.5"').replace(/<style>([\s\S]*?)<\/style>/g,(_,css)=>'<style>'+css.replace(/(^|})([^{}]+){/g,(_m,end,sel)=>end+sel.split(',').map(q=>'#baseProfile '+q).join(',')+'{')+'</style>')
 s+=leaders(d,raw,rows)
 rect(1115,135,640,52,navy)
 text(1132,170,'Параметр',23,'white','start',700);text(1736,170,'Значение',23,'white','end',700)
 const calculated=code==='Р33'||d.series==='Special'||d.series==='ASCE'
 const height=Math.min(52,(calculated?680:991)/rows.length),size=Math.min(22,height*.68)
 rows.forEach(([key,value],i)=>{
  if(value==null||!fmt(value))throw Error(code+' '+key)
  const y=187+i*height
  rect(1115,y,640,height,i%2?'#f8fafc':'#ebf2f6')
  s+='<g class="pair">'
  text(1132,y+height*.5+size*.34,key,size,navy)
  text(1736,y+height*.5+size*.34,value,size,i<3?orange:blue,'end',700);s+='</g>'
 })
 const [,K,B]=sheet.rows.slice(0,3).map(r=>val(r[1]))
 const web=val(sheet.rows.find(([k])=>k.startsWith('Толщина шейки'))[1])
 const rail=/^Р(50|65|75)$/.test(code),weld=id.endsWith('-svarka')
 const mine=['Р38','Р43'].includes(code),tram=code.startsWith('РТ')
 const slots=({'Р8':[22,16],'Р11':[22,16],'Р18':[26,19],'Р24':[29,22]})[code]
 rect(42,953,1037,229,'#f1f6f9')
 if(code==='Р43'){
  s+=r43Drilling()
 }else if((rail&&!weld)||mine||tram||drilling[code]){
  const [offsets,diameter,axis]=drilling[code]?[code.startsWith('ASCE')?[63.5,190.5]:[101.6,228.6,381],...drilling[code]]:tram?[[76,236],30,82]:mine?[[56,166,326],29,code==='Р38'?52.5:62.5]:code==='Р50'?[[66,216,356],34,68.5]:[[96,316,446],36,code==='Р65'?78.5:80.4]
  text(67,995,'Болтовой стык',26,navy,'start',700)
  text(67,1038,'Вариант с отверстиями Ø'+fmt(diameter))
  text(67,1077,'Ось от подошвы — '+fmt(axis)+' мм')
  text(67,1126,'Размеры от торца до центров'+(drilling[code]?'*':''),20,blue)
  if(drilling[code])text(67,1160,'* Расчёт по шагу отверстий',18,blue)
  const origin=446,scale=536/offsets.at(-1),cy=1062
  line(origin,980,origin,1156,navy);line(origin,993,1051,993,navy);line(origin,1132,1051,1132,navy)
  for(const off of offsets){
   const x=origin+scale*off
   s+='<circle cx="'+x+'" cy="'+cy+'" r="'+diameter*scale/2+'" fill="white" stroke="'+blue+'" stroke-width="2.5"/>'
   line(x,1011,x,1139,orange,'stroke-dasharray="14 5 3 5"');text(x,1166,off,24,blue,'middle',700)
  }
  line(origin-12,cy,1052,cy,orange,'stroke-dasharray="14 5 3 5"')
 }else if(slots){
  const [w,h]=slots,scale=143/h,x=810-w*scale/2
  text(67,999,'Овальное отверстие в шейке',26,navy,'start',700)
  text(67,1045,'Длина × высота     '+w+' × '+h+' мм')
  text(67,1085,'Радиус торцов       R'+fmt(h/2))
  text(67,1125,'Между центрами дуг     '+(w-h)+' мм  ·  расчёт',20,blue)
  const slotData=Object.fromEntries(rows)
  const first=slotData['От торца до центра первого отверстия']
  if(first)text(67,1160,'Первая ось от торца   '+fmt(first)+' мм   /   Шаг   '+slotData['Шаг овальных отверстий']+' мм',20,blue,'start',700)
  else text(67,1160,'Расположение отверстий сверьте по чертежу 4 ГОСТ 6368-82.',18,blue)
  s+='<rect x="'+x+'" y="1015" rx="71.5" width="'+w*scale+'" height="143" fill="white" stroke="'+blue+'" stroke-width="3"/>'
  line(x-18,1086.5,1620-x+18,1086.5,orange,'stroke-dasharray="14 4 3 4"')
  for(let cx of [x+71.5,1620-x-71.5])line(cx,1008,cx,1165,orange,'stroke-dasharray="14 4 3 4"')
  line(x,1000,1620-x,1000);line(x,990,x,1078);line(1620-x,990,1620-x,1078)
  text(810,994,w,21,blue,'middle',700);text(968,1093,h,23,blue,'middle',700)
 }else{
  baseDiagram({code,B,web,rect,text,line,blue,orange,navy,fmt})
 }
 if(calculated){
  let y=230+height*rows.length
  text(1132,y,'Расчётные размеры по оси симметрии',24,navy,'start',700)
  for(const [name,v] of [['Половина ширины головки',K/2],['Половина толщины шейки',web/2],['Вынос подошвы от грани шейки',(B-web)/2],['Вынос головки от грани шейки',(K-web)/2],['Вынос подошвы за головку',(B-K)/2]]){
   y+=47;text(1132,y,name);text(1736,y,v,22,blue,'end',700)
  }
 }
 line(42,1206,1755,1206,'#a9becc')
 text(42,1248,'#ПроРельс',25,navy,'start',700)
 const source=code==='Р33'?'ЕВРАЗ НТМК · Каталог 2025':code.startsWith('КР')?'Рис. '+(code==='КР70'?1:2)+' · Табл. 1–3':d.series==='QU'?'Геометрия по AGICO, табл. 1 · Справочно':
   d.series==='A'?'DIN 536-1 · Wirth Rail, 2023':d.series==='CR'?'Wirth Rail, 2023 · С. 16, '+sheet.point.match(/с\. (\d+)/)[1]:
   d.series==='ASCE'?'Wirth Rail, 2023 · С. 48, '+({ASCE60:54,ASCE80:56,ASCE85:57})[code]:d.series==='Special'?'Wirth Rail, 2023 · С. '+(code==='CR100'?41:37):
   d.series?(code==='S31'?'ArcelorMittal, с. 67':'Wirth Rail, 2023 · С. '+sheet.point.match(/с\. (\d+)/)[1]):
   rail?'Табл. 2–4, Д.1 · Профиль '+code:mine?(code==='Р38'?'Рис. 1–2':'Рис. 3–4')+' · Табл. 1':
   tram?'Рис. 2, А.'+(1+['РТ58','РТ60Е','РТ62','РТ62Е'].indexOf(code))+' · Поправка 2016 г.':
   code.startsWith('ОР')?'Приложение Г · Изм. № 2':code.startsWith('РК')?'Рис. '+(code==='РК50'?1:2)+' · Табл. А.1':sheet.point
 text(245,1247,source,19,blue)
 text(1755,1247,(weld?'Без болтовых отверстий   /   ':'')+'Справочно   /   Без масштаба   /   Сверьте с паспортом партии',20,blue,'end')
 return s+'</svg>'
}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 for(const d of profiles){
  if(process.argv.length>2 && !process.argv.slice(2).includes(d.code))continue
  for(const sheet of [d.sheets[0],weldedSheet(d)].filter(Boolean)){
   const content=build(d,sheet),id=sheet.id
   if(/NaN|undefined|<script/.test(content))throw Error(id)
   await page.setContent('<style>body{margin:0}body>svg{width:420mm;height:296.8mm;display:block}@page{size:420mm 297mm;margin:0}</style>'+content)
   const errors=await page.evaluate(()=>{
    let problems=[]
    for(const g of document.querySelectorAll('.pair')){
     const [a,b]=g.children
     while(a.getBBox().x+a.getBBox().width+12>b.getBBox().x&&+a.getAttribute('font-size')>16)a.setAttribute('font-size',+a.getAttribute('font-size')-1)
     if(a.getBBox().x+a.getBBox().width+8>b.getBBox().x)problems.push(g.textContent)
    }
    return problems
   })
   if(errors.length)throw Error(id+': '+errors.join(','))
   const svg=await page.locator('body>svg').evaluate(el=>new XMLSerializer().serializeToString(el))
   fs.writeFileSync(out+id+'.svg',svg)
   const pages=[svg,...d.sheets.slice(1).filter(s=>!s.id.endsWith('-osnovnye')).map(s=>fs.readFileSync(folder+s.id+'.svg','utf8'))]
   await page.setContent('<style>@page{size:420mm 297mm;margin:0}body{margin:0}img{width:420mm;height:296.8mm;display:block;break-after:page;object-fit:contain}</style>'+pages.map(s=>'<img src="data:image/svg+xml;base64,'+Buffer.from(s).toString('base64')+'">').join(''))
   if(!await page.evaluate(()=>[...document.images].every(i=>i.naturalWidth)))throw Error('SVG '+id)
   await page.pdf({path:out+id+'.pdf',preferCSSPageSize:true,printBackground:true})
  }
 }
}finally{await browser.close()}
