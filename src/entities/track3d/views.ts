import type { Layout } from './layout.ts'

export function viewpoints(data:Layout) {
  const {p,concrete,solo,isKit}=data
  const views:{id:string;title:string;caption:string}[]=[]
  const add=(id:string,title:string,caption:string)=>views.push({id,title,caption})
  if(isKit){
    add('wood',solo?'На пути':'Раскладка',solo?'Удлинённый конец под переводной механизм':
      concrete?'Пример раскладки · железобетон':
      data.rows[0].length+'–'+data.rows.at(-1)!.length.toLocaleString('ru-RU')+' м · '+data.rows.length+' шт.')
    if(!solo)add('beam','Один брус',concrete?'Подрельсовые площадки с отверстиями':'Пропитанная древесина · 3 м')
    add('end',concrete?'Площадка':'Торец',concrete?'Отверстия под закладные болты':'Сечение бруса у торца')
  }else{
    if(p.layout!=='diamond'){
      if(p.layout==='stub')add('blade','Рельсы','Двойные передвижные рельсы')
      else if(p.layout==='trap')add('blade','Остряк','Остряк сбрасывающей стрелки')
      else add('blade','Остряки','Оранжевым выделены остряки')
    }
    if(p.layout!=='trap'){
      if(p.layout==='scissors')add('frog','Пересечение','Пересечение диагональных путей')
      else add('frog','Крестовина',p.layout==='crossover'||p.code==='2726.00.000'?'Подвижный сердечник':'Сердечник и усовики')
    }
    if(['diamond','slip'].includes(p.layout))add('center','Середина','Тупые крестовины в центре пересечения')
    add('fastener','Крепление','Рельс Р'+p.profile+' на подкладке')
  }
  add('all',solo?'Сверху':'Весь путь',isKit||p.layout==='diamond'?'Вид сверху':'Оранжевая линия показывает маршрут')
  return views
}
