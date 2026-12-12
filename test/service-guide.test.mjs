import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { guides, groups, localService, matchesService } from '../src/entities/service/model/guide.ts'
import { detailRoute, isKnownPath } from '../src/shared/seo/route-data.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'
import { fileIssue, needsMail } from '../src/pages/services/order-files.ts'

test('Страницы услуг — отдельные адреса, примеры и переходы без зацикливания', () => {
  assert.equal(guides.length, 12)
  assert.equal(new Set(guides.map(x => x.slug)).size, guides.length)
  assert.equal(new Set(guides.map(x => x.key)).size, guides.length)
  for (const item of guides) {
    const path = '/services/' + item.slug
    assert.ok(isKnownPath(path))
    assert.deepEqual(detailRoute(path), { kind: 'service', slug: item.slug })
    assert.ok(groups[item.group] && item.sample && item.ask.length && item.steps.length)
    assert.equal(new Set(item.related).size, 3)
    for (const key of item.related) assert.ok(key !== item.key && guides.some(x => x.key === key))
    if (!item.image.startsWith('/uploads/')) assert.ok(existsSync('public' + item.image))
  }
})

test('У новых услуг свои метаданные, старые и неизвестные адреса по-прежнему проверяет API', () => {
  const local = guides.filter(x => localService(x.slug))
  assert.equal(local.length, 6)
  assert.equal(localService('frezerovka-rels'), undefined)
  assert.equal(localService('unknown'), undefined)
  for (const item of local) {
    const url = '/services/' + item.slug
    const siteUrl = 'https://prorelsa.ru'
    const meta = getMetadata(url, { siteUrl, status: 200, ssr: true, url, service: localService(item.slug) })
    assert.equal(meta.canonical, siteUrl + url)
    assert.ok(meta.title.includes(item.title))
  }
})

test('Поиск по профилям и операциям с фильтрацией по разделу', () => {
  const found = (q, group = 0) => guides.filter(x => matchesService(x, group, q)).map(x => x.key)
  assert.ok(found('кр-70').includes('kran'))
  assert.ok(found('р 65 сверление', 4).includes('hole'))
  assert.deepEqual(found('фрезеровка', 1), [])
  assert.deepEqual(found('профиль фото', 2), ['profile'])
})

test('Одно вложение до 10 МБ для сайта, фото, чертежи и наборы файлов для почты', () => {
  const file = { name: 'Чертёж.PDF', size: 10 * 1024 * 1024 }
  assert.equal(needsMail([]), false)
  assert.equal(needsMail([file]), false)
  assert.equal(needsMail([{ ...file, size: file.size + 1 }]), true)
  assert.equal(needsMail([file, file]), true)
  assert.equal(needsMail([{ ...file, name: 'Профиль.jpg' }]), true)
  assert.equal(fileIssue([], file), '')
  assert.ok(fileIssue([], { ...file, name: 'bad.exe' }))
  assert.ok(fileIssue([file], file))
  assert.ok(fileIssue([file, file], { ...file, name: '3.dxf' }))
})
