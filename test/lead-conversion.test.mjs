import test from 'node:test'
import assert from 'node:assert/strict'
import { submitOnce } from '../src/shared/api/submission.ts'
import { validateRequestContact } from '../src/shared/lib/request-validation.ts'
import { calculateOrder, orderOptions } from '../src/pages/catalog/model/product-order.ts'
import { relatedSupplies } from '../src/pages/catalog/model/kr70.ts'

test('email alone is sufficient only in email mode and still requires consent', () => {
  const options = { nameRequired: false, byEmail: true }
  const input = { name: '', phone: '', email: 'buyer@example.org', policyAccepted: true }
  assert.deepEqual(validateRequestContact(input, options), {})
  assert.ok(validateRequestContact({ ...input, email: '' }, options).email)
  assert.ok(validateRequestContact({ ...input, policyAccepted: false }, options).policyAccepted)
  assert.ok(validateRequestContact(input, { nameRequired: false }).phone)
})

test('lost response, double submit, preview and invalid success responses', async () => {
  let goals = 0
  const keys = []
  const submit = send => submitOnce('request', { sourceForm: 'quote' }, [new File(['test'], 'one.pdf')], async key => {
    keys.push(key)
    return send()
  }, () => goals++)
  await assert.rejects(submit(() => { throw Error('timeout') }))
  await assert.rejects(submit(() => ({})))
  assert.equal(goals, 0)
  const success = () => ({ id: 'one' })
  await Promise.all([submit(success), submit(success)])
  assert.equal(new Set(keys).size, 1)
  assert.equal(goals, 1)
  await submit(() => ({ preview: true, id: 'two' }))
  assert.equal(goals, 1)
  await submit(() => ({ id: 'two' }))
  assert.equal(goals, 2)
  assert.notEqual(keys[0], keys.at(-1))
})

test('used Р43 counts whole rails and labels the conversion length as estimated', () => {
  const product = { title: 'Рельс Р43 старогодный (б/у)', subcategorySlug: 'starogodnye-relsy', price: 83212.09,
    specs: [{ label: 'Длина для пересчёта цены', value: 12.5, unit: 'м' }, { label: 'Единица измерения', value: 'тонна' }] }
  const options = orderOptions(product)
  assert.equal(options.sizes[0].estimated, true)
  const result = calculateOrder(options, { raw: '100', unit: 'm' })
  assert.equal(result.batch.pc, 8)
  assert.equal(result.batch.t, 4.4745)
  assert.equal(result.cost, 372332.48)
  assert.equal(calculateOrder(options, { raw: '101', unit: 'm' }).batch.pc, 9)
  assert.equal(calculateOrder(options, { raw: '4,475', unit: 't' }).batch.pc, 9)
})

test('related published shipments match the exact КР70 profile', () => {
  const stories = ['КР-70', 'КР700', 'Р70', 'для КР70 и КР80'].map(description => ({ title: '', description }))
  assert.deepEqual(relatedSupplies(stories), [stories[0], stories[3]])
})
