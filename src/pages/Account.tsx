import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { IconChevronLeft } from '../components/icons'
import { Note } from '../components/ui/Note'
import { TextField } from '../components/ui/TextField'
import { useAuthStore } from '../stores/authStore'

type Field = 'name' | 'contact' | 'newPassword' | 'currentPassword'
type FieldErrors = Partial<Record<Field, string[]>>

export default function Account() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const updateAccount = useAuthStore((s) => s.updateAccount)

  const [name, setName] = useState(user?.name ?? '')
  const [contact, setContact] = useState(user?.contact ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (!user) return null

  // The backend asks for the current password whenever someone changes how they log in.
  const needsCurrentPassword = contact !== user.contact || newPassword !== ''

  function edit(field: Field, setValue: (value: string) => void, value: string) {
    setValue(value)
    setSaved(false)
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setFieldErrors({})
    setFormError(null)
    setSaved(false)
    try {
      await updateAccount({
        name,
        contact,
        ...(newPassword && { newPassword }),
        ...(needsCurrentPassword && { currentPassword }),
      })
      setContact(useAuthStore.getState().user?.contact ?? contact)
      setNewPassword('')
      setCurrentPassword('')
      setSaved(true)
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields)
      else if (err instanceof ApiError && err.code === 'CONTACT_TAKEN') setFieldErrors({ contact: [err.message] })
      else if (err instanceof ApiError && err.code === 'WRONG_PASSWORD') setFieldErrors({ currentPassword: [err.message] })
      else setFormError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-[18px] px-5 pt-7 pb-10">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="font-display text-lg font-semibold">Account settings</h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Note tone="bad">{formError}</Note>}
        {saved && <Note tone="ok">Your account is updated.</Note>}
        <TextField
          id="name"
          label="Full name"
          autoComplete="name"
          value={name}
          onChange={(e) => edit('name', setName, e.target.value)}
          errors={fieldErrors.name}
        />
        <TextField
          id="contact"
          label="Email or phone"
          autoComplete="username"
          value={contact}
          onChange={(e) => edit('contact', setContact, e.target.value)}
          errors={fieldErrors.contact}
        />
        <TextField
          id="new-password"
          label="New password (optional)"
          type="password"
          placeholder="Leave empty to keep your password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => edit('newPassword', setNewPassword, e.target.value)}
          errors={fieldErrors.newPassword}
        />
        {needsCurrentPassword && (
          <TextField
            id="current-password"
            label="Current password"
            type="password"
            placeholder="Needed to change how you log in"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => edit('currentPassword', setCurrentPassword, e.target.value)}
            errors={fieldErrors.currentPassword}
          />
        )}
        <button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full rounded-[14px] bg-brand p-4 font-display text-[15px] font-semibold text-white disabled:opacity-60"
        >
          {submitting ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </main>
  )
}
