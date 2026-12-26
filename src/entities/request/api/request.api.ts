import { submitOnce } from '@/shared/api/submission'
import { FORM_GOAL, metrikaReachGoal } from '@/shared/analytics/metrika'
import { getCookieConsent } from '@/shared/privacy/cookie-consent'
import { getMetrikaClientId } from '@/shared/analytics/metrika'
import { baseApi, type PaginatedResponse } from '@/shared/api'
import type { Request, GetRequestsParams, CreateRequestDto } from '../model/types'

export const requestApi = {
  async getAll(params?: GetRequestsParams): Promise<PaginatedResponse<Request>> {
    const { data } = await baseApi.get<PaginatedResponse<Request>>('/request', {
      params,
    })
    return data
  },

  async getById(id: string): Promise<Request> {
    const { data } = await baseApi.get<Request>(`/request/${id}`)
    return data
  },

  async create(dto: CreateRequestDto, files: {
    requestFile?: File | null
    partnerMapFile?: File | null
  }): Promise<{ id?: string; preview?: boolean }> {
    const payload = {
      ...dto,
      sourcePage: window.location.pathname.slice(0, 512),
      sourceForm: (dto.sourceForm || (dto.productId ? 'Товар' : dto.serviceId ? 'Услуга' : 'Заявка')).slice(0, 160),
    }
    return submitOnce('request', payload, [files.requestFile, files.partnerMapFile], async key => {
      const formData = new FormData()
      for (const [field, value] of Object.entries(payload)) {
        if (value != null && value !== '') formData.set(field, String(value))
      }
      formData.set('idempotencyKey', key)
      if (import.meta.env.VITE_LEAD_CLIENT_ID === 'true' && dto.policyAccepted && getCookieConsent() === 'accepted') {
        const clientId = await getMetrikaClientId()
        if (clientId) formData.set('metrikaClientId', clientId)
      }
      if (files.requestFile) formData.set('requestFile', files.requestFile)
      if (files.partnerMapFile) formData.set('partnerMapFile', files.partnerMapFile)
      const { data } = await baseApi.post<{ id?: string; preview?: boolean }>('/request', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      return data
    }, () => metrikaReachGoal(FORM_GOAL))
  },

  async delete(id: string): Promise<void> {
    await baseApi.delete(`/request/${id}`)
  },
}
