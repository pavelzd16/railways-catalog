import {drilling} from './review.mjs'

// Нижняя полоса листа. Продольная и поперечная шкалы независимы.
const fmt=v=>String(+v.toFixed(3)).replace('.',',')
export function jointDiagram(code,rows,slots){
 const r=Object.fromEntries(rows)
 const us=drilling[code]
 const first=r['От торца до центра первого отверстия'],pitch=r['Шаг овальных отверстий']
 const [offsets,d,h]=slots?[[first,first+pitch],...slots]:
   us?[code.startsWith('ASCE')?[63.5,190.5]:[101.6,228.6,381],...us]:
   code.startsWith('РТ')?[[76,236],30,82]:
   code==='Р38'?[[56,166,326],29,r['Ось отверстий от основания']]:
   code==='Р50'?[[66,216,356],34,68.5]:[[96,316,446],36,code==='Р65'?78.5:80.4]
 let s='<g class="joint" fill="#14364e">'
 const line=(x,y,X,Y,axis=false)=>s+='<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+(axis?'#bf470b" stroke-dasharray="14 4 2 4':'#215979')+'" stroke-width="1.6"/>'
 const text=(x,y,l,size=21,anchor='start',weight=400)=>s+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+anchor+'" font-weight="'+weight+'">'+l+'</text>'
 const dim=(x,y,L,value,vertical=false)=>{
  s+='<g transform="translate('+x+' '+y+')'+(vertical?' rotate(-90)':'')+'">'
  line(0,0,L,0)
  s+='<path fill="#215979" d="M0 0l9 -3v6ZM'+L+' 0l-9 -3v6Z"/>'
  text(L/2,-6,value,20,'middle',700)
  s+='</g>'
 }
 const x0=421,y=1064,k=484/offsets.at(-1),end=1048
 text(65,994,slots?'Овальные отверстия':'Болтовой стык',25,'start',700)
 if(slots){
  text(65,1036,'2 отв.   '+d+' × '+h+' мм   ·   R'+fmt(h/2))
  text(65,1076,'Между центрами дуг   '+(d-h)+' мм')
  text(65,1116,'Первая ось от торца   '+fmt(first)+' мм')
  text(65,1156,'Шаг   '+fmt(pitch)+' мм',21,'start',700)
 }else{
  text(65,1036,offsets.length+' отв.   Ø'+fmt(d)+' мм',22,'start',700)
  text(65,1076,'Ось от подошвы   '+fmt(h)+' мм')
  text(65,1116,us?'* Отступы по шагам сверления':'* Шаг по расстояниям от торца',19)
  text(65,1156,/^Р(50|65|75)$/.test(code)?'Фаски 1,5–3 мм при ≈45°':'Размеры от торца до осей',19)
 }
 line(x0,987,x0,1154);line(x0,1017,end,1017);line(x0,1111,end,1111)
 let prev=0
 const w=slots?64*d/h:58
 for(const dist of offsets){
  const x=x0+k*dist
  s+=slots?'<rect x="'+(x-w/2)+'" y="1032" width="'+w+'" height="64" rx="32"':'<circle cx="'+x+'" cy="'+y+'" r="29"'
  s+=' fill="white" stroke="#215979" stroke-width="2.4"/>'
  line(x,988,x,1132,true)
  dim(x0+prev*k,1004,(dist-prev)*k,fmt(dist-prev)+(!slots&&!us&&prev?'*':''))
  if(!slots)text(x,1157,fmt(dist)+(us&&prev?'*':''),21,'middle',700)
  if(slots){
   line(x-w/2,1070,x-w/2,1166);line(x+w/2,1070,x+w/2,1166)
   dim(x-w/2,1160,w,d)
   for(const cx of [x-w/2+32,x+w/2-32])line(cx,1024,cx,1104,true)
  }
  prev=dist
 }
 line(x0-10,y,end-66,y,true)
 if(slots){
  for(const yy of [1032,1096])line(905+w/2-32,yy,1044,yy)
  dim(1037,1096,64,h,true)
 }else{
  line(925,1043,971,1004);text(974,1005,'Ø'+fmt(d),19,'start',700)
  line(978,y,1040,y);dim(1035,1111,47,fmt(h),true)
 }
 return s+'</g>'
}
