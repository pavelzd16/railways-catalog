import { baseApi } from '@/shared/api'

export type Comment = {
  id: number
  createdAt: string
  name: string
  body: string
  rating: number | null
}
export type NewComment = Pick<Comment, 'name' | 'body'> & { submissionId: string; rating?: number }
export type ManagedComment = Comment & { title: string; slug: string; hidden: boolean; mailSentAt: string | null }
export type CommentPage<T> = { items: T[]; next: number | null; total: number }

const date = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
})
export const commentDate = (time: string) => date.format(new Date(time)) + ' мск'

const path = (slug: string) => '/news-comments/' + encodeURIComponent(slug)
const timeout = 15000

export const comments = {
  async list(slug: string, signal: AbortSignal, before?: number) {
    return (await baseApi.get<CommentPage<Comment>>(path(slug), { signal, timeout, params: { before } })).data
  },
  async create(slug: string, data: NewComment) {
    return (await baseApi.post<Comment>(path(slug), data, { timeout })).data
  },
  async admin(signal: AbortSignal, status: string, id?: string, before?: number) {
    return (await baseApi.get<CommentPage<ManagedComment>>('/news-comments/admin/list', {
      signal, timeout, params: { status, id, before },
    })).data
  },
  async hide(id: number, hidden: boolean) {
    await baseApi.patch('/news-comments/admin/' + id, { hidden }, { timeout })
  },
}
