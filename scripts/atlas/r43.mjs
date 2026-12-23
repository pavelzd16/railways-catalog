// Р43. Координаты заданы в единицах viewBox, размерные числа — в миллиметрах.
const navy='#14364e', blue='#215979', orange='#a04311', grey='#7690a1'
const path=(d,stroke=grey,width=1.5,attrs='')=>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none"${attrs?' '+attrs:''}/>`
const text=(x,y,label,size=23,anchor='middle',fill=navy,attrs='')=>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="600" fill="${fill}"${attrs?' '+attrs:''}>${label}</text>`
const axis=d=>path(d,blue,1.5,'stroke-dasharray="17 5 3 5"')
const halo='paint-order="stroke" stroke="white" stroke-width="4"'
function dim(x,y,length,label,angle=0,at=length/2,size=23){
  const n=length<36?-8:Math.min(11,length/4)
  const extra=n<0?14:0
  return `<g transform="translate(${x} ${y}) rotate(${angle})">`+
    path(`M${-extra} 0H${length+extra}`,blue,1.7)+
    `<path fill="${blue}" d="M0 0l${n} -3v6ZM${length} 0l${-n} -3v6Z"/>`+
    text(at,-6,label,size,'middle',navy,halo)+'</g>'
}
const vertical=(x,top,bottom,label,at,size)=>dim(x,bottom,bottom-top,label,-90,at,size)
function leader(x,y,end,level,label){
  const side=end>x?1:-1
  return path(`M${x} ${y}L${end-side*53} ${level}H${end}`,orange,1.7)+
    `<circle cx="${x}" cy="${y}" r="3" fill="${orange}"/>`+
    text(end,level-6,label,22,side>0?'end':'start',orange,halo)
}

// ГОСТ 30165-94, рис. 4. Все три размера откладываются от торца.
export function r43Drilling(){
  let s=text(66,994,'Болтовой стык',26,'start')+
    text(66,1037,'Круглые отверстия Ø29',22,'start')+
    text(66,1075,'Ось от подошвы — 62,5 мм',21,'start')+
    text(66,1122,'Размеры от торца до осей',20,'start',blue)+
    text(66,1160,'Шаги между осями  110* и 160*',20,'start',blue)
  const start=436, bottom=1105, y=bottom-62.5
  s+=path('M821 965H436V1105H821M436 1007H821M436 1091H821',navy,2.4)
  s+=axis('M420 1042.5H910')
  for(const [i,dist] of [56,166,326].entries()){
    const x=start+dist, row=1126+23*i
    s+=`<circle cx="${x}" cy="${y}" r="14.5" stroke="${navy}" stroke-width="2.3" fill="none"/>`
    s+=axis(`M${x} 1018V1070`)+path(`M${x} 1070V${row+5}`)
    s+=dim(start,row,dist,dist,0,dist-28,18)
  }
  s+=path('M436 1105V1179M821 965H1020M821 1105H1020M894 1042.5H926')
  return s+leader(start+66,y-10,591,997,'Ø29')+
    vertical(917,y,bottom,'62,5',31,19)+vertical(1009,965,bottom,140,70,20)
}
