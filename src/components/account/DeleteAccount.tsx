import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { useAuthStore } from '../../stores/authStore'
import { Note } from '../ui/Note'
import { TextField } from '../ui/TextField'

const CONFIRM_WORD = 'DELETE'

// The end of Account settings. Deleting asks for the password when the account has one (Google, Facebook and
// Telegram accounts have none) and for DELETE typed out, then the backend ends everything under way and removes the
// person (api.md, DELETE /me). Platform admins do not see it: the backend refuses them.
export function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const navigate = useNavigate()
  const deleteAccount = useAuthStore((s) => s.deleteAccount)
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (confirmText.trim() !== CONFIRM_WORD) return
    setDeleting(true)
    setError(null)
    setPasswordError(null)
    try {
      await deleteAccount(hasPassword ? password : undefined)
      navigate('/login', { replace: true, state: { accountDeleted: true } })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'WRONG_PASSWORD') setPasswordError(err.message)
      else setError(err instanceof Error ? err.message : 'Something went wrong.')
      setDeleting(false)
    }
  }

  return (
    <section aria-labelledby="delete-account-title" className="mt-2 flex flex-col gap-3 rounded-[22px] border border-brand/25 p-4">
      <h2 id="delete-account-title" className="text-[15px] font-extrabold text-brand-dark dark:text-brand-deep">
        Delete account
      </h2>

      {!open ? (
        <>
          <p className="text-[13px] text-soft">Remove your account and your personal data from Red Drop.</p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="w-full rounded-full border border-brand p-3.5 text-[15px] font-extrabold text-brand transition hover:bg-brand-tint"
          >
            Delete my account
          </button>
        </>
      ) : (
        <form onSubmit={handleDelete} noValidate className="flex flex-col gap-3">
          <Note tone="warn">This cannot be undone.</Note>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[13px] text-label">
            <li>Your name, email or phone, password and donor profile are deleted, and Telegram alerts stop.</li>
            <li>Requests you posted that are still open are cancelled, and donors on the way are told.</li>
            <li>If you were going to donate for a request, you are taken off it.</li>
            <li>You leave your organization.</li>
            <li>Hospitals keep the donations they confirmed, without your name.</li>
          </ul>
          {error && <Note tone="bad">{error}</Note>}
          {hasPassword && (
            <TextField
              id="delete-password"
              label="Your password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setPasswordError(null)
              }}
              errors={passwordError ? [passwordError] : undefined}
            />
          )}
          <TextField
            id="delete-confirm"
            label={`Type ${CONFIRM_WORD} to confirm`}
            autoComplete="off"
            autoCapitalize="characters"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
          />
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setPassword('')
                setConfirmText('')
                setError(null)
                setPasswordError(null)
              }}
              className="flex-1 rounded-full bg-neutral-tint p-3.5 text-[15px] font-extrabold text-ink"
            >
              Keep my account
            </button>
            <button
              type="submit"
              disabled={deleting || confirmText.trim() !== CONFIRM_WORD || (hasPassword && password === '')}
              className="flex-1 rounded-full bg-brand p-3.5 text-[15px] font-extrabold text-white disabled:opacity-50"
            >
              {deleting ? 'Deleting…' : 'Delete my account'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
