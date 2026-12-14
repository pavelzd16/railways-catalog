import { mm } from '../src/entities/drawings/international.ts'
import { axialGap, ratio } from '../src/entities/drawings/series-s.ts'
import { sSection } from './rail-section.mjs'

const n = v => +v.toFixed(3)
const radius = r => 'R' + mm(r)
const mirror = ([x,y]) => [-x,y]
const full = half => [...half, ...half.slice(1,half.at(-1)[0] === 0 ? -1 : undefined).reverse().map(mirror)]

// Срез при увеличении. Точка разрыва остаётся на исходном контуре шейки.
function clip(points, level, top) {
  const i = points.findIndex(([,y]) => y <= level)
  const [x,y] = points[i-1], [u,v] = points[i]
  const end = [x + (u-x)*(level-y)/(v-y), level]
  return top ? [...points.slice(0,i), end] : [[0,level], end, ...points.slice(i)]
}

export async function drawSeriesS(p, page) {
  const { h, b, k, s, code, depth, foot } = p
  const slug = 'rels-' + p.id
  const marks = {}
  const points = sSection(p, marks)
  const name = p.alias ? code + ' · ' + p.alias : code
  function sheet(title, scale, origin, base, shape) {
    const tools = page(code + ' · ' + title, p.standard)
    const { elements, line, text } = tools
    const X = x => n(origin + x*scale)
    const Y = y => n(base - y*scale)
    const pos = ([x,y]) => X(x) + ',' + Y(y)
    elements.push('<path d="M' + shape.map(pos).join('L') + 'Z" fill="url(#sectionFill)" stroke="#12374d" stroke-width="3.8" stroke-linejoin="round"/>')
    function leader(point, x, y, value, right = false) {
      const length = Math.max(50, value.length*14 + 5)
      const elbow = x + (right ? -length : length)
      text(x,y-8,value,'',right ? 'end' : 'start')
      line(x,y,elbow,y)
      elements.push('<path d="M' + elbow + ',' + y + 'L' + pos(point) + '" stroke="#345369" stroke-width="1.45" marker-end="url(#tip)"/>')
    }
    function extension(a,b) { line(X(a[0]),Y(a[1]),X(b[0]),Y(b[1])) }
    return { ...tools, X, Y, leader, extension }
  }

  // Главный вид. Слева — наружные скругления, справа — размерная цепь по оси.
  {
    const view = sheet('Поперечное сечение', 461/h, 496, 653, full(points))
    const { X,Y,line,text,horizontal,vertical,leader,extension } = view
    line(X(0),Y(h)-30,X(0),Y(0)+22,'axis')
    vertical(92,Y(h),Y(0),X(0),X(-b/2),h)
    horizontal(X(-b/2),X(b/2),739,Y(0),Y(0),b)
    const level = Y(h - (code === 'S49' ? 14 : 18))
    horizontal(X(-k/2),X(k/2),146,level,level,k)
    const web = p.lower ? (p.lower[1]+p.upper[1])/2 : (h-depth+foot)/2
    line(X(-s/2),Y(web),X(s/2),Y(web),'dim')
    text(X(0),Y(web)-9,mm(s))
    extension([0,h-depth],marks.under)
    extension([0,foot],marks.slope)
    vertical(1008,Y(h),Y(h-depth),X(0),X(0),depth)
    vertical(1008,Y(foot),Y(0),X(0),X(b/2),foot)
    line(1008,Y(h-depth),1008,Y(foot),'dim')
    text(999,(Y(h-depth)+Y(foot))/2,axialGap(p)+'*','','middle',-90)
    leader(mirror(marks.rim),180,142,radius(p.top))
    leader(mirror(marks.lip),168,293,radius(p.lip))
    leader(mirror(marks.neck),184,377,radius(p.fillet))
    leader(mirror(marks.base),190,495,radius(p.fillet))
    leader(mirror(marks.toe),132,556,radius(p.toe))
    if (p.upper && code !== 'S24') {
      leader(marks.upper,911,Y(marks.upper[1])+21,radius(p.upper[0]),true)
      leader(marks.lower,911,Y(marks.lower[1])-20,radius(p.lower[0]),true)
      if (p.outer) vertical(710,Y(p.upper[1]),Y(p.lower[1]),X(s/2),X(s/2),p.upper[1]-p.lower[1])
    }
    await view.finish(slug,name + ' · ' + mm(p.mass) + ' кг/м','* Расчёт по высоте рельса и размерам по оси')
  }

  // Головка. Размер по хорде относится к центральной дуге поверхности катания.
  {
    const scale = Math.min(544/k,346/depth)
    const top = 236
    const cut = h - (706-top)/scale
    const view = sheet('Головка', scale, 516, top + h*scale, full(clip(points,cut,true)))
    const { X,Y,line,horizontal,vertical,leader,extension } = view
    const level = h - (p.topDepth ?? 15)
    line(X(0),top-24,X(0),Y(cut)+23,'axis')
    horizontal(X(-k/2),X(k/2),138,Y(level),Y(level),k)
    if (p.chord) {
      const x = p.chord/2
      const y = top + scale*(p.crown-Math.sqrt(p.crown**2-x**2))
      horizontal(X(-x),X(x),193,y,y,p.chord)
    }
    if (p.topDepth) vertical(870,top,Y(level),X(0),X(k/2),p.topDepth)
    if (p.sideDepth) {
      const edge = [k/2,h-p.sideDepth]
      extension(marks.under,edge)
      vertical(p.topDepth ? 942 : 870,top,Y(edge[1]),X(0),X(k/2),p.sideDepth)
    }
    vertical(1015,top,Y(h-depth),X(0),X(0),depth)
    extension([0,h-depth],marks.under)
    leader(mirror(marks.rim),66,181,radius(p.top))
    leader(mirror(marks.lip),64,Y(marks.lip[1])+63,radius(p.lip))
    leader(mirror(marks.neck),152,688,radius(p.fillet))
    if (code !== 'S24') {
      leader(mirror(marks.crown),342,352,radius(p.crown))
      leader(marks.under,885,681,ratio(p.slope),true)
    }
    if (code === 'S49') {
      leader(marks.shoulder,684,342,'R80',true)
      leader([k/2+12/17.2,h-26],558,461,'1:17,2')
    }
    await view.finish(slug+'-golovka',name + ' · Переход к шейке',
      code === 'S49' ? 'Ширина 67 мм на глубине 14 мм' : 'Глубина по оси дана до пересечения граней')
  }

  // Половина подошвы. Выносы отсчитываем от оси и от грани шейки.
  {
    const scale = 768/(b/2)
    const cut = 420/scale
    const view = sheet('Подошва',scale,174,594,clip(points,cut,false))
    const { X,Y,line,text,horizontal,vertical,leader,extension } = view
    line(X(0),Y(cut)-38,X(0),Y(0)+20,'axis')
    line(X(s/2),Y(cut),X(s/2),Y(0))
    extension([0,foot],marks.slope)
    vertical(77,Y(foot),Y(0),X(0),X(0),foot)
    if (p.edge) {
      extension(marks.outer,[b/2,p.edge])
      vertical(1054,Y(p.edge),Y(0),X(b/2),X(b/2),p.edge)
    }
    horizontal(X(0),X(s/2),660,Y(0),Y(0),s/2)
    horizontal(X(s/2),X(b/2),660,Y(0),Y(0),(b-s)/2)
    horizontal(X(0),X(b/2),727,Y(0),Y(0),b/2)
    text(1062,726,'B = '+mm(b),'sub','end')
    leader(marks.base,452,158,radius(p.fillet),true)
    leader(marks.slope,621,234,ratio(p.slope),true)
    leader(marks.toe,1007,Y(marks.toe[1])-84,radius(p.toe),true)
    if (p.bottom) leader(marks.bottom,796,558,radius(p.bottom))
    if (p.outer) {
      leader(marks.blend,773,179,'R40',true)
      leader(marks.outer,924,278,ratio(p.outer),true)
    }
    if (code === 'S24') {
      horizontal(X(32),X(b/2),322,Y(8.5),Y(7),13)
      vertical(X(32),Y(8.5),Y(0),X(32),X(32),8.5)
    }
    await view.finish(slug+'-podoshva',name+' · Правая половина подошвы','B — полная ширина подошвы')
  }
}
