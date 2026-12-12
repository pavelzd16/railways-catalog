import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drawings } from '../src/entities/drawings/data.ts'
import { modelSizes } from '../src/entities/drawings/explore.ts'
import { rulerLayout } from '../src/entities/drawings/ruler-layout.ts'

// Ортографическая камера с постоянным масштабом, включая ракурсы вдоль осей.
function view(yaw, pitch, scale, depth, midY) {
  const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180
  return {
    width: 288, height: 336, minZ: -depth/2, maxZ: depth/2, zoomY: 108,
    point(x, y, z) {
      return {
        x: 144 + scale * (x*Math.cos(a) - z*Math.sin(a)),
        y: 148 + scale * ((x*Math.sin(a) + z*Math.cos(a))*Math.sin(b) - (y-midY)*Math.cos(b)),
      }
    },
  }
}

test('обе подписи остаются в окне при полном обороте, наклоне и увеличении', () => {
  for (const [id, depth, midY] of [['rels-r65',351,90], ['rels-rt62',353,92.5], ['podkladka-kb65',140,24], ['nakladka-1r65',91,65]]) {
    const d = drawings.find(d => d.slug === id)
    const ruler = modelSizes(d, d.sheets[0])
    for (const pitch of [-90,-45,0,20,90]) {
      for (const scale of [.45, 1, 4]) {
        for (let yaw = 0; yaw < 360; yaw += 5) {
          const marks = rulerLayout(ruler, view(yaw,pitch,scale,depth,midY))
          const info = [id,yaw,pitch,scale].join(' ')
          assert.deepEqual(marks.map(m => m.value), [ruler.horizontal, ruler.vertical], info)
          for (const m of marks) {
            assert.ok(m.label.endsWith(m.value), info)
            assert.ok(m.center.x > 0 && m.center.x < 288 && m.center.y > 53 && m.center.y < 274, info)
            if (m.kind === 'line') assert.ok(Math.abs(m.angle) <= 90.01, info)
          }
          const [a,b] = marks.map(m => m.center)
          assert.ok(Math.hypot(a.x-b.x,a.y-b.y) >= 24, info)
        }
      }
    }
  }
})
