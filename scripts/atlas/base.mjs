// Проекция прямых граней на подошву без скруглений. Размеры от кромок до шейки.
import {specialSpecs} from '../../src/entities/drawings/special.ts'
export function baseDiagram({code,B,web,rect,text,line,blue,orange,navy,fmt}){
 const spec=specialSpecs.find(p=>p.code===code)
 const left=spec?.type==='switch'?spec.short:spec?.type==='guard'?20:(B-web)/2
 const right=B-web-left
 const k=676/B, x=354, a=x+left*k, b=a+web*k, end=1030
 text(66,995,'Проекция шейки',26,navy,'start',700)
 text(66,1030,'на подошву',26,navy,'start',700)
 text(66,1081,'По номиналам, мм',20,blue)
 text(66,1121,'Без скруглений',20,blue)
 if(code==='КР70')text(66,1156,'Сечение по S₁',20,blue)
 rect(x,1033,676,58,'#d7e5ef')
 rect(a,1033,b-a,58,blue)
 for(const i of [x,a,b,end])line(i,991,i,i===x||i===end?1148:1098,blue)
 line(x,1011,end,1011,blue)
 for(const [u,v,z] of [[x,a,left],[a,b,web],[b,end,right]]){
  line(u,1011,u+9,1006);line(u,1011,u+9,1016)
  line(v,1011,v-9,1006);line(v,1011,v-9,1016)
  text((u+v)/2,995,fmt(z),21,navy,'middle',700)
 }
 line(x,1133,end,1133,blue)
 for(const i of [x,end])line(i-6,1139,i+6,1127)
 text((x+end)/2,1126,B,23,orange,'middle',700)
 text((x+end)/2,1167,'Ширина подошвы',19,blue,'middle')
}