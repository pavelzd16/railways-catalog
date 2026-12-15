import { baseApi } from '@/shared/api'

export type SupplyPhoto = { src: string; alt: string }
export type Supply = {
  id: string
  title: string
  description: string
  photos: SupplyPhoto[]
}
export type ManagedSupply = Supply & {
  status: 'draft' | 'published'
  createdAt: string
  updatedAt: string
}
type SupplyFields = Omit<ManagedSupply, 'id' | 'createdAt' | 'updatedAt'>

export const supplies = {
  async list(signal: AbortSignal) {
    return (await baseApi.get<Supply[]>('/supplies', { signal })).data
  },
  async admin(signal: AbortSignal) {
    return (await baseApi.get<ManagedSupply[]>('/supplies/admin', { signal })).data
  },
  async save(fields: SupplyFields, original?: ManagedSupply) {
    const result = original
      ? await baseApi.put<ManagedSupply>(`/supplies/${original.id}`, { ...fields, updatedAt: original.updatedAt })
      : await baseApi.post<ManagedSupply>('/supplies', fields)
    return result.data
  },
}
