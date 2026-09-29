import type { BloodType } from '../types'

// docs/domain-rules.md § Blood compatibility (red cells) — donor -> types they can donate to.
const CAN_DONATE_TO: Record<BloodType, BloodType[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
}

export function canDonate(donorType: BloodType, requestedType: BloodType) {
  return CAN_DONATE_TO[donorType].includes(requestedType)
}

// docs/domain-rules.md § Donor eligibility and matching (default, to confirm with a blood bank).
const COOLDOWN_DAYS = 56

export function nextEligibleDate(lastDonation?: string) {
  if (!lastDonation) return undefined
  const d = new Date(lastDonation)
  d.setDate(d.getDate() + COOLDOWN_DAYS)
  return d
}

export function isEligible(lastDonation?: string, now = Date.now()) {
  const next = nextEligibleDate(lastDonation)
  return !next || now >= next.getTime()
}
