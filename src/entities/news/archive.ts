import { news, type NewsItem } from './news.ts'

export const newsPath = '/novosti'
export const newsUrl = (item: NewsItem) => newsPath + '/' + item.slug
export const newsImage = (item: NewsItem, small = false) => '/images/novosti/' + item.art + (small ? '-600' : '') + '.webp'
export const findNews = (path: string) => path.startsWith(newsPath + '/') ? news.find(item => newsUrl(item) === path) : undefined

const dateFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })
const monthFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', month: 'long', year: 'numeric' })
export function newsDate(date: string) {
  return dateFormat.format(new Date(date)).replace(/\sг\.$/, '')
}
export function archiveMonth(value: string) {
  const name = monthFormat.format(new Date(value + '-01')).replace(/\sг\.$/, '')
  return name[0].toUpperCase() + name.slice(1)
}

export const archive = [...news].sort((a, b) => b.date.localeCompare(a.date))
export const months = [...new Set(archive.map(n => n.date.slice(0, 7)))]
export const topics = [...new Set(news.map(n => n.topic))].sort((a, b) => a.localeCompare(b, 'ru'))
const normalize = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim()
const index = archive.map(n => ({ n, text: normalize([n.title, n.lead, ...n.body, n.media, n.topic, n.keywords, n.related?.[0]].join(' ')) }))

export function selectNews(query: string, month: string, topic: string) {
  const words = normalize(query).split(' ')
  return index.filter(({ n, text }) =>
    (!topic || topic === n.topic || topic === n.also) && (!month || n.date.startsWith(month + '-')) &&
    words.every(word => text.includes(word)),
  ).map(({ n }) => n)
}
