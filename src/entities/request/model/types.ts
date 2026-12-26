export interface CreateRequestDto {
  name?: string | null
  phone?: string | null
  preferredContact?: string
  quantity?: number
  quantityUnit?: string
  sourceForm?: string
  email?: string
  comment?: string
  policyAccepted: boolean
  serviceId?: string
  productId?: string
}

export interface Request {
  id: string
  sourcePage?: string
  metrikaClientId?: string
  name?: string | null
  phone?: string | null
  preferredContact?: string
  quantity?: number
  quantityUnit?: string
  sourceForm?: string
  email?: string
  comment?: string
  policyAccepted: boolean
  requestFilePath?: string
  partnerMapPath?: string
  serviceId?: string
  service?: {
    id: string
    title: string
    slug: string
  }
  productId?: string
  product?: {
    id: string
    title: string
    slug: string
  }
  createdAt: string
  updatedAt: string
}

export interface GetRequestsParams {
  page?: number
  limit?: number
  search?: string
  type?: 'all' | 'service' | 'product'
}