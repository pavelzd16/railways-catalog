import { baseApi } from '@/shared/api'

export type Comment = {
  id: number
  createdAt: string
  name: string
  body: string
  rating: number | null
}
export type NewComment = Pick<Comment, 'name' | 'body'> & { submissionId: string; rating?: number }
export type CommentKind = 'news' | 'product'
export type ManagedComment = Comment & {
  title: string
  slug: string | null
  productPath: string | null
  productSku: string | null
  hidden: boolean
  mailSentAt: string | null
}
export type CommentPage<T> = { items: T[]; next: number | null; total: number }

const date = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
})
export const commentDate = (time: string) => date.format(new Date(time)) + ' мск'

const path = (kind: CommentKind, id: string) => '/' + kind + '-comments/' + encodeURIComponent(id)
const timeout = 15000

export const comments = {
  async list(kind: CommentKind, id: string, signal: AbortSignal, before?: number) {
    return (await baseApi.get<CommentPage<Comment>>(path(kind, id), { signal, timeout, params: { before } })).data
  },
  async create(kind: CommentKind, id: string, data: NewComment) {
    return (await baseApi.post<Comment>(path(kind, id), data, { timeout })).data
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
