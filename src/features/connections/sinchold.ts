import { Group, Shape } from 'three'
import type { BeamConnection } from './crane-options.ts'
import {
  block, bolt, bright, dark, hole, type mountingPlane, piece, planar, rect, ring, rubber, section, steel,
} from './beam-geometry.ts'

type ClipScene = Extract<BeamConnection, { kind: 'clip' }>
type Surface = ReturnType<typeof mountingPlane>

// Геометрия эскиза в мм. План и разрезы по техлистам Sinchold, стр. 1–2.
// Фаски, сварные швы и деформация эластомера условные.
export function sincholdAxes(c: ClipScene, edge: number) {
  const two = c.clip.bolts === 2
  const through = c.clip.mount === 'bolted'
  const first = edge + (through ? 0 : two ? 12 : 10)
  const width = two ? 60 : 63
  const axis = through ? edge + 33 : first + width / 2
  const zs = two ? [-40, 40] : [0]
  return { two, through, first, width, axis, zs }
}

function anchor(parent: Group, c: ClipScene, edge: number) {
  const { first, width, two, axis, zs } = sincholdAxes(c, edge)
  const length = two ? 160 : 97
  const base = piece(parent, 'base', [0,0,0])
  // Головки остаются в карманах основания при снятии крышки.
  const pockets = rect(first, first+width, length, 3)
  const roof = rect(first+.6, first+width-.6, length-1, 3)
  for (const z of zs) {
    hole(pockets, axis, z, 18, 3)
    hole(roof, axis, z, 11, 6)
  }
  planar(base, dark, pockets, 0, 9)
  planar(base, steel, roof, 9, 10)
  for (const sign of [-1,1]) {
    block(base, steel, axis, 1.8, sign*(length/2+1), width-2, 4, 4, 1.8)
  }
  block(base, steel, first+width+1, 1.8, 0, 4, 4, length, 1.8)
}

// У профильной шайбы одно закруглённое плечо и выносной упор.
function cam(parent: Group, x: number, z: number) {
  const washer = piece(parent, 'washer', [75,136,0], [.17,.56])
  washer.userData.liftFirst = .36
  const shoe = new Group()
  shoe.position.set(x,0,z)
  shoe.rotation.y = Math.PI/6
  washer.add(shoe)
  const face = new Shape()
  face.moveTo(32,-19)
  face.lineTo(32,19)
  face.lineTo(8,21)
  face.quadraticCurveTo(-22,25,-22,0)
  face.quadraticCurveTo(-22,-25,8,-21)
  face.closePath()
  hole(face, 0, 0, 13)
  planar(shoe, bright, face, 19, 9)
  block(shoe, steel, 29, 21, 0, 5, 5, 36, 1)
}

export function sincholdMount(parent: Group, c: ClipScene, surface: Surface, flange: number) {
  const { clip, withPad } = c
  const { edge, heightAt } = surface
  const { through, first, axis, zs, two } = sincholdAxes(c, edge)
  if (!through) anchor(parent, c, edge)
  const cap = piece(parent, 'cap', [75,99,0], [.36,.78])
  const pad = piece(parent, 'rubber', [75,99,0], [.36,.78])
  cap.userData.liftFirst = pad.userData.liftFirst = .47
  const outer = edge + (through ? (two ? 72.5 : 72) : (two ? 69 : 64))
  const tip = outer - clip.width
  const seat = through ? 19 : two ? 34 : 32.5
  const bottom = through ? 0 : 19
  const travel = !through && two ? 20 : 15
  const radius = through ? 13 : 11
  const wing = rect(first, outer, clip.length, through ? 21 : 3)
  for (const z of zs) hole(wing, axis, z, radius, travel)
  planar(cap, steel, wing, bottom, seat-bottom-(through ? 0 : 2))
  const gap = withPad ? 7 : 0
  const top = clip.height
  const span = clip.length - (through ? 20 : 3)
  const lip = Math.max(top-10, heightAt(tip+3)+gap+2.5)
  // Опорный выступ сопрягаем с реальным профилем, включая уклон подошвы.
  const side: [number, number][] = through ? [[edge+.3,lip],[edge+.3,seat]] :
    [[edge+.3,lip],[edge+.3,gap+2],[first-1,gap+2],[first,seat-2]]
  section(cap, bright, [[tip,top-1.6],[tip,lip],[edge-6,lip], ...side,
    [first+8,through ? seat : seat-2], [first+7,top-10],[first+3,top-5],
    [first-4,top-1],[tip+2,top]], span)
  const insert: [number,number][] = []
  for (let x=tip+4; x<=edge-5; x+=.5) insert.push([x, heightAt(x)+gap])
  section(pad, rubber, [...insert,[edge-4,lip],[tip+3,lip]], span-5)
  // Два продольных рельефных участка носика, без копирования литой маркировки.
  for (const s of [-1,1]) block(cap, steel, tip+9, top-.2, s*(span/2-9), 13, 1.2, 12, .5)
  for (const z of zs) {
    if (through) {
      cam(parent, axis, z)
      for (const s of [-1,1]) {
        const ridge = block(cap, steel, axis+1, 22.5, z+s*33, 54, 7, 5, 2)
        ridge.rotation.y = .17
      }
    } else {
      const boss = rect(axis-25, axis+23, 54, 22)
      hole(boss, axis, 0, radius, travel)
      planar(cap, bright, boss, seat-2, 2, 0, z)
    }
    const head = through ? -flange : 9
    const end = through ? (two ? 56 : 52) : (two ? 54 : 52.5)
    const shank = bolt(parent, axis, z, through ? 24 : 20, head, end, !through)
    if (!through) shank.userData.explode = [0,0,0]
    const nut = piece(parent, 'nut', [75,175,0], [0,.38])
    nut.userData.liftFirst = .32
    nut.userData.single = true
    if (!through) ring(nut, bright, axis, seat, z, 21, 10.4, 3)
    ring(nut, bright, axis, through ? 28 : seat+3, z, through ? 20.78 : 17.32,
      through ? 12.5 : 10.4, through ? 19 : 14, true, .18)
  }
}
