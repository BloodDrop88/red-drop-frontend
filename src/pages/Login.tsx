import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Link } from '../lib/links'
import { ApiError } from '../api/client'
import { ProviderButtons } from '../components/auth/ProviderButtons'
import { AuthShell } from '../components/layout/AuthShell'
import { Note } from '../components/ui/Note'
import { TextField } from '../components/ui/TextField'
import { cn } from '../lib/format'
import { useAuthStore } from '../stores/authStore'

type FieldErrors = Partial<Record<'contact' | 'password', string[]>>
type Method = 'phone' | 'email'

const methods: { id: Method; label: string }[] = [
  { id: 'phone', label: 'Phone number' },
  { id: 'email', label: 'Email' },
]

export default function Login() {
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()
  // RequireAuth sends people here with the page they wanted, so we can return them to it.
  // Deleting an account also ends here, with a note.
  const state = useLocation().state as { from?: string; accountDeleted?: boolean } | null
  const from = state?.from ?? '/'

  const [method, setMethod] = useState<Method>('phone')
  const [contact, setContact] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
    <AuthShell title="Log in" subtitle="Good to see you again.">
      <div
        role="tablist"
        aria-label="Log in with"
        className="grid grid-cols-2 gap-1 rounded-2xl bg-background p-[5px]"
      >
        {methods.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={method === m.id}
            onClick={() => {
              setMethod(m.id)
              setContact('')
              setFieldErrors({})
            }}
            className={cn(
              'h-[42px] rounded-xl text-sm font-bold transition',
              method === m.id ? 'bg-surface text-ink shadow-[0_2px_8px_rgb(31_27_27/0.08)]' : 'text-soft',
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {state?.accountDeleted && !formError && <Note tone="ok">Your account was deleted.</Note>}
        {formError && <Note tone="bad">{formError}</Note>}
        <TextField
          id="contact"
          label={method === 'phone' ? 'Phone number' : 'Email'}
          type={method === 'phone' ? 'tel' : 'email'}
          placeholder={method === 'phone' ? '012 345 678' : 'you@example.com'}
          autoComplete="username"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          errors={fieldErrors.contact}
        />
        <div className="relative">
          <TextField
            id="password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            className="pr-14"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            errors={fieldErrors.password}
          />
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((v) => !v)}
            className="absolute top-[30px] right-1 flex size-11 items-center justify-center rounded-xl text-soft"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
              {showPassword && <path d="M3 3l18 18" />}
            </svg>
          </button>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="mt-1 h-14 w-full rounded-full bg-brand text-base font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)] transition hover:-translate-y-px hover:shadow-[0_14px_28px_rgb(184_50_63/0.34)] active:scale-[0.97] disabled:opacity-60"
        >
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <ProviderButtons from={from} />

      <p className="text-center text-sm text-soft">
        New to Red Drop?{' '}
        <Link to="/signup" className="font-extrabold text-brand">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}
