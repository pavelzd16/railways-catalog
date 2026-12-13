import type { BrowserContext, Page } from '@playwright/test'

// Подключать до первой навигации. Отправка допустима только через явную заглушку page.route.
export async function localPreview(context: BrowserContext, baseURL?: string) {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw Error('Только локальный просмотр')
  const { origin } = new URL(baseURL)
  await context.route('**/*', route => {
    const req = route.request()
    return ['GET', 'HEAD'].includes(req.method()) && new URL(req.url()).origin === origin
      ? route.continue()
      : route.abort()
  })
}

export async function interceptOrders(page: Page, respond: (order: FormData) => Promise<number>) {
  await page.route('**/api/request', async route => {
    const req = route.request()
    if (req.method() !== 'POST' || new URL(req.url()).hostname !== '127.0.0.1') return route.abort()
    const contentType = req.headers()['content-type']
    const body = req.postDataBuffer()
    if (!body) return route.abort()
    const data = await new Response(Uint8Array.from(body), { headers: { 'content-type': contentType } }).formData()
    const status = await respond(data)
    await route.fulfill({ status, json: status === 201 ? { preview: true } : { message: 'Сервис временно недоступен' } })
  })
}
