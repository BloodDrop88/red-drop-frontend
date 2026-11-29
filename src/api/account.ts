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

// GET /auth/account: whether a password is set, and which providers can log in to this account.
export interface ApiAccountDetails extends ApiAccount {
  hasPassword: boolean
  providers: ('google' | 'facebook' | 'telegram')[]
}

export function getAccount() {
  return api<ApiAccountDetails>('/auth/account')
}

// Deleting: auth checks the password and hands out a 5-minute ticket, then core deletes with it (api.md, DELETE /me).
export function createDeletionTicket(currentPassword?: string) {
  return api<{ ticket: string; expiresAt: string }>('/auth/account/deletion-ticket', {
    method: 'POST',
    body: currentPassword ? { currentPassword } : {},
  })
}

export function deleteMyAccount(ticket: string) {
  return api<null>('/me', { method: 'DELETE', body: { ticket } })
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
