// What an admin confirms against the hospital document before approving a request.
export const REVIEW_CHECKS = [
  { id: 'hospital', label: 'Hospital on the slip matches' },
  { id: 'type', label: 'Blood type and units match' },
  { id: 'date', label: 'Slip is dated in the last 7 days' },
  { id: 'contact', label: 'Ward and phone look genuine' },
] as const
