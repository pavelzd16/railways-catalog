import { useEffect, useState } from 'react'
import type { CommentPage } from './comments'

export function useCommentPage<T>(fetchPage: (signal: AbortSignal, before?: number) => Promise<CommentPage<T>>) {
  const [page, setPage] = useState<CommentPage<T>>()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [request, setRequest] = useState<{ before?: number }>({})

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    fetchPage(signal, request.before).then(result => {
      if (!signal.aborted) {
        setPage(prev => request.before && prev ? { ...result, items: [...prev.items, ...result.items] } : result)
      }
    }).catch(() => {
      if (!signal.aborted) setLoadError(true)
    }).finally(() => {
      if (!signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [fetchPage, request])

  function load(before?: number) {
    setLoading(true)
    setLoadError(false)
    setRequest({ before })
  }

  return { page, setPage, loading, loadError, load }
}
