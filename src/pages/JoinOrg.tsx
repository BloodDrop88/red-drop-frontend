import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getOrganization, ORGANIZATION_TYPE_LABEL, requestToJoin, type ApiOrganization } from '../api/organizations'
import { IconBuilding, IconChevronLeft } from '../components/icons'
import { Note } from '../components/ui/Note'
import { TextField } from '../components/ui/TextField'
import { useAuthStore } from '../stores/authStore'

export default function JoinOrg() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const applyMe = useAuthStore((s) => s.applyMe)
  const [organization, setOrganization] = useState<ApiOrganization | null>(null)
  const [phone, setPhone] = useState('')
  const [staffId, setStaffId] = useState('')
  const [title, setTitle] = useState('')
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!id) return
    getOrganization(id)
      .then(setOrganization)
      .catch((err) => setFormError(err instanceof Error ? err.message : 'Could not load this organization.'))
  }, [id])

  if (user?.role === 'admin') return <Navigate to="/" replace />
  if (user?.memberships[0]) return <Navigate to="/profile/organization" replace />

  // A field stops showing its error as soon as it is edited.
  function edit(field: string, setValue: (value: string) => void) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      setValue(event.target.value)
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id) return
    setErrors({})
    setFormError(null)
    setSubmitting(true)
    try {
      applyMe(await requestToJoin(id, { phone, title, staffId: staffId.trim() || undefined }))
      navigate('/profile/organization', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields)
      else setFormError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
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
        <h1 className="font-display text-lg font-semibold">Join organization</h1>
      </div>

      {formError && <Note tone="bad">{formError}</Note>}

      {organization && (
        <>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
              <IconBuilding size={20} />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold">Requesting to join</div>
              <div className="mt-0.5 text-xs text-soft">
                {organization.name}, {ORGANIZATION_TYPE_LABEL[organization.type]}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[18px]">
            <TextField id="join-name" label="Full name" value={user?.name ?? ''} readOnly className="text-soft" />
            <TextField
              id="join-phone"
              label="Phone number"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={edit('phone', setPhone)}
              placeholder="012 345 678"
              errors={errors.phone}
            />
            <TextField
              id="join-staff-id"
              label="Staff or employee ID (optional)"
              value={staffId}
              onChange={edit('staffId', setStaffId)}
              placeholder="e.g. ST-2045"
              errors={errors.staffId}
            />
            <TextField
              id="join-title"
              label="Role or position"
              value={title}
              onChange={edit('title', setTitle)}
              placeholder="e.g. Nurse, Lab technician"
              errors={errors.title}
            />
            <p className="text-xs text-soft">
              The admin of {organization.name} reviews this request before approving it. Your phone number lets them
              call to confirm.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-brand py-4 font-display text-[15px] font-semibold text-white disabled:opacity-60"
            >
              {submitting ? 'Sending…' : 'Send request'}
            </button>
          </form>
        </>
      )}
    </main>
  )
}
