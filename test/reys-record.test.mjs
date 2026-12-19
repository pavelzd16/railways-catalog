import test from 'node:test'
import assert from 'node:assert/strict'
import { nachat, sessiya, zapisat, podpisat } from '../src/widgets/shipment-map/rekordy.ts'
import { VERSIYA } from '../src/widgets/shipment-map/model/igra.ts'

test('start and finish anonymously, send only the name and session ID to save', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, JSON.parse(options.body)])
    return Response.json({ id: 'run', seed: 42, improved: true })
  })
  const { id } = await nachat()
  const result = await zapisat(sessiya(id))
  assert.equal(result.improved, true)
  await podpisat(id, 'Анна')
  assert.deepEqual(calls, [
    ['/api/delivery-game/start', { version: VERSIYA }],
    ['/api/delivery-game/finish', { id, inputs: [] }],
    ['/api/delivery-game/save', { id, name: 'Анна' }],
  ])
})
