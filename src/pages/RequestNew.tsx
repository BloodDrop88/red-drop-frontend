import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { listOrganizations, type ApiOrganization } from '../api/organizations'
import { BloodTypeChips } from '../components/ui/BloodTypeChips'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { Stepper } from '../components/ui/Stepper'
import { Card } from '../components/ui/Card'
import { Note } from '../components/ui/Note'
import { IconChevronLeft, IconPin, IconShield, IconUpload } from '../components/icons'
import { isVerifiedOrgStaff, useAuthStore } from '../stores/authStore'
import { useRequestStore } from '../stores/requestStore'
import type { BloodType, Urgency } from '../types'

type Errors = Partial<Record<'bloodType' | 'urgency' | 'unitsNeeded' | 'hospitalId' | 'notes' | 'document', string>>

// frontend-guide.md: jpg, png or pdf, up to 5 MB. The backend checks again, from the file's contents.
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024
const DOCUMENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf']

export default function RequestNew() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const createRequest = useRequestStore((s) => s.createRequest)
  const staff = isVerifiedOrgStaff(user)

  const [bloodType, setBloodType] = useState<BloodType | null>(null)
  const [urgency, setUrgency] = useState<Urgency>('urgent')
  const [units, setUnits] = useState(2)
  const [hospitalId, setHospitalId] = useState('')
  const [hospitals, setHospitals] = useState<ApiOrganization[]>([])
  const [notes, setNotes] = useState('')
  const [document, setDocument] = useState<File | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Staff always post for their own organization, so only everyone else needs the list.
  useEffect(() => {
    if (staff) return
    listOrganizations()
      .then((orgs) => setHospitals(orgs.filter((o) => o.type !== 'blood_bank')))
      .catch(() => setFormError('Could not load the hospital list. Refresh the page to try again.'))
  }, [staff])

  // Admins verify requests, they don't post them. Checked after the hooks
  // above so the hook order stays stable if the persona switches while this
  // component is mounted.
  if (user?.role === 'admin') return <Navigate to="/" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) return

    const nextErrors: Errors = {}
    if (!bloodType) nextErrors.bloodType = 'Choose the blood type needed.'
    if (!staff && !hospitalId) nextErrors.hospitalId = 'Choose a hospital from the list.'
    if (!staff && !document) nextErrors.document = 'Attach a hospital document to continue.'
    setErrors(nextErrors)
    setFormError(null)
    if (!bloodType || Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const request = await createRequest(
        {
          bloodType,
          urgency,
          unitsNeeded: units,
          hospitalId: staff ? undefined : hospitalId,
          notes: notes.trim() || undefined,
        },
        staff ? undefined : (document ?? undefined),
      )
      navigate(`/requests/${request.id}`)
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([field, messages]) => [field, messages[0]])))
      } else {
        setFormError(err instanceof Error ? err.message : 'Something went wrong.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[480px] sm:max-w-[600px] flex-1 flex-col gap-[22px] px-5 pt-7 pb-10">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="font-display text-lg font-semibold">Request blood</h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[22px]">
        {formError && <Note tone="bad">{formError}</Note>}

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
          {errors.urgency && <p className="mt-1.5 text-xs text-brand">{errors.urgency}</p>}
        </div>

        <Card className="flex items-center justify-between px-4 py-3">
          <span className="text-sm font-semibold">Units needed</span>
          <Stepper value={units} onChange={setUnits} label="units" />
        </Card>
        {errors.unitsNeeded && <p className="-mt-4 text-xs text-brand">{errors.unitsNeeded}</p>}

        {staff ? (
          <div className="flex flex-col gap-2.5">
            <span className="text-[13px] font-semibold">Hospital</span>
            <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-3.5 text-sm">
              <IconPin size={18} className="text-soft" />
              {user?.memberships[0]?.orgName}
            </div>
          </div>
        ) : (
          <label className="flex flex-col gap-2.5">
            <span className="text-[13px] font-semibold">Hospital</span>
            <span className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft">
                <IconPin size={18} />
              </span>
              <select
                value={hospitalId}
                onChange={(e) => setHospitalId(e.target.value)}
                className="w-full appearance-none rounded-2xl border border-line bg-surface py-3.5 pr-3.5 pl-10.5 text-sm"
              >
                <option value="">Choose a hospital</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </span>
            {errors.hospitalId && <p className="text-xs text-brand">{errors.hospitalId}</p>}
          </label>
        )}

        <label className="flex flex-col gap-2.5">
          <span className="text-[13px] font-semibold">Additional notes (optional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. needed before surgery tomorrow morning"
            className="h-16 resize-none rounded-2xl border border-line bg-surface p-3.5 text-sm"
          />
          {errors.notes && <p className="text-xs text-brand">{errors.notes}</p>}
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
          ) : document ? (
            <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-tint">
                <IconUpload size={16} />
              </span>
              <span className="flex-1 truncate text-sm font-medium">{document.name}</span>
              <button type="button" className="text-[13px] font-semibold text-brand" onClick={() => setDocument(null)}>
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
                <span className="text-[11px]">Hospital slip, doctor's note or referral. JPG, PNG or PDF, up to 5 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null
                    e.target.value = ''
                    if (!file) return
                    if (!DOCUMENT_TYPES.includes(file.type)) {
                      setErrors((prev) => ({ ...prev, document: 'Attach a photo (JPG or PNG) or a PDF.' }))
                    } else if (file.size > MAX_DOCUMENT_BYTES) {
                      setErrors((prev) => ({ ...prev, document: 'The file must be 5 MB or smaller.' }))
                    } else {
                      setErrors((prev) => ({ ...prev, document: undefined }))
                      setDocument(file)
                    }
                  }}
                />
              </label>
            </>
          )}
          {errors.document && <p className="mt-1.5 text-xs text-brand">{errors.document}</p>}
        </div>

        {/* Stays in reach on a phone while the form scrolls. */}
        <div className="sticky bottom-0 -mx-5 bg-linear-to-t from-background from-70% to-transparent px-5 pt-3 pb-3 sm:static sm:mx-0 sm:bg-none sm:p-0">
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-brand py-4 font-display text-[15px] font-semibold text-white disabled:opacity-60"
          >
            {submitting ? 'Sending…' : 'Send request'}
          </button>
        </div>
      </form>
    </main>
  )
}
