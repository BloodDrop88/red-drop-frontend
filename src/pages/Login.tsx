import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { AuthShell } from '../components/layout/AuthShell'
import { Note } from '../components/ui/Note'
import { TextField } from '../components/ui/TextField'
import { useAuthStore } from '../stores/authStore'

type FieldErrors = Partial<Record<'contact' | 'password', string[]>>

export default function Login() {
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()
  // RequireAuth sends people here with the page they wanted, so we can return them to it.
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'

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
      await login({ contact, password })
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields)
      else setFormError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell subtitle="Log in to your account">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Note tone="bad">{formError}</Note>}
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
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          errors={fieldErrors.password}
        />
        <button
          type="submit"
          disabled={submitting}
          className="mt-3 w-full rounded-[14px] bg-brand p-4 font-display text-[15px] font-semibold text-white disabled:opacity-60"
        >
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="text-center text-[13px] text-soft">
        New to Red Drop?{' '}
        <Link to="/signup" className="font-semibold text-brand">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}