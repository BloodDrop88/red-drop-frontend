import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Link } from '../lib/links'
import { ApiError } from '../api/client'
import { ProviderButtons } from '../components/auth/ProviderButtons'
import { AuthShell } from '../components/layout/AuthShell'
import { Note } from '../components/ui/Note'
import { StepProgress } from '../components/ui/StepProgress'
import { TextField } from '../components/ui/TextField'
import { useAuthStore } from '../stores/authStore'

type FieldErrors = Partial<Record<'name' | 'contact' | 'password', string[]>>

export default function Signup() {
  const signup = useAuthStore((s) => s.signup)
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setFieldErrors({})
    setFormError(null)
    try {
      await signup({ name, contact, password })
      navigate('/onboarding/role', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields)
      else if (err instanceof ApiError && err.code === 'CONTACT_TAKEN') setFieldErrors({ contact: [err.message] })
      else setFormError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="Join Red Drop and help someone today."
      panelTitle="Be someone's hero."
      panelText="Create an account to get alerts for your blood type and ask for blood when you need it."
    >
      <StepProgress step={1} label="Account" />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Note tone="bad">{formError}</Note>}
        <TextField
          id="name"
          label="Full name"
          placeholder="Sophea Chan"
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
        <TextField
          id="password"
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          errors={fieldErrors.password}
        />
        <button
          type="submit"
          disabled={submitting}
          className="mt-1 h-14 w-full rounded-full bg-brand text-base font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)] transition hover:-translate-y-px active:scale-[0.97] disabled:opacity-60"
        >
          {submitting ? 'Creating account…' : 'Continue'}
        </button>
      </form>

      <ProviderButtons />

      <p className="text-center text-sm text-soft">
        Already have an account?{' '}
        <Link to="/login" className="font-extrabold text-brand">
          Log in
        </Link>
      </p>
    </AuthShell>
  )
}