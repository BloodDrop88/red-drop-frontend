import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Link } from '../lib/links'
import { ApiError } from '../api/client'
import type { FinishSignupState } from '../lib/providerLogin'
import { AuthShell } from '../components/layout/AuthShell'
import { Note } from '../components/ui/Note'
import { StepProgress } from '../components/ui/StepProgress'
import { TextField } from '../components/ui/TextField'
import { useAuthStore } from '../stores/authStore'

type FieldErrors = Partial<Record<'name' | 'contact', string[]>>

const LABELS = { google: 'Google', facebook: 'Facebook', telegram: 'Telegram' }

// After Continue with Telegram (or Facebook without an email): the provider gave a name but no way to reach the
// person, so they add an email or phone. The name comes from the provider and can be corrected here or later.
export default function FinishSignup() {
  const state = useLocation().state as FinishSignupState | null
  const navigate = useNavigate()
  const completeProviderSignup = useAuthStore((s) => s.completeProviderSignup)

  const [name, setName] = useState(state?.name ?? '')
  const [contact, setContact] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<{ message: string; restart: boolean } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Opened directly or after a reload: there is nothing to finish.
  if (!state?.signupToken) return <Navigate to="/signup" replace />
  const provider = LABELS[state.provider]

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!state) return
    setSubmitting(true)
    setFieldErrors({})
    setFormError(null)
    try {
      const { isNew } = await completeProviderSignup({ signupToken: state.signupToken, name, contact }, state.telegram)
      navigate(isNew ? '/onboarding/role' : state.from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields)
      else if (err instanceof ApiError && err.code === 'CONTACT_TAKEN') {
        setFieldErrors({
          contact: [`This email or phone already has an account. Log in with your password, or use another one.`],
        })
      } else if (err instanceof ApiError && (err.code === 'SIGNUP_EXPIRED' || err.code === 'SIGNUP_INVALID')) {
        setFormError({ message: err.message, restart: true })
      } else setFormError({ message: err instanceof Error ? err.message : 'Something went wrong.', restart: false })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Almost done"
      subtitle={`You are signing up with ${provider}. Add an email or phone so hospitals and admins can reach you.`}
      panelTitle="Be someone's hero."
      panelText="Create an account to get alerts for your blood type and ask for blood when you need it."
    >
      <StepProgress step={1} label="Account" />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && (
          <Note tone="bad">
            {formError.message}{' '}
            {formError.restart && (
              <Link to="/signup" className="font-extrabold underline">
                Back to sign up
              </Link>
            )}
          </Note>
        )}
        <TextField
          id="name"
          label="Full name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          errors={fieldErrors.name}
        />
        <TextField
          id="contact"
          label="Email or phone"
          placeholder="sophea@email.com or 012 345 678"
          autoComplete="username"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          errors={fieldErrors.contact}
        />
        <p className="-mt-1 text-[13px] text-soft">
          You keep logging in with {provider}. You can change your name or set a password later in Account settings.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="mt-1 h-14 w-full rounded-full bg-brand text-base font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)] transition hover:-translate-y-px active:scale-[0.97] disabled:opacity-60"
        >
          {submitting ? 'Creating account…' : 'Continue'}
        </button>
      </form>

      <p className="text-center text-sm text-soft">
        Already have an account?{' '}
        <Link to="/login" className="font-extrabold text-brand">
          Log in
        </Link>
      </p>
    </AuthShell>
  )
}
