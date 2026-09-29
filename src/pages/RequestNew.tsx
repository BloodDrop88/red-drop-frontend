import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { BloodTypeChips } from '../components/ui/BloodTypeChips'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { Stepper } from '../components/ui/Stepper'
import { Card } from '../components/ui/Card'
import { IconChevronLeft, IconPin, IconShield, IconUpload } from '../components/icons'
import { HOSPITALS } from '../mocks/data'
import { isVerifiedOrgStaff, useAuthStore } from '../stores/authStore'
import { useRequestStore } from '../stores/requestStore'
import type { BloodType, Urgency } from '../types'

export default function RequestNew() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const createRequest = useRequestStore((s) => s.createRequest)
  const staff = isVerifiedOrgStaff(user)

  const [bloodType, setBloodType] = useState<BloodType | null>(null)
  const [urgency, setUrgency] = useState<Urgency>('urgent')
  const [units, setUnits] = useState(2)
  const [hospital, setHospital] = useState(staff ? user?.memberships[0]?.orgName ?? '' : '')
  const [notes, setNotes] = useState('')
  const [documentName, setDocumentName] = useState<string | undefined>(undefined)
  const [errors, setErrors] = useState<{ bloodType?: string; hospital?: string; document?: string }>({})

  // Admins verify requests, they don't post them. Checked after the hooks
  // above so the hook order stays stable if the persona switches while this
  // component is mounted.
  if (user?.role === 'admin') return <Navigate to="/" replace />

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) return

    const nextErrors: typeof errors = {}
    if (!bloodType) nextErrors.bloodType = 'Choose the blood type needed.'
    if (!hospital.trim()) nextErrors.hospital = 'Add the hospital or location.'
    if (!staff && !documentName) nextErrors.document = 'Attach a hospital document to continue.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const request = createRequest(
      { bloodType: bloodType!, urgency, units, hospital, notes: notes || undefined, documentName },
      { id: user.id, isVerifiedOrgStaff: staff },
    )
    navigate(`/requests/${request.id}`)
  }

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-[22px] px-5 pt-7 pb-10">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="font-display text-lg font-semibold">Request blood</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
        <div>
          <label className="text-[13px] font-semibold">Blood type needed</label>
          <div className="mt-2.5">
            <BloodTypeChips value={bloodType} onChange={setBloodType} />
          </div>
          {errors.bloodType && <p className="mt-1.5 text-xs text-brand">{errors.bloodType}</p>}
        </div>

        <div>
          <label className="text-[13px] font-semibold">Urgency</label>
          <div className="mt-2.5">
            <SegmentedControl
              aria-label="Urgency"
              value={urgency}
              onChange={setUrgency}
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'urgent', label: 'Urgent' },
                { value: 'critical', label: 'Critical' },
              ]}
            />
          </div>
        </div>

        <Card className="flex items-center justify-between px-4 py-3">
          <span className="text-sm font-semibold">Units needed</span>
          <Stepper value={units} onChange={setUnits} label="units" />
        </Card>

        <label className="flex flex-col gap-2.5">
          <span className="text-[13px] font-semibold">Hospital or location</span>
          <span className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft">
              <IconPin size={18} />
            </span>
            <input
              list="hospital-options"
              type="text"
              value={hospital}
              onChange={(e) => setHospital(e.target.value)}
              placeholder="Calmette Hospital, Phnom Penh"
              className="w-full rounded-2xl border border-line bg-surface py-3.5 pr-3.5 pl-10.5 text-sm"
            />
            <datalist id="hospital-options">
              {HOSPITALS.map((h) => (
                <option key={h} value={h} />
              ))}
            </datalist>
          </span>
          {errors.hospital && <p className="text-xs text-brand">{errors.hospital}</p>}
        </label>

        <label className="flex flex-col gap-2.5">
          <span className="text-[13px] font-semibold">Additional notes (optional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. needed before surgery tomorrow morning"
            className="h-16 resize-none rounded-2xl border border-line bg-surface p-3.5 text-sm"
          />
        </label>

        <div>
          <label className="text-[13px] font-semibold">Hospital documentation</label>
          {staff ? (
            <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl bg-green-tint px-3.5 py-3 text-green">
              <IconShield size={16} />
              <span className="text-[13px]">
                You are verified staff at {user?.memberships[0]?.orgName}. Your request goes to donors right
                away, no document needed.
              </span>
            </div>
          ) : documentName ? (
            <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-tint">
                <IconUpload size={16} />
              </span>
              <span className="flex-1 truncate text-sm font-medium">{documentName}</span>
              <button type="button" className="text-[13px] font-semibold text-brand" onClick={() => setDocumentName(undefined)}>
                Remove
              </button>
            </div>
          ) : (
            <>
              <p className="mt-1 text-xs text-soft">
                Required because you are not posting as verified organization staff. An admin checks it before
                donors are alerted.
              </p>
              <label className="mt-2.5 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-line bg-surface px-4 py-5 text-soft">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-tint text-ink">
                  <IconUpload size={18} />
                </span>
                <span className="text-[13px] font-semibold text-ink">Tap to upload a photo or PDF</span>
                <span className="text-[11px]">Hospital slip, doctor's note or referral</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => setDocumentName(e.target.files?.[0]?.name)}
                />
              </label>
              {errors.document && <p className="mt-1.5 text-xs text-brand">{errors.document}</p>}
            </>
          )}
        </div>

        <button type="submit" className="rounded-2xl bg-brand py-4 font-display text-[15px] font-semibold text-white">
          Send request
        </button>
      </form>
    </main>
  )
}
