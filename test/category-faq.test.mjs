import assert from 'node:assert/strict'
import test from 'node:test'
import { categoryArticleBlocks } from '../src/shared/seo/category-faq.ts'
import { categoryTexts } from '../src/shared/seo/category-texts.ts'

const sections = [
  ['/catalog/zheleznodorozhnye-relsy', 6, '100 м', 'отгрузку'],
  ['/catalog/starogodnye-materialy-vsp/starogodnye-relsy', 6, 'фотографий', 'TM-0509'],
  ['/catalog/zhd-podkladki', 2, 'КБ-65', '685 кг'],
  ['/catalog/stykovye-zhd-nakladki', 2, 'TM-0076', 'оба профиля'],
  ['/catalog/kranovye-relsy', 2, 'TM-0778', 'прижимы'],
]

for (const [path, count, first, second] of sections) {
  test(`Каталог: две новые пары в общем блоке вопросов ${path}`, () => {
    const original = structuredClone(categoryTexts[path]?.body ?? [])
    const blocks = categoryArticleBlocks(path)
    assert.equal(blocks.filter(b => b.h2 === 'Вопросы и ответы').length, 1)
    const start = blocks.findIndex(b => b.h2 === 'Вопросы и ответы') + 1
    const end = start + count * 2
    const questions = []
    for (let i = start; i < end; i += 2) {
      const question = blocks[i].p[0].b
      assert.match(question, /\?$/)
      assert.ok(blocks[i + 1].p.length)
      questions.push(question)
    }
    assert.equal(new Set(questions).size, count)
    assert.ok(blocks[end - 3].p[0].includes(first))
    assert.ok(blocks[end - 1].p[0].includes(second))
    if (original.length) {
      assert.equal(blocks[end].h2, 'Смотрите также')
      assert.deepEqual([...blocks.slice(0, end - 4), ...blocks.slice(end)], original)
    } else {
      assert.equal(blocks.length, end)
    }
    assert.deepEqual(categoryArticleBlocks(path), blocks)
    assert.deepEqual(categoryTexts[path]?.body ?? [], original)
  })
}

test('Вопросы не переходят в родительский раздел или соседние подразделы', () => {
  for (const path of ['/catalog', '/catalog/starogodnye-materialy-vsp', '/catalog/kranovye-relsy/relsy-kranovye-kr-100']) {
    assert.deepEqual(categoryArticleBlocks(path), [])
  }
  const path = '/catalog/zheleznodorozhnye-relsy/magistralnye-relsy'
  assert.deepEqual(categoryArticleBlocks(path), categoryTexts[path].body)
})
