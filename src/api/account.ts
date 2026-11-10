import { api } from './client'
import type { BloodType } from '../types'

export interface ApiAccount {
  id: string
  name: string
  contact: string
  platformRole: 'user' | 'admin'
}

export interface ApiAdminUser extends ApiAccount {
  bloodType: BloodType | null
  organizationName: string | null
  createdAt: string
}

export function updateAccount(input: { name: string; contact: string; newPassword?: string; currentPassword?: string }) {
  return api<ApiAccount>('/auth/account', { method: 'PATCH', body: input })
}

export function adminListUsers(search?: string) {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  return api<ApiAdminUser[]>(`/admin/users${query}`)
}

export function adminUpdateUser(id: string, input: { name: string; contact: string; newPassword?: string }) {
  return api<ApiAccount>(`/auth/admin/users/${id}`, { method: 'PATCH', body: input })
}
