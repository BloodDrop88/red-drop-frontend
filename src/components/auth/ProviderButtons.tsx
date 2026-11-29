import { useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { ApiProvider } from '../../api/types'
import { LABELS, providerEnabled, startProviderLogin } from '../../lib/providerRedirects'
import { Note } from '../ui/Note'

// Continue with Google, Facebook or Telegram, on both Log in and Sign up. Google and Facebook take this tab to their
// page and back to /auth/<provider> (pages/ProviderReturn.tsx). Telegram opens /login/telegram, which logs in through
// the Telegram app (nothing to type), with Telegram's website as a fallback. The backend then decides: new account
// (Choose role), existing one (where the person was heading), or new without a phone or email (Almost done).
// A provider that is not set up has no button.
export function ProviderButtons({ from = '/' }: { from?: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState<ApiProvider | null>(null)
  // A login that failed comes back here with its message.
  const error = (location.state as { providerError?: string } | null)?.providerError ?? null

  if (!providerEnabled.google && !providerEnabled.facebook && !providerEnabled.telegram) return null

  function go(provider: ApiProvider) {
    setLeaving(provider)
    startProviderLogin(provider, from, location.pathname)
  }

  return (
    <div className="flex flex-col gap-3" aria-busy={leaving !== null}>
      <div className="flex items-center gap-3 text-xs font-semibold text-soft">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      {error && !leaving && <Note tone="bad">{error}</Note>}
      {leaving && <Note>Taking you to {LABELS[leaving]}…</Note>}

      {providerEnabled.google && (
        <ProviderButton label="Continue with Google" disabled={leaving !== null} onClick={() => go('google')}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
        </ProviderButton>
      )}

      {providerEnabled.facebook && (
        <ProviderButton label="Continue with Facebook" disabled={leaving !== null} onClick={() => go('facebook')}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="12" fill="#1877F2" />
            <path
              fill="#fff"
              d="M15.12 7.32H16.8V4.5a22 22 0 0 0-2.44-.13c-2.42 0-4.07 1.48-4.07 4.18v2.33H7.56v3.16h2.73V24h3.27v-9.96h2.72l.41-3.16h-3.13V8.86c0-.92.25-1.54 1.56-1.54Z"
            />
          </svg>
        </ProviderButton>
      )}

      {providerEnabled.telegram && (
        <ProviderButton
          label="Continue with Telegram"
          disabled={leaving !== null}
          onClick={() => navigate('/login/telegram', { state: { from, returnTo: location.pathname } })}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="12" fill="#229ED9" />
            <path
              fill="#fff"
              d="M5.5 11.8l11.6-4.5c.54-.2 1.01.13.84.94l-1.98 9.32c-.15.66-.54.82-1.09.51l-3-2.21-1.45 1.4c-.16.16-.3.3-.6.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.38-.12l-6.87 4.33-2.96-.92c-.64-.2-.66-.64.13-.95z"
            />
          </svg>
        </ProviderButton>
      )}
    </div>
  )
}

function ProviderButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="mx-auto flex h-11 w-full max-w-[400px] items-center justify-center gap-2.5 rounded-full border border-line bg-surface text-sm font-semibold text-ink transition hover:bg-neutral-tint active:scale-[0.98] disabled:opacity-60"
    >
      {children}
      {label}
    </button>
  )
}
