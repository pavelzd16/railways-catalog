import fs from 'node:fs'
import {drilling} from './review.mjs'

const fmt=v=>typeof v==='number'?String(+v.toFixed(5)).replace('.',','):v
const num=v=>Number(String(v).replace(',','.').replace('−','-'))
const ref=v=>fmt(v)+'*'
const round=n=>+n.toFixed(3)
// Размеры в мм задаются явно. Координаты нужны только для привязки графики.
function tools(){
 let s=''
 function line(x,y,a,b,dash=false){
  s+='<path stroke="'+(dash?'#a95319':'#658499')+'" stroke-width=".52" '+(dash?'stroke-dasharray="7 2 1 2" ':'')+'d="M'+round(x)+' '+round(y)+'L'+round(a)+' '+round(b)+'"/>'
 }
 function text(x,y,value,size=8.9,color='#14364e'){
  s+='<text x="'+round(x)+'" y="'+round(y)+'" text-anchor="middle" fill="'+color+'" font-size="'+size+'" font-weight="600" paint-order="stroke" stroke="#fff" stroke-width="2.1">'+fmt(value)+'</text>'
 }
 function span(x,y,n,label,vert,at){
  n=round(n)
  if(!(n>0)||!label||/NaN|undefined/.test(label))throw Error('Размер '+label+' при длине '+n)
  const small=n<fmt(label).toString().length*4.8+6
  const p=small?-3.8:3.8
  s+='<g transform="translate('+round(x)+' '+round(y)+')'+(vert?' rotate(-90)':'')+'"><path stroke="#215979" stroke-width=".64" d="M'+(small?-6:0)+' 0H'+(small?n+6:n)+'"/><path fill="#215979" d="M0 0l'+p+' -1.15v2.3ZM'+n+' 0l'+(-p)+' -1.15v2.3Z"/>'
  text(at??(small?n+14:n/2),-2.4,label)
  s+='</g>'
 }
 function v(x,top,bot,val,from,at){
  if(from!=null)for(const y of [top,bot])line(from,y,x+(x>from?3:-3),y)
  span(x,bot,bot-top,val,true,at)
 }
 function h(left,right,y,val,from,at){
  if(from!=null)for(const x of [left,right])line(x,from,x,y+(y>from?3:-3))
  span(left,y,right-left,val,false,at)
 }
 return {line,v,h,text,result:()=>s}
}
export function sectionDetails(d,raw,rows){
 const c=d.code,ser=d.series
 if(c==='Р43')return ''
 const r=Object.fromEntries(rows), get=k=>num(r[k])
 const [H,K,B,W]=rows.slice(0,4).map(row=>num(row[1]))
 const rail=/^Р(50|65|75)$/.test(c)
 const k=rail?448/1440:.4
 const path=raw.match(/<path d="([^"]+)"[^>]*fill="url\(#/)[1]
 const pts=Array.from(path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g),m=>[+m[1]*k,+m[2]*k])
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 const e=Math.max(...xs),b=Math.max(...ys),t=Math.min(...ys)+(c==='РТ62'?4.2*(e-Math.min(...xs))/B:0)
 const z=(b-t)/H,l=e-B*z,m=(l+e)/2
 const top=n=>t+n*z,bot=n=>b-n*z,right=n=>m+n*z,left=n=>m-n*z
 const {line,v,h,text,result}=tools()
 function call(x,y,tx,ty,value){
  let dist=Infinity,p
  for(let i=1;i<pts.length;i++){
   const [a,b]=pts[i-1],dx=pts[i][0]-a,dy=pts[i][1]-b
   const u=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
   const q=[a+dx*u,b+dy*u],g=Math.hypot(x-q[0],y-q[1])
   if(g<dist){dist=g;p=q}
  }
  if(dist>18)throw Error(c+' '+value+' '+dist)
  line(...p,tx,ty+1);line(tx-8,ty+1,tx+8,ty+1);text(tx,ty-1,value,8.7,'#963d0d')
 }
 function level(n,x=23,title='X–X',label=n,tx=106){
  const y=bot(n)
  line(x-4,y,m+10,y,true);line(x-4,b,l,b)
  v(x,y,b,label);text(tx,y-3,title,8,'#964010')
 }
 function chord(n,y=66,axis=m,label=n){
  h(axis-n*z/2,axis+n*z/2,y,label,t+1)
 }
 function edge(n,x=375){
  v(x,bot(n),b,n,e)
 }
 function projection(){
  h(l,left(W/2),b+13,ref((B-W)/2),b)
  h(right(W/2),e,b+13,ref((B-W)/2),b)
 }
 if(rail){
  const a=get('Высота головки по оси'),g=get('Высота подошвы по оси'),f=get('До линии центров радиусов от верха')
  v(406,top(a),top(f),ref(f-a),m+15)
  const torsion=get('Центр кручения от подошвы')
  line(m-8,bot(torsion),m+8,bot(torsion),true)
  line(135,bot(torsion)-15,154,bot(torsion))
  v(98,bot(torsion),b,torsion,m)
  text(133,bot(torsion)-18,'Центр кручения',7.4)
  h(l,m,b+12,ref(B/2),b)
  v(384,top(f),bot(g),ref(H-g-f),m+12,25)
 }else if(c==='Р38'){
  const y=bot(59.5)
  level(67.5,23,'Нейтральная ось',67.5,148)
  line(46,y,397,y,true);text(144,y+10,'Ось отверстий',8,'#964010')
  v(50,y,b,59.5);line(45,b,l,b)
  v(105,top(40),y,35.5,m);v(105,y,bot(24),35.5,m)
  h(m,right(39.5),302,39.5,bot(24-39.5/3))
  edge(9,343)
  h(l,left(39.5),302,ref(17.5),bot(9))
  h(left(34),m,52,ref(34),t)
  h(m,right(34),52,ref(34),t)
 }else if(/^Р(8|11|18|24)$/.test(c)){
  // ГОСТ 6368-82, черт. 1–4. Нейтральная ось на эскизе и ЦТ из приложения даны раздельно.
  const [offset,neutral,reach,drop,side,lower,heel]={
    Р8:[35,28.9,63,5,11.2,15,10],Р11:[45.5,39.6,62.5,7.5,15.8,20.6,10],
    Р18:[51,42.9,34.3,7.25,18.6,27.75,15],Р24:[61.5,53.6,132.5,10.1,23.1,29.15,14.9],
  }[c]
  level(neutral,22,'Нейтральная ось',neutral,135)
  if(c==='Р8')v(22,t,bot(neutral),36.1,left(K/2))
  const half=num(rows[4][1])/2
  v(49,top(get('Высота головки по оси')),top(offset),ref(half),m)
  v(49,top(offset),bot(get('Высота подошвы по оси')),ref(half),m)
  text(142,top(offset)+11,'Ось отверстий',8,'#964010')
  if(c==='Р8'){
   call(left(8),top(14.7),131,106,'1:3,5')
   call(right(11),bot(9),310,242,'1:3,5')
   call(l+3,bot(4.3),99,258,'R2,5')
   v(396,t,top(offset),35,m+5)
   v(101,t,top(13.4),13.4,left(K/2))
   edge(4.3,397)
  }
  if(c==='Р11')call(m+3,t,325,49,'R95')
  for(const [x,a] of [[376,drop],[401,side],[426,lower]])v(x,t,top(a),ref(a),right(K/2))
  v(427,bot(heel),b,ref(heel),e)
  text(229,336,'До пересечения продолжений уклонов от оси профиля   '+ref(reach)+' мм',8.5)
  if(c==='Р18'||c==='Р24'){
   const w=11
   h(left(w/2),right(w/2),bot(get('Высота подошвы по оси')+5),w,undefined,34)
   if(c==='Р18')h(left(w/2),right(w/2),top(36),w,undefined,34)
  }
 }else if(c.startsWith('КР')){
  const y=get('Центр тяжести от основания'),dep=c==='КР70'?37.45:get('Головка h₁'),foot=get('Подошва h₂')
  level(y,26,'X–X',y,131)
  v(26,t,bot(y),fmt(H-y),left(K/2))
  v(398,top(dep),bot(foot),ref(H-dep-foot),m+18)
  edge(get('Перо h₄'),400)
  h(l,m,b+13,ref(B/2),b)
  if(c==='КР70'){
   v(424,t,top(dep),dep,right(36))
   call(m-49,top(31),120,127,'1:4')
  }
 }else if(c==='Р33'){
  chord(K/2,67,m-K*z/4,ref(K/2))
  h(m,right(K/2),67,ref(K/2),t)
  h(left(K/2),left(W/2),151,ref((K-W)/2),top(29))
  h(right(W/2),right(K/2),151,ref((K-W)/2),top(29))
  h(m,right(W/2),198,ref(W/2),undefined,27)
  text(207,305,'Вынос подошвы от шейки   49* мм   ·   Высота шейки   68 мм',8.4)
 }else if(c.startsWith('РК')){
  const big=c==='РК65'
  const [dep,foot,ledge,tip,dx,small]=big?[65,30,22.5,21,30,7.5]:[62,27,19.7,20.7,29,7.5]
  const axis=l+dx*z
  v(93,t,top(dep),dep,l);v(93,top(dep),bot(foot),H-dep-foot,l)
  v(93,bot(foot),b,foot,l);v(119,t,top(15),15,l,7)
  v(123,top(dep-small),top(dep),small,l,18)
  v(126,bot(ledge),b,ledge,l)
  v(356,bot(tip),b,tip,e)
  v(423,bot(big?135:112),b,big?135:112,axis+W*z/2,36)
  h(l,axis,b+14,dx,b)
  h(axis+W*z/2,e,b+14,32,b)
  const x0=l-(big?4:1)*z
  h(x0,x0+(big?18:19)*z,67,big?18:19,t)
  h(x0,x0+2*z,93,2,t,-12)
  h(axis,axis+W*z/2,189,W/2,top(dep),23)
  call(l+16,top(dep+4),142,154,'R32')
  call(l+12,bot(foot-3),148,221,'1:4')
  if(big)h(l,axis-W*z/2,184,20,top(73),-11)
  call(l+1,t+3,146,51,'R4…10')
  call(l+1,b-2,133,277,'R8…16')
  if(big)v(74,t,top(40),40,l)
 }else if(c.startsWith('ОР')){
  const [a,g,dep,u,w,q,off,foot,rr,slope,rr2]={
   ОР50:[37.8,35.1,57.15,37.6,46.35,15.4,34,28,14,'1:4',14],
   ОР65:[39.8,36.5,62.75,37.9,50.15,15.67,30,30,16,'1:3,5',10],
   ОР75:[38.4,36,64.55,36.7,57.55,15.6,27.5,32,16,'1:3,75',10],
  }[c]
  const ax=l+48*z
  h(ax-a*z,ax,46,a,t+6);h(ax,ax+g*z,46,g,t+6)
  v(69,t,top(dep),dep,ax);v(99,t,top(u),u,ax-a*z)
  v(362,t,top(q),q,ax+g*z);v(393,t,top(w),w,ax)
  v(386,bot(foot),b,foot,ax)
  h(l,ax,b+23,48,b);h(ax-off*z,ax,top(dep+8),off,top(dep))
  call(l+37,bot(foot-3),104,215,'1:4')
  call(l+3,b-19,74,222,'R8');call(l+1,b-1,74,266,'R6')
  call(ax-a*z+2,top(u+6),119,top(u+17),'R4')
  call(ax+g*z-2,top(w-12),290,top(w-8),'R4')
  call(ax+g*z-2,top(22),286,top(25),'1:20')
  call(ax-off*z,top(dep+3),82,top(dep+18),'R'+rr)
  call(ax+(W-off)*z,top(w),280,top(w+6),'R'+rr2)
  text(229,305,'Хорды головки    A = '+fmt(rows[15][1])+'     B = '+fmt(rows[16][1])+'     ·     Слева 1:4     справа '+slope,8.3)
 }else if(c.startsWith('РТ')){
  const [u,q,shift,y,lip,rad]={
   РТ58:[39.4,61.9,0,93.5,15,'R300'],РТ60Е:[41.15,69.05,7.09,94.34,15.25,'R225'],
   РТ62:[39.4,61.9,0,98.4,15,'R300'],РТ62Е:[41.2,63,8.96,97.31,15.03,'R225'],
  }[c]
  const ax=right(shift),gl=ax+lip*z,gh=num(rows[4][1]),width=num(rows[7][1])
  const [ra,rb]=r['Скругления дна желоба'].split(' / ')
  const [p1,p2]=r['Высота пазухи h₁ / h₂'].split(' / ').map(num)
  level(y,21,'X–X',y,126)
  v(78,t,top(u),u,ax-11);v(395,t,top(q),q,ax+21)
  v(94,top(u),top(u+p1),p1,ax-7)
  v(364,top(q),top(q+p2),p2,ax+6)
  h(gl-K*z,gl+(width-K)*z,44,width,t)
  call(ax-20,t,103,63,rad)
  call(gl+6,top(num(rows[5][1])-3),258,150,ra)
  call(gl+(gh-8)*z,top(num(rows[5][1])-4),309,117,rb)
  v(434,bot(82),b,82,ax+5,61)
  text(378,bot(82)-3,'Ось отверстий',8,'#964010')
  edge(get('Высота пера подошвы'),330)
  const normal=c==='РТ58'||c==='РТ62'
  call(gl-K*z+4,t+2,112,81,normal?'R9':c==='РТ60Е'?'R5':'R4')
  call(gl-K*z+4,top(u-12),119,101,normal?'R6':c==='РТ60Е'?'R15':'R4')
  line(gl-K*z,top(10),gl+(width-K)*z,top(10),true)
  for(const [x,letter] of [[gl-K*z,'A'],[gl,'B'],[gl+gh*z,'C'],[gl+(width-K)*z,'D']])text(x-3,top(10)+9,letter,7.3)
  if(normal){
   call(gl-5,t+4,146,78,'R80')
   call(gl+2,t+13,288,105,'1:6')
   call(gl+(gh-3)*z,t+16,314,93,'1:3,5')
   call(gl+(gh+5)*z,t-num(r['Превышение губы над головкой'])*z,307,70,'R3')
  }else{
   call(gl-5,t+5,139,82,'R10')
   call(gl+2,t+16,288,105,'1:6')
   call(gl+(gh-3)*z,t+16,313,94,'1:6')
   call(gl+(gh+5)*z,t+4,303,67,c==='РТ60Е'?'R3':'R4')
  }

  h(l,m,b+14,ref(B/2),b)
  if(shift)h(m,ax,b+14,shift,b,28)
  text(214,305,'От оси до желоба   '+fmt(lip)+'   ·   До уровня замера   '+(normal?'9,5':c==='РТ60Е'?'9,19':'9,17')+'   ·   Под губой   1:5',8.5)
 }else if(ser==='A'||ser==='QU'||ser==='CR'){
  if(ser==='A'){
   const y=get('Ось X–X от низа подошвы')
   level(y,20,'X–X',y,114)
   v(20,t,bot(y),ref(H-y),left(K/2))
   h(left(K/2),left(W/2),t-10,ref((K-W)/2),t,-15)
   h(right(W/2),right(K/2),t-10,ref((K-W)/2),t,(K-W)*z/2+15)
   h(l,m,b+(c==='A150'?15:32),ref(B/2),b)
   h(m,e,b+(c==='A150'?15:32),ref(B/2),b)
  }else{
   if(ser==='QU'){
    const dep=get('Глубина головки'),f=get('Высота по оси')
    const width=get('Ширина головки b₁ по схеме')
    chord(width,top(dep)+10,m,width)
    v(384,t,top(dep),dep,right(K/2))
    v(21,top(dep),bot(f),ref(H-dep-f),m)
   }else{
    level(drilling[c][1],21,'Ось отверстий',drilling[c][1],128)
    v(21,t,bot(drilling[c][1]),ref(H-drilling[c][1]),left(K/2))
   }
   projection()
  }
 }else if(ser==='S'||ser==='UIC'){
  const axis=get('Ось X–X от низа подошвы'),ch=get('Хорда центральной дуги')
  const second=get('Между точками перехода к R13')
  if(axis)level(axis,19,'X–X',axis,134)
  if(ch)chord(ch,67)
  if(second)chord(second,43)
  edge(get('Высота у края до скругления'),361)
  const depth=get('Глубина у края до скругления')||get('Уровень замера ширины от верха')||get('До начала боковой грани от верха')
  if(depth)v(362,t,top(depth),depth,right(K/2))
  const rad=get('Боковая дуга поверхности катания'),bend=get('Радиус между уклонами')
  if(rad)call(right(K*.34),t+1,310,78,'R'+fmt(rad))
  if(bend)call(right(B*.30),bot(num(rows[5][1])*.62),319,238,'R'+fmt(bend))
  const toe=get('Нижнее скругление пера')
  if(toe)call(l+1,b-1,89,274,'R'+fmt(toe))
  const center=get('Центр нижней дуги от низа')||get('Уровень центра дуги от низа')
  if(center){
   v(425,bot(center),b,center,m+14)
   text(310,bot(center)-3,'Центр дуги',7.8)
  }
  if(c==='S31'){
   v(425,bot(52.5),b,'52,5*',m+10)
   v(425,top(39.7),bot(52.5),32.8,m+10)
   text(297,bot(52.5)-3,'Ось отверстия',7.9)
  }
  if(c==='UIC54'){
   v(74,bot(76.2),bot(30.2),46,m-15)
   v(74,bot(101.6),bot(76.2),25.4,m-15)
  }
  if(c==='S30')v(335,t,top(8.83),8.83,right(K/2),-12)
  if(c==='UIC54'||c==='S49'){
   const n=get('Линия 1 от низа подошвы')
   v(43,bot(n),b,n,m-9)
   text(117,bot(n)+10,'Линия 1',7.8)
  }
  if(c==='S24'){
   v(425,bot(8.5),b,8.5,e-13*z)
   h(l,l+13*z,274,13,b)
  }else projection()
 }else if(ser==='Special'||ser==='ASCE'){
  const a=num(rows[4][1]),f=num(rows[5][1]),y=get('Ось X–X от основания')
  if(y)level(y,21,'X–X',y,97)
  if(drilling[c]){
   const off=drilling[c][1]
   v(425,bot(off),b,off,m+9)
   text(284,bot(off)-3,'Ось отверстий',7.8)
  }
  v(340,top(a),bot(f),ref(H-a-f),m+10)
  const depth=get('Глубина головки у края')
  if(depth)v(319,t,top(depth),depth,right(K/2))
  if(y)v(21,t,bot(y),fmt(H-y),left(K/2))
  const slope=c==='CR100'?'1:4':c==='MRS125'?'12°':'13°'
  call(right(K*.34),top(a-K*.08),300,top(a)-16,slope)
  call(right(B*.32),bot(f-B*.07),292,bot(f)+25,slope)
  if(c==='CR100'){
   v(388,top(53),top(80.5),27.5,m+15)
   v(388,top(80.5),top(85.5),5,m+15,13)
   v(388,top(85.5),bot(31.5),33,m+15)
   edge(17,320)
   call(left(22),top(58),115,149,'R100')
   call(right(22),bot(37),278,205,'R70')
  }
  projection()
 }else throw Error('Нет группы размеров для '+c)
 return '<g class="supplement" transform="translate(30 126) scale(2.388392857)">'+result()+'</g>'
}

export function industrial(template,code){
 const [H,head,foot,web,A,B]={
  РП50:[152,42,27,83,20.0541,45.6848],РП65:[180,45,30,105,20.0328,49.0859],
  РП75:[192,55.3,32.3,104.4,20.1023,47.7924],
 }[code]
 const {v,result}=tools()
 const z=625/H
 v(295,(275+head*z)/2,(900-foot*z)/2,web,205,46)
 return template.replace('>A</text>','>'+fmt(A)+'</text>').replace('>B</text>','>'+fmt(B)+'</text>')
  .replace('</svg>','<g transform="scale(2)" class="supplement">'+result()+'</g></svg>')
}

export function variant33(){
 const {h,result}=tools()
 h(185,257,280,'24*',227);h(293,365,280,'24*',227)
 h(110,257,454,'49*',509);h(293,440,454,'49*',509)
 h(275,293,380,'6*',undefined,32)
 return fs.readFileSync('scripts/atlas/r33-tm0018.svg','utf8')
  .replace('Половины ширины головки и подошвы рассчитаны','Размеры со звёздочкой рассчитаны')
  .replace('</svg>','<g transform="scale(2)" class="supplement">'+result()+'</g></svg>')
}
