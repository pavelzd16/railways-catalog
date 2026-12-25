import {sectionDetails,industrial,variant33} from './details.mjs'
import {jointDiagram} from './joints.mjs'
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
  const template=fs.readFileSync('scripts/atlas/'+id.slice(5)+'.svg','utf8')
   .replace('Размеры A и B относятся к головке',fmt(section)+' см²   ·   '+fmt(d.mass)+' кг/м')
   .replace('</svg>','<text x="40" y="1049" font-size="17" fill="#14364e">Iₓ / Iᵧ / Iк, см⁴   '+ix+' / '+iy+' / '+it+'      ·      W низ / верх / край, см³   '+w1+' / '+w2+' / '+w3+'</text><text x="250" y="1104" font-size="18" fill="#205d82">Табл. 1, Б.1   ·   Рис. А.'+({РП50:1,РП65:3,РП75:5})[code]+'</text></svg>')
  return industrial(template,code)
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
 if(code.startsWith('КР')||/^Р(8|11|18|24|33|38|43|50|65|75)$/.test(code)){
  s+=leaders(d,raw,rows)
 }else{
  s+=raw.replace('<svg ','<svg id="baseProfile" x="30" y="126" ').replace('width="1120" height="840"','width="1070" height="802.5"').replace(/<style>([\s\S]*?)<\/style>/g,(_,css)=>'<style>'+css.replace(/(^|})([^{}]+){/g,(_m,end,sel)=>end+sel.split(',').map(q=>'#baseProfile '+q).join(',')+'{')+'</style>')
  s+=leaders(d,raw,rows)+sectionDetails(d,raw,rows)
 }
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
 if(!code.startsWith('КР'))rect(42,953,1037,229,'#f1f6f9')
 if(code.startsWith('КР')){
  text(42,1156,'* Размеры и углы рассчитаны по контуру с округлением до 0,01 мм и 1″.',20,blue)
  text(42,1184,code==='КР140'?'R40 и R60 сопряжены без прямого участка. Параметры сечения по табл. 2.':'Площадь, положение оси X–X, моменты и масса приведены по таблице 2 ГОСТа.',20,blue)
 }else if(code==='Р43'){
  s+=r43Drilling()
 }else if((rail&&!weld)||mine||tram||drilling[code]||slots){
  s+=jointDiagram(code,rows,slots)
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
 const source=code==='Р33'?'Профиль по каталогу 2025 г.':code.startsWith('КР')?'Рис. '+(code==='КР70'?1:2)+' · Табл. 1–3':d.series?'Справочный профиль · Размеры по каталогу':
   rail?'Табл. 2–4, Д.1, Ж.1 · Прил. Г':mine?(code==='Р38'?'Рис. 1–2 · Поправка 2025 г.':'Рис. 3–4')+' · Табл. 1':
   tram?'Рис. 2, А.'+(1+['РТ58','РТ60Е','РТ62','РТ62Е'].indexOf(code))+' · Поправка 2016 г.':
   code.startsWith('ОР')?'Приложение Г · Изм. № 2':code.startsWith('РК')?'Рис. '+(code==='РК50'?1:2)+' · Табл. А.1':sheet.point
 text(245,1247,source,19,blue)
 if(code.startsWith('КР'))text(1755,1247,'Справочный чертёж   /   Без масштаба   /   Сверьте с паспортом партии',19,blue,'end')
 else if(code!=='Р43')text(1755,1247,(weld?'Без болтовых отверстий   /   ':'')+'* Справочно или по расчёту   /   Без масштаба   /   Сверьте с паспортом партии',19,blue,'end')
 else text(1755,1247,(weld?'Без болтовых отверстий   /   ':'')+'Справочно   /   Без масштаба   /   Сверьте с паспортом партии',20,blue,'end')
 return s+'</svg>'
}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const others=process.argv.includes('--others')
 for(const d of [...profiles,{code:'ТМ-0018',sheets:[{id:'rels-r33-tm0018'}]}]){
  if(others&&d.code==='Р43')continue
  if(!others && process.argv.length>2 && !process.argv.slice(2).includes(d.code))continue
  for(const sheet of [d.sheets[0],d.code!=='ТМ-0018'&&weldedSheet(d)].filter(Boolean)){
   const content=d.code==='ТМ-0018'?variant33():build(d,sheet),id=sheet.id
   if(/NaN|undefined|<script/.test(content))throw Error(id)
   await page.setContent('<style>body{margin:0}body>svg{width:420mm;height:296.8mm;display:block}@page{size:420mm 297mm;margin:0}</style>'+content)
   const errors=await page.evaluate(()=>{
    let problems=[]
    // Проводим вспомогательные линии под надписями базового сечения.
    const base=document.querySelector('#baseProfile')
    const outline=base?.querySelector('path[fill^="url(#"]')
    if(outline&&document.querySelector('.supplement')){
     const layer=document.createElementNS(base.namespaceURI,'g')
     layer.setAttribute('transform','scale('+(base.viewBox.baseVal.width/448)+')')
     for(const el of document.querySelectorAll('.supplement > path'))layer.append(el)
     outline.after(layer)
    }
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
   const pages=[svg]
   await page.setContent('<style>@page{size:420mm 297mm;margin:0}body{margin:0}img{width:420mm;height:296.8mm;display:block;break-after:page;object-fit:contain}</style>'+pages.map(s=>'<img src="data:image/svg+xml;base64,'+Buffer.from(s).toString('base64')+'">').join(''))
   if(!await page.evaluate(()=>[...document.images].every(i=>i.naturalWidth)))throw Error('SVG '+id)
   await page.pdf({path:out+id+'.pdf',preferCSSPageSize:true,printBackground:true})
  }
 }
}finally{await browser.close()}
