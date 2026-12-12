import { Group, Shape } from 'three'
import { sincholdAxes, sincholdMount } from './sinchold.ts'
import { presses, stops } from '../../entities/drawings/crane-mounts.ts'
import type { BeamConnection } from './crane-options.ts'
import {
  block, bolt, bright, dark, hole, mountingPlane, piece, planar, polygon, rect, ring, rubber, section, steel,
} from './beam-geometry.ts'

type Pair = Extract<BeamConnection, { kind: 'plates' }>
type Elastic = Extract<BeamConnection, { kind: 'clip' }>
type Surface = ReturnType<typeof mountingPlane>
const sides = [-1, 1]
const flange = 20 // Условный фрагмент балки, не параметр для заказа.

function support(root: Group, c: BeamConnection, edge: number) {
  const part = piece(root, 'beam', [0,0,0])
  const reach = edge + (c.kind === 'plates' ? 119 : 102)
  const shape = rect(-reach, reach, 278)
  for (const sign of sides) {
    if (c.kind === 'plates') {
      for (const z of [-40, 40]) hole(shape, sign * c.pair.axis, z, 14)
    } else if (c.clip.mount === 'bolted') {
      if (c.clip.brand === 'Sinchold') {
        const { axis, zs } = sincholdAxes(c, edge)
        for (const z of zs) hole(shape, sign * axis, z, 13.5)
      } else hole(shape, sign * (edge + 37), 0, 11)
    }
  }
  planar(part, dark, shape, -flange, flange)
  block(part, dark, 0, -flange-34, 0, 14, 68, 278)
  for (const s of sides) section(part, steel, [[7*s,-flange],[14*s,-flange],[7*s,-flange-7]], 277)
}

function stopPlate(parent: Group, edge: number, height: number) {
  const stop = piece(parent, 'stop', [0,0,0])
  const p = new Shape()
  p.moveTo(0, -85)
  p.lineTo(85, -85)
  for (const z of [-40,40]) {
    p.lineTo(85, z-15)
    p.lineTo(35, z-15)
    p.absarc(35, z, 15, -Math.PI/2, -3*Math.PI/2, true)
    p.lineTo(85, z+15)
  }
  p.lineTo(85, 85)
  p.lineTo(0, 85)
  p.closePath()
  planar(stop, steel, p, 0, height, edge)
  // Видимые участки сварного шва остаются на балке вместе с упором.
  for (const s of sides) block(stop, bright, edge+43, 1.6, s*86.5, 80, 3.8, 4, 1.8)
}

function plateMount(parent: Group, c: Pair, { edge, heightAt }: Surface) {
  const { axis, press, stop } = c.pair
  const { short, long } = presses[press]
  const height = stops[stop]
  stopPlate(parent, edge, height)
  const bar = piece(parent, 'press', [52, 76, 0], [.49, .81])
  bar.userData.liftFirst = .34
  const flat = rect(-long+20, short-20, 150, 0)
  for (const z of [-40,40]) hole(flat, 0, z, 14)
  planar(bar, bright, flat, 0, 16)
  const rise = c.version === 1 ? 4 : 0
  for (const end of [-long, short]) {
    const bend = end - Math.sign(end)*20
    section(bar, bright, [[bend,0], [end,4], [end,16+rise], [bend,16]], 150)
  }
  // Опора на дальнюю кромку плоской части и на наклонную грань подошвы.
  const pivot = short - 20
  const slope = Math.max(...Array.from({ length: 21 }, (_, i) =>
    (heightAt(axis - long + i) - (20-i)/5 - height) / (pivot + long - i)))
  const level = height + slope*pivot
  bar.rotation.z = -Math.atan(slope)
  bar.position.set(axis, level, 0)
  const washer = piece(parent, 'washer', [52,108,0], [.14,.58])
  washer.userData.liftFirst = .6
  const washerY = level + 16 + 21*slope
  for (const z of [-40,40]) {
    bolt(parent, axis, z, 24, -flange, c.rail === 'КР120' ? 85 : 80, false)
    ring(washer, steel, axis, washerY, z, 22, 13, 4)
    for (const i of [0,1]) {
      const nut = piece(parent, 'nut', [52, 142 + i*16, 0], i ? [0,.39] : [.06,.47])
      nut.userData.liftFirst = .46
      nut.userData.single = true
      ring(nut, i ? steel : bright, axis, washerY+4+i*19, z, 20.78, 12.1, 19, true, i * .38)
    }
  }
}

function weldedBase(parent: Group, first: number, length: number, zs: number[]) {
  const base = piece(parent, 'base', [0,0,0])
  // Нижняя полость принимает головку. Кромки верхней части удерживают её.
  for (const [bottom, w] of [[0, 14], [9, 11]]) {
    const p = new Shape()
    p.moveTo(first, -length/2)
    p.lineTo(first+45, -length/2)
    for (const z of zs) {
      p.lineTo(first+45, z-w)
      p.lineTo(first+7, z-w)
      p.lineTo(first+7, z+w)
      p.lineTo(first+45, z+w)
    }
    p.lineTo(first+45, length/2)
    p.lineTo(first, length/2)
    p.closePath()
    planar(base, dark, p, bottom, 9)
  }
  for (const s of sides) block(base, steel, first+22.5, 1.5, s*(length/2+1), 44, 4, 4, 2)
}

function shoe(parent: Group, surface: Surface, c: Elastic) {
  const { edge, heightAt } = surface
  const { clip, withPad } = c
  const through = clip.mount === 'bolted', twin = clip.bolts === 2
  const first = edge + (through ? 0 : 11)
  const axis = through ? edge + 37 : first + 22.5
  const xs = edge + (through ? 66 : twin ? 77.5 : 81)
  const tip = xs - clip.width
  const zs = twin ? [-40,40] : [0]
  if (!through) weldedBase(parent, first, twin ? 160 : 110, zs)
  const cap = piece(parent, 'cap', [72,101,0], [.34,.78])
  const insert = piece(parent, 'rubber', [72,101,0], [.34,.78])
  cap.userData.liftFirst = insert.userData.liftFirst = .45
  const length = clip.length, noseLength = twin ? 146 : through ? 67 : 60
  const top = clip.height, bottom = through ? 0 : 18
  const face = through ? 18 : twin ? 28 : 27
  const bridge = first + (through ? 8 : 3)
  const wing = through ? rect(first, xs, length, 3) : twin ? rect(first, xs, length, 6) :
    polygon([[first,-46],[xs-36,-46],[xs-4,9],[xs,22],[xs-3,36],[xs-15,46],[first,46]])
  for (const z of zs) hole(wing, axis, z, 11, through ? 15 : twin ? 20 : 21)
  planar(cap, steel, wing, bottom, face-bottom)
  // Выступ и эластомер следуют профилю подошвы. Вставка не отделяется при разборке.
  const gap = withPad ? 6 : 0
  const lip = Math.max(top - 10, heightAt(tip+1)+gap+3)
  const foot: [number, number][] = through ? [[edge+.2,lip],[edge+.2,face]] :
    [[edge+.4,lip],[edge+.4,gap+.5],[first,gap+.5],[first,face]]
  section(cap, bright, [[tip,lip], ...foot, [bridge,face],[bridge,top-2],[tip+2,top],[tip,top-1.6]], noseLength)
  const padShape: [number,number][] = []
  for (let x=tip+1; x<edge-1; x+=1) padShape.push([x, heightAt(x)+gap])
  section(insert, rubber, [...padShape, [edge-1,lip], [tip+1,lip]], noseLength-3)
  if (through) {
    const cam = piece(parent, 'washer', [72,137,0], [.18,.52])
    cam.userData.liftFirst = .36
    const shape = polygon([[-22,-16],[-13,-23],[15,-21],[23,-7],[23,11],[10,22],[-13,22],[-22,15]])
    hole(shape, 0, 0, 11)
    planar(cam, bright, shape, face, 5, axis)
    for (const s of sides) block(cap, steel, axis, face+2.3, s*27, 46, 5, 7, 2)
  }
  for (const z of zs) {
    bolt(parent, axis, z, 20, through ? -flange : 9, through ? 45 : twin ? 49 : 47, !through)
    const nut = piece(parent, 'nut', [72,176,0], [0,.38])
    nut.userData.liftFirst = .33
    nut.userData.single = true
    if (!through) {
      ring(nut, bright, axis, face+2, z, 21, 10.1, 3.5)
      const crown = rect(axis-25, axis+25, 49, 23)
      hole(crown, axis, 0, 11, twin ? 20 : 21)
      planar(cap, steel, crown, face, 2, 0, z)
    }
    ring(nut, bright, axis, face+(through ? 5 : 5.5), z, 17.32, 10.1, through ? 16 : 12, true)
  }
}

export function buildBeam(c: BeamConnection, rail: Group) {
  const surface = mountingPlane(rail)
  const root = new Group()
  const pad = c.kind === 'clip' && c.withPad
  const railGroup = piece(root, 'rail', [0,145,0], [.71,1])
  railGroup.add(rail)
  if (pad) {
    const thickness = c.clip.brand === 'Sinchold' ? 7 : 6
    railGroup.position.y = thickness
    const mat = piece(root, 'pad', [0,47,0], [.8,1])
    block(mat, rubber, 0, thickness/2, 0, surface.edge * 2, thickness, 278)
  }
  support(root, c, surface.edge)
  for (const s of sides) {
    const side = new Group()
    side.rotation.y = s === 1 ? 0 : Math.PI
    root.add(side)
    if (c.kind === 'plates') plateMount(side, c, surface)
    else if (c.clip.brand === 'Sinchold') sincholdMount(side, c, surface, flange)
    else shoe(side, surface, c)
  }
  root.scale.setScalar(.001)
  return root
}
