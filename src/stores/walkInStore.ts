import { create } from 'zustand'
import { mockWalkIns } from '../mocks/data'
import type { WalkIn, WalkInStatus } from '../types'

interface WalkInState {
  walkIns: WalkIn[]
  // Staff at the desk tap the outcome after the bot messages them — the
  // first tap decides, matching docs/domain-rules.md's walk-in flow.
  resolve: (id: string, status: Extract<WalkInStatus, 'donated' | 'ineligible' | 'noshow'>, by: string) => void
}

export const useWalkInStore = create<WalkInState>()((set) => ({
  walkIns: mockWalkIns,
  resolve: (id, status, by) =>
    set((state) => ({
      walkIns: state.walkIns.map((w) => (w.id === id ? { ...w, status, resolvedBy: by } : w)),
    })),
}))

export function walkInsAwaitingAt(walkIns: WalkIn[], bloodBankId: string) {
  return walkIns.filter((w) => w.bloodBankId === bloodBankId && w.status === 'here')
}
