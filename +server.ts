import vike from 'vike/fetch'
import type { Server } from 'vike/types'
import { apiOrigin, siteUrl } from './src/renderer/server-config'
import { hostRedirect, publicRequestUrl } from './src/renderer/site-origin'
import { attachChatUpgrade } from './src/renderer/chat-proxy'
import { getPriceList } from './src/renderer/price-list'
import { archive } from './src/entities/news/archive'
import { catalogSelection, productPath } from './src/shared/seo/route-data'
import type { Server as HttpServer } from 'node:http'

export default {
  async fetch(request: Request) {
    const moved = hostRedirect(request.url, request.method, siteUrl)
    if (moved) return new Response(null, { status: 301, headers: { Location: moved } })
    const url = new URL(request.url)
    if (url.pathname === '/novosti-index' && request.method === 'GET') {
      return Response.json(archive.map(({ slug, title }) => ({ slug, title })))
    }
    // У справочных креплений нет строки Product в базе. API сверяет карточку перед записью комментария.
    if (url.pathname.startsWith('/reference-product/') && request.method === 'GET') {
      const id = url.pathname.slice('/reference-product/'.length)
      const { default: products } = await import('./src/pages/catalog/model/crane-reference-products.json')
      const item = products.find(product => product.id === id)
      if (!item) return new Response(null, { status: 404 })
      return Response.json({ id, title: item.title, sku: item.sku, path: productPath(item) })
    }
    if (url.pathname === '/prays/positions' && request.method === 'GET') {
      try {
        return Response.json((await getPriceList()).sections, { headers: { 'Cache-Control': 'no-store' } })
      } catch {
        return new Response(null, { status: 503 })
      }
    }
    if (url.pathname === '/sitemap.xml' || url.pathname === '/robots.txt' || url.pathname.startsWith('/sitemaps/') || url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) {
      try {
        const headers = new Headers(request.headers)
        headers.delete('host')
        const upstream = new Request(apiOrigin + url.pathname + url.search, request)
        // Авторизация передаётся явными заголовками. Автоповтор HTTP-auth в Node
        // не может переотправить поток тела и превращает ответы 401 в ошибку 502.
        return await fetch(upstream, { headers, credentials: 'omit', redirect: 'manual', signal: AbortSignal.timeout(30000) })
      } catch {
        return new Response('Сервис временно недоступен', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
      }
    }
    // Страницы — только GET/HEAD, у них нет тела, поэтому запрос можно пересобрать с публичным адресом.
    const page = request.method === 'GET' || request.method === 'HEAD' ? new Request(publicRequestUrl(request.url, siteUrl), request) : request
    const response = await vike.fetch(page)
    if (catalogSelection(url.pathname)) response.headers.append('Vary', 'User-Agent')
    return response
  },
  prod: {
    port: Number(process.env.PORT || 3000), hostname: process.env.HOST || '0.0.0.0',
    onReady(server) { if (server.node?.server) attachChatUpgrade(server.node.server as HttpServer, apiOrigin) },
  },
} satisfies Server
