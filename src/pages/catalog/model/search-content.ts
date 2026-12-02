import type { ArticleListItem } from '../../../entities/article/model/types.ts'
import { normalizeCode } from '../../../entities/normativ/lib/norm-code.ts'
import { filterNorms } from '../../../entities/normativ/lib/norm-filter.ts'
import type { NormListItem } from '../../../entities/normativ/model/types.ts'

export interface ContentResult {
  href: string
  title: string
}

function articleSearchText(text: string): string {
  return normalizeCode(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function searchArticles(articles: ArticleListItem[], query: string): ContentResult[] {
  const words = articleSearchText(query).split(' ').filter(Boolean)
  if (!words.length) return []

  const titleMatches: ContentResult[] = []
  const descriptionMatches: ContentResult[] = []
  for (const article of articles) {
    const headings = articleSearchText(`${article.h1} ${article.title}`)
    const result = { href: `/stati/${encodeURIComponent(article.slug)}`, title: article.h1 || article.title }
    if (words.every((word) => headings.includes(word))) {
      titleMatches.push(result)
    } else {
      const text = `${headings} ${articleSearchText(article.description)}`
      if (words.every((word) => text.includes(word))) descriptionMatches.push(result)
    }
  }
  return [...titleMatches, ...descriptionMatches]
}

export function searchNorms(norms: NormListItem[], query: string): ContentResult[] {
  const normalized = normalizeCode(query).replace(/\s*-\s*/g, '-')
  if (!normalized) return []

  // Полное обозначение или номер без префикса должны быть выше частичных совпадений.
  const exact = (norm: NormListItem) => {
    const code = normalizeCode(norm.code)
    return code === normalized || code.replace(/^ГОСТ(?: Р)? /, '') === normalized
  }
  return filterNorms(norms, { q: normalized })
    .sort((a, b) => Number(exact(b)) - Number(exact(a)))
    .map((norm) => ({
      href: `/normativ/${encodeURIComponent(norm.slug)}`,
      title: `${norm.code} — ${norm.name}`,
    }))
}
