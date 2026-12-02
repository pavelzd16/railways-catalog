import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { articleApi } from '@/entities/article/api/article.api'
import type { ArticleListItem } from '@/entities/article/model/types'
import { normativApi } from '@/entities/normativ/api/normativ.api'
import { searchArticles, searchNorms, type ContentResult } from '../model/search-content'

const ARTICLE_PAGE_SIZE = 100
const PREVIEW_SIZE = 3

async function loadArticles(): Promise<ArticleListItem[]> {
  const first = await articleApi.getAll({ page: 1, limit: ARTICLE_PAGE_SIZE })
  const rest = await Promise.all(
    Array.from({ length: first.pagination.totalPages - 1 }, (_, index) =>
      articleApi.getAll({ page: index + 2, limit: ARTICLE_PAGE_SIZE }),
    ),
  )
  return [...first.items, ...rest.flatMap(({ items }) => items)]
}

async function loadNorms() {
  return (await normativApi.getAll()).items
}

function useContentList<T>(load: () => Promise<T[]>) {
  const [items, setItems] = useState<T[] | 'error'>()
  useEffect(() => {
    let active = true
    load().then(
      (data) => { if (active) setItems(data) },
      () => { if (active) setItems('error') },
    )
    return () => { active = false }
  }, [load])
  return items
}

export function ContentSearchResults({ query }: { query: string }) {
  const articles = useContentList(loadArticles)
  const norms = useContentList(loadNorms)
  const articleResults = useMemo(
    () => Array.isArray(articles) ? searchArticles(articles, query) : articles,
    [articles, query],
  )
  const normResults = useMemo(
    () => Array.isArray(norms) ? searchNorms(norms, query) : norms,
    [norms, query],
  )

  return (
    <section key={query} className="mb-6 grid items-start gap-3 md:grid-cols-2" aria-label="Статьи и нормативы по запросу">
      <ResultGroup title="Статьи" href="/stati" results={articleResults} />
      <ResultGroup title="ГОСТы и нормативы" href="/normativ" results={normResults} />
    </section>
  )
}

function ResultGroup({ title, href, results }: {
  title: string
  href: string
  results: ContentResult[] | 'error' | undefined
}) {
  return (
    <section className="min-w-0 rounded-lg border border-border p-4">
      <h2 className="text-sm font-bold">
        <Link to={href} className="text-primary hover:underline">{title}</Link>
      </h2>
      {Array.isArray(results) && results.length > 0 ? (
        <>
          <ResultLinks results={results.slice(0, PREVIEW_SIZE)} />
          {results.length > PREVIEW_SIZE && (
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer text-primary hover:underline">
                Показать ещё ({results.length - PREVIEW_SIZE})
              </summary>
              <ResultLinks results={results.slice(PREVIEW_SIZE)} />
            </details>
          )}
        </>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          {results === 'error'
            ? 'Не удалось загрузить результаты'
            : results === undefined
              ? 'Поиск…'
              : 'По запросу ничего не найдено'}
        </p>
      )}
    </section>
  )
}

function ResultLinks({ results }: { results: ContentResult[] }) {
  return (
    <ul className="mt-2 space-y-2 text-sm">
      {results.map((result) => (
        <li key={result.href}>
          <Link to={result.href} className="wrap-break-word hover:text-primary hover:underline">{result.title}</Link>
        </li>
      ))}
    </ul>
  )
}
