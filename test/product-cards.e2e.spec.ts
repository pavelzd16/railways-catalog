import { expect, test, type Page } from '@playwright/test'
import { interceptOrders, localPreview } from './product-cards/preview.ts'

const kr70 = '/catalog/kranovye-relsy/relsy-kranovye-kr-70/product/relsy-kranovye-kr-70'
const kr100 = '/catalog/kranovye-relsy/relsy-kranovye-kr-100/product/relsy-kranovye-kr-100'
const custom = '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-prizhimnaya-po-chertezhu-zakazchika'
const clip = '/catalog/elastichnye-krepleniya-podkranovyh-relsov/privarnye-prizhimy/product/beket-beket-105-36-13'
const kit = '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skrepleniya-ars-4-na-uzel'

test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ context, baseURL }) => {
  await localPreview(context, baseURL)
})

async function openProduct(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 900 })
  expect((await page.goto(path))?.status()).toBe(200)
  await page.getByRole('button', { name: 'Понятно', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test('БРП — описание слева от характеристик, на телефоне блоки идут друг за другом', async ({ page }) => {
  await openProduct(page, '/catalog/zhd-shpaly/balki-brp-dlya-podkranovyh-putej/product/balka-podkranovaya-zhelezobetonnaya-brp-62-8-3-22-dlya-kozlovyh-kranov', 1920)
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1920, 1366, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const { text, table } = await page.evaluate(() => ({
      text: document.getElementById('description')!.getBoundingClientRect().toJSON(),
      table: document.getElementById('spec')!.getBoundingClientRect().toJSON(),
    }))
    if (width >= 1024) {
      expect(text.y).toBe(table.y)
      expect(text.x + text.width).toBeLessThan(table.x)
      expect(text.width).toBeGreaterThan(table.width)
    } else {
      expect(table.y + table.height).toBeLessThan(text.y)
      expect(text.width).toBe(table.width)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('КР70 — фото, привязанный чертёж, шесть основных и все одиннадцать характеристик', async ({ page }) => {
  await openProduct(page, kr70, 1366)
  const gallery = page.getByRole('group', { name: 'Галерея товара' })
  const modes = gallery.getByRole('group', { name: 'Вид товара' })
  await expect(modes.getByRole('button')).toHaveText(['Фото', 'Чертёж', '3D-модель'])
  await gallery.getByRole('button', { name: 'Следующее фото' }).click()
  await expect(gallery.getByRole('img', { name: /фото 2/ })).toBeVisible()
  await modes.getByRole('button', { name: 'Чертёж' }).click()
  await expect(gallery.getByRole('link', { name: 'Скачать PDF' })).toHaveAttribute('href', '/drawings/full/rels-kr70.pdf')
  await modes.getByRole('button', { name: 'Фото' }).click()
  await expect(gallery.getByRole('button', { name: 'Фото 2' })).toHaveAttribute('aria-pressed', 'true')

  const specs = page.getByRole('region', { name: 'Характеристики' })
  await expect(specs.getByRole('term')).toHaveCount(6)
  await expect(specs).toContainText('47,47 кг')
  await specs.getByRole('button', { name: 'Все характеристики (11)' }).click()
  await expect(specs.getByRole('term')).toHaveCount(11)
  await specs.getByRole('button', { name: 'Свернуть' }).click()
  await expect(specs.getByRole('term')).toHaveCount(6)
  await expect(page.getByRole('region', { name: 'Описание' })).toContainText('Крановый рельс')
  const drawing = page.getByRole('group', { name: 'Чертёж товара' })
  expect((await drawing.boundingBox())!.x).toBeGreaterThan((await specs.boundingBox())!.x)
})

test('КР70 — пять кнопок 3D помещаются в сцену, названия ракурсов остаются в одну строку', async ({ page }) => {
  await openProduct(page, kr70, 1366)
  await page.getByRole('button', { name: '3D-модель', exact: true }).click()
  const stage = page.locator('.model-stage')
  const buttons = stage.locator('.model-nav button')
  await expect(buttons).toHaveCount(5)
  await expect(buttons).toHaveText(['', 'Спереди', 'Сверху', 'Сбоку', ''])
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 390, 768, 781, 1024, 1366]) {
    await page.setViewportSize({ width, height: 900 })
    const scene = (await stage.boundingBox())!
    const fits = await buttons.evaluateAll((items, box) => items.every(button => {
      const rect = button.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(button)
      return rect.left >= box.x && rect.right <= box.x + box.width &&
        rect.top >= box.y && rect.bottom <= box.y + box.height &&
        (!button.textContent || range.getClientRects().length === 1)
    }), scene)
    expect(fits, String(width)).toBe(true)
  }
})

test('КР70 — расчёт 100 м, единицы цены, фильтры прижимов и состав короткой заявки', async ({ page }) => {
  await openProduct(page, kr70, 1366)
  const order = page.getByRole('region', { name: 'Расчёт партии' })
  await expect(order.getByRole('link', { name: 'ГОСТ Р 53866-2010' })).toHaveAttribute('href', '/normativ/gost-r-53866-2010')
  await expect(order.getByRole('link', { name: 'ГОСТ 4121-96' })).toHaveAttribute('href', '/normativ/gost-4121-96')
  const price = order.getByRole('group', { name: 'Показать цену' })
  await expect(price.getByRole('button', { pressed: true })).toHaveText('шт 11 м')
  const units = order.getByRole('group', { name: 'Единица ввода' })
  const amount = order.getByRole('textbox')
  await amount.fill('100')
  const total = order.getByRole('status')
  await expect(total).toContainText('10 шт. × 11 м')
  await expect(total).toContainText('110 м')
  await expect(total).toContainText('5,2217 т')
  await expect(total).toContainText('Запас по длине 10 м')
  await expect(total).toContainText('770 644,10 ₽')
  await price.getByRole('button', { name: 'т', exact: true }).click()
  await expect(amount).toHaveValue('100')
  for (const [unit, value] of [['шт.', '10'], ['т', '5,2217'], ['м', '100']]) {
    await units.getByRole('button', { name: unit, exact: true }).click()
    await expect(amount).toHaveValue(value)
  }
  await expect(price.getByRole('button', { pressed: true })).toHaveText('т')
  const clamps = page.getByRole('region', { name: 'Прижимы для КР70' })
  await expect(clamps.getByRole('link', { name: /TM-0835/ })).toHaveAttribute('href', custom)
  await expect(clamps.getByRole('link', { name: /TM-0785/ })).toHaveAttribute('href', /petushok-prizhim-privarnoj-kr70-kr80$/)
  await clamps.getByRole('button', { name: 'Эластичный КР70 · 15 вариантов' }).click()
  const picker = page.getByRole('dialog', { name: 'Эластичные прижимы для КР70' })
  const rows = picker.getByRole('listitem')
  await expect(rows).toHaveCount(15)
  await picker.getByLabel('Тип крепления').selectOption({ label: 'Болтовой' })
  await expect(rows).toHaveCount(2)
  await picker.getByLabel('Тип крепления').selectOption({ label: 'С приварным основанием' })
  await picker.getByLabel('Условия монтажа').selectOption({ label: 'С прокладкой' })
  await expect(picker.getByRole('link', { name: 'BEKET 105/36/13' })).toHaveAttribute('href', clip)
  await expect(picker.getByRole('link', { name: 'BEKET 105/36/19' })).toHaveCount(0)
  await picker.getByRole('button', { name: 'BEKET 105/36/13 в заявке' }).click()
  await picker.getByRole('button', { name: 'Сбросить фильтры' }).click()
  await expect(rows).toHaveCount(15)
  const extra = picker.getByRole('button', { name: 'BEKET 105/36/19 в заявке' })
  await extra.click()
  await expect(picker).toContainText('В заявке · 2')
  await extra.click()
  await picker.getByRole('button', { name: 'Готово' }).click()
  await page.getByRole('button', { name: 'Температурный стык ТС3 в заявке' }).click()
  await page.getByLabel('Куда доставить').fill('Казань')
  await page.getByLabel('Нужна резка по размерам').check()
  await page.getByLabel('Подобрать крепёж по проекту').check()
  await expect(total).toContainText('770 644,10 ₽')
  await order.getByRole('button', { name: /Узнать цену партии/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Узнать цену партии КР70' })
  const text = await dialog.getByLabel('Текст заявки').inputValue()
  expect(text).toContain('Добрый день!\n\nРельсы крановые КР70 (TM-0084).')
  expect(text).toContain('Потребность — 100 пог. м.')
  expect(text).toContain('10 шт. по 11 м, всего 110 м, около 5,2217 т.')
  expect(text.match(/BEKET 105\/36\/13/g)).toHaveLength(1)
  expect(text).not.toContain('105/36/19')
  for (const item of ['TM-0687', 'Резка в размер', 'Подбор крепежа по проекту', 'Доставка — Казань']) {
    expect(text).toContain(item)
  }
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: 'С отверстиями TM-0511' }).click()
  await expect(page).toHaveURL(kr70 + '-s-otverstiyami')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('с отверстиями')
  await expect(page.getByLabel('Куда доставить')).toHaveValue('')
  await order.getByRole('button', { name: 'Сформировать заявку' }).click()
  await expect(page.getByLabel('Текст заявки')).toHaveValue(/TM-0511/)
  await expect(page.getByLabel('Текст заявки')).not.toHaveValue(/TM-0084|BEKET|Казань|TM-0687/)
})

test('Р43 — обратный шаг после перевода в тонны возвращает один рельс в расчёте и заявке', async ({ page }) => {
  const offers = [
    ['/catalog/zheleznodorozhnye-relsy/rudnichnye-relsy/product/rudnichnye-relsy-r43', '81 000,00 ₽'],
    ['/catalog/starogodnye-materialy-vsp/starogodnye-relsy/product/rels-r43-starogodnyj', '46 541,56 ₽'],
  ]
  for (const [path, price] of offers) {
    if (path === offers[0][0]) await openProduct(page, path, 1366)
    else await page.goto(path)
    const order = page.getByRole('region', { name: 'Расчёт партии' })
    const units = order.getByRole('group', { name: 'Единица ввода' })
    const amount = order.getByRole('textbox')
    const result = order.getByRole('status')
    await units.getByRole('button', { name: 'шт.' }).click()
    await amount.fill('1')
    await units.getByRole('button', { name: 'т', exact: true }).click()
    await expect(result).toContainText(price)
    const shown = await amount.inputValue()
    for (const switchUnits of [false, true]) {
      await order.getByRole('button', { name: 'Увеличить количество' }).click()
      await expect(result).toContainText('2 шт. × 12,5 м')
      if (switchUnits) {
        await units.getByRole('button', { name: 'м', exact: true }).click()
        await expect(amount).toHaveValue('25')
        await units.getByRole('button', { name: 'т', exact: true }).click()
        await expect(amount).toHaveValue('0,659313')
      }
      await order.getByRole('button', { name: 'Уменьшить количество' }).click()
      await expect(amount).toHaveValue(shown)
      await expect(result).toContainText(price)
      await expect(result).toContainText('1 шт. × 12,5 м')
      await order.getByRole('button', { name: 'Сформировать заявку' }).click()
      await expect(page.getByLabel('Текст заявки')).toHaveValue(/Потребность — 1 шт\.\nПредварительный расчёт — 1 шт\. по 12,5 м/)
      await page.keyboard.press('Escape')
    }
    await amount.clear()
    await amount.fill('0,559313')
    await expect(result).toContainText('2 шт. × 12,5 м')
  }
})

test('КР120 — при сбросе фильтра видно выбранное условие монтажа, прижим удаляется одним нажатием', async ({ page }) => {
  await openProduct(page, '/catalog/kranovye-relsy/relsy-kranovye-kr-120/product/relsy-kranovye-kr-120', 1366)
  const elastic = page.getByRole('button', { name: /^Эластичный .*КР120/ })
  await elastic.click()
  const picker = page.getByRole('dialog', { name: 'Эластичные прижимы для КР120' })
  await picker.getByLabel('Условия монтажа').selectOption({ label: 'С прокладкой' })
  const item = picker.getByRole('listitem').filter({ hasText: 'BEKET K16/39/18' })
  const button = item.getByRole('button')
  await button.click()
  await picker.getByRole('button', { name: 'Сбросить фильтры' }).click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await expect(item).not.toContainText('Без прокладки')
  await picker.getByRole('button', { name: 'Готово' }).click()
  await page.getByRole('region', { name: 'Расчёт партии' }).getByRole('button', { name: 'Сформировать заявку' }).click()
  await expect(page.getByLabel('Текст заявки')).toHaveValue(/BEKET K16\/39\/18 для КР120 \(с прокладкой\)/)
  await page.keyboard.press('Escape')
  await elastic.click()
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await expect(picker).toContainText('Можно выбрать несколько моделей')
})

test('На ширине 320 пикселей нельзя отправить нулевую или дробную партию рельсов поштучно', async ({ page }) => {
  await openProduct(page, kr100, 320)
  await expect(page.getByRole('button', { name: 'Эластичный КР100 · 20 вариантов' })).toBeVisible()
  await expect(page.getByRole('link', { name: /TM-0786/ })).toHaveAttribute('href', /petushok-prizhim-privarnoj-r50-r65-kr100$/)
  await expect(page.getByRole('button', { name: /Температурный стык ТС3/ })).toHaveCount(0)
  const order = page.getByRole('region', { name: 'Расчёт партии' })
  const quantity = order.getByRole('textbox')
  const bar = page.getByRole('region', { name: 'Заявка по товару' })
  await order.getByRole('group', { name: 'Единица ввода' }).getByRole('button', { name: 'шт.' }).click()
  for (const invalid of ['0', '1,5', '-1', '999999999']) {
    await quantity.fill(invalid)
    await expect(quantity).toHaveAttribute('aria-invalid', 'true')
    await expect(order.getByRole('button', { name: 'Сформировать заявку' })).toBeDisabled()
    await bar.getByRole('button', { name: 'Узнать цену' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(quantity).toBeFocused()
  }
  await quantity.fill('2')
  await bar.getByRole('button', { name: 'Запросить спецификацию' }).click()
  const modal = page.getByRole('dialog', { name: 'Заявка на КР100' })
  await expect(modal.getByLabel('Текст заявки')).toHaveValue(/Потребность — 2 шт\./)
  await expect(modal.getByRole('button', { name: 'Отправить заявку' })).toBeVisible()
  expect(await modal.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test('Черновик, проверка почты, вложение и единственный запрос с кодом товара при повторном нажатии', async ({ page }) => {
  const submitted: FormData[] = []
  const pending = Promise.withResolvers<number>()
  await interceptOrders(page, async data => {
    submitted.push(data)
    return pending.promise
  })
  await openProduct(page, kr70, 390)
  const order = page.getByRole('region', { name: 'Расчёт партии' })
  await order.getByRole('textbox').fill('100')
  const bar = page.getByRole('region', { name: 'Заявка по товару' })
  await bar.getByRole('button', { name: 'Узнать цену' }).click()
  const modal = page.getByRole('dialog')
  const editor = modal.getByLabel('Текст заявки')
  const message = (await editor.inputValue()) + '\nУточнить наличие.'
  await editor.fill(message)
  await page.keyboard.press('Escape')
  await bar.getByRole('button', { name: 'Запросить спецификацию' }).click()
  await expect(editor).toHaveValue(message)
  const phone = modal.getByLabel('Телефон *')
  const email = modal.getByLabel('Почта', { exact: true })
  const send = modal.getByRole('button', { name: 'Отправить заявку' })
  await phone.fill('900')
  await email.fill('не-почта')
  await modal.getByRole('checkbox').check()
  await send.click()
  await expect(phone).toBeFocused()
  await phone.fill('9001234567')
  await send.click()
  await expect(email).toBeFocused()
  expect(submitted).toHaveLength(0)
  await email.fill('')
  await modal.getByText('Прикрепить документы', { exact: false }).click()
  await modal.getByLabel('Прикрепить заявку').setInputFiles({
    name: 'local.pdf', mimeType: 'application/pdf', buffer: Buffer.from('local test'),
  })
  try {
    await send.click()
    await expect(modal.getByRole('button', { name: 'Отправка...' })).toBeDisabled()
    await modal.locator('form').evaluate(form => (form as HTMLFormElement).requestSubmit())
    await expect.poll(() => submitted.length).toBe(1)
  } finally {
    pending.resolve(201)
  }
  await expect(modal).toHaveCount(0)
  expect(submitted).toHaveLength(1)
  const orderData = submitted[0]
  expect(orderData.get('productId')).toBe('prd_relsy-kranovye-kr-70')
  expect(String(orderData.get('comment')).replaceAll('\r\n', '\n')).toBe(message)
  expect((orderData.get('requestFile') as File).name).toBe('local.pdf')
})

test('Справочная маркировка остаётся при ручной правке заявки без фиктивного productId', async ({ page }) => {
  const submitted: FormData[] = []
  await interceptOrders(page, async data => {
    submitted.push(data)
    return 201
  })
  await openProduct(page, clip, 320)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Приварной прижим BEKET 105/36/13')
  const order = page.getByRole('region', { name: 'Расчёт партии' })
  await expect(order).toContainText('По запросу')
  await expect(order).not.toContainText(/₽|В наличии|Под заказ/)
  await expect(order.getByRole('button', { name: 'В корзину' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Применимость' })).toHaveAttribute('href', '#fastener-fit-title')
  await order.getByRole('textbox').fill('3')
  await order.getByRole('button', { name: 'Запросить или подобрать крепление' }).click()
  const modal = page.getByRole('dialog', { name: 'Заявка на крепление' })
  await expect(modal.getByLabel('Текст заявки')).toHaveValue(/Потребность — 3\./)
  await modal.getByLabel('Текст заявки').fill('Нужны три прижима.')
  await modal.getByLabel('Телефон *').fill('9001234567')
  await modal.getByRole('checkbox').check()
  await modal.getByRole('button', { name: 'Отправить заявку' }).click()
  await expect(modal).toHaveCount(0)
  expect(submitted).toHaveLength(1)
  expect(submitted[0].has('productId')).toBe(false)
  expect(submitted[0].get('comment')).toContain('BEKET 105/36/13')
  expect(submitted[0].get('comment')).toContain('Нужны три прижима.')
})

test('Для обычных товаров без единицы продажи доступны пояснение и запрос цены партии', async ({ page }) => {
  const rail = '/catalog/zheleznodorozhnye-relsy/relsy-dlya-strelochnyh-perevodov/product/rels-kontrrelsovyj-rk65'
  const sleeper = '/catalog/zhd-shpaly/derevyannye-shpaly/product/shpala-derevyannaya-dlya-uzkoj-kolei'
  await openProduct(page, rail, 1366)
  const order = page.getByRole('region', { name: 'Расчёт партии' })
  for (const sku of ['TM-0744', 'TM-0769']) {
    if (sku === 'TM-0769') await page.goto(sleeper)
    await expect(order).toContainText('Цена зависит от партии')
    await expect(order.getByRole('listitem')).toHaveCount(4)
    await expect(order.getByRole('status')).toContainText('По запросу')
    await order.getByRole('button', { name: /Узнать цену партии/ }).click()
    await expect(page.getByRole('dialog', { name: /Узнать цену партии/ })).toBeVisible()
    await expect(page.getByLabel('Текст заявки')).toHaveValue(new RegExp(sku))
    await page.keyboard.press('Escape')
  }
  await page.goto(clip)
  await expect(order).not.toContainText(/Цена зависит от партии|Узнать цену партии|Вагонная партия/)
})

test('Комплект и товар по запросу не получают расчёт целыми рельсами или подбор прижимов', async ({ page }) => {
  await openProduct(page, kit, 768)
  const order = page.getByRole('region', { name: 'Расчёт партии' })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('АРС-4')
  await expect(page.locator('#kit')).toBeVisible()
  await order.getByRole('button', { name: 'Увеличить количество' }).click()
  await expect(order.getByRole('textbox')).toHaveValue('2')
  await expect(order.getByRole('status')).toContainText('2 640,00 ₽')
  await expect(page.locator('#clamps')).toHaveCount(0)
  await expect(order.getByRole('group', { name: 'Единица ввода' })).toHaveCount(0)
  await page.goto(custom)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('по чертежу заказчика')
  await expect(order.getByRole('status')).toContainText('По запросу')
  await expect(order).not.toContainText(/₽|11 м/)
  await expect(page.locator('#clamps')).toHaveCount(0)
  await order.getByRole('button', { name: 'Сформировать заявку' }).click()
  await expect(page.getByLabel('Текст заявки')).toHaveValue(/TM-0835/)
  await expect(page.getByLabel('Текст заявки')).not.toHaveValue(/Предварительный расчёт/)
})

test('После ошибки загрузки исполнения нет заказа от предыдущего артикула, отсутствующий товар возвращает 404', async ({ page }) => {
  const pending = Promise.withResolvers<void>()
  await page.route('**/api/product/relsy-kranovye-kr-70-s-otverstiyami', async route => {
    await pending.promise
    await route.fulfill({ status: 503, json: { message: 'Сервис временно недоступен' } })
  })
  await openProduct(page, kr70, 360)
  try {
    await page.getByRole('link', { name: 'С отверстиями TM-0511' }).click()
    await expect(page.getByText('Загрузка товара')).toBeAttached()
    await expect(page.locator('#order')).toHaveCount(0)
  } finally {
    pending.resolve()
  }
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Не удалось загрузить товар')
  await expect(page.getByRole('link', { name: /Вернуться в каталог/ })).toHaveAttribute('href', '/catalog')
  await expect(page.locator('#order')).toHaveCount(0)
  expect((await page.goto(kr70 + '-missing'))?.status()).toBe(404)
  await expect(page.locator('#order')).toHaveCount(0)
})
