import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import * as authApi from '../api/auth'
import * as telegramApi from '../api/telegram'
import { ApiError } from '../api/client'
import type { ApiProviderResult, ApiTelegramAppLogin } from '../api/types'
import { AuthShell } from '../components/layout/AuthShell'
import { Note } from '../components/ui/Note'
import { Link } from '../lib/links'
import { useGoAfterLogin } from '../lib/providerLogin'
import { startProviderLogin } from '../lib/providerRedirects'
import { useAuthStore } from '../stores/authStore'

type Phase =
  | { kind: 'starting' }
  | { kind: 'waiting'; login: ApiTelegramAppLogin; asked: boolean }
  | { kind: 'declined' }
  | { kind: 'expired' }
  | { kind: 'error'; message: string }

const POLL_MS = 2000

// /login/telegram: Continue with Telegram through the Telegram app, where the person is already logged in, so nothing
// is typed. They open the bot, tap Start, check the code matches and tap Yes; this page notices and logs them in
// (api.md, Log in through the Telegram app). "Log in on the Telegram website" is the fallback for devices without the app.
export default function TelegramAppLogin() {
  const location = useLocation()
  const { from = '/', returnTo = '/login' } = (location.state as { from?: string; returnTo?: string } | null) ?? {}
  const applyProviderResult = useAuthStore((s) => s.applyProviderResult)
  const applyMe = useAuthStore((s) => s.applyMe)
  const goAfterLogin = useGoAfterLogin()
  const [phase, setPhase] = useState<Phase>({ kind: 'starting' })
  const [attempt, setAttempt] = useState(0)

  // A fresh login link for each attempt.
  useEffect(() => {
    let cancelled = false
    authApi
      .startTelegramAppLogin()
      .then((login) => !cancelled && setPhase({ kind: 'waiting', login, asked: false }))
      .catch((err: unknown) => !cancelled && setPhase({ kind: 'error', message: err instanceof Error ? err.message : 'Something went wrong.' }))
    return () => {
      cancelled = true
    }
  }, [attempt])

  // Ask every two seconds whether Yes was tapped in Telegram.
  const login = phase.kind === 'waiting' ? phase.login : null
  useEffect(() => {
    if (!login) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>

    async function check() {
      try {
        const result = await authApi.pollTelegramAppLogin({ loginId: login!.loginId, pollSecret: login!.pollSecret })
        if (stopped) return
        if (result.status === 'approved') {
          stopped = true
          const { telegramLinkTicket, ...providerResult } = result
          const outcome = await applyProviderResult(providerResult as ApiProviderResult)
          // A new account made with the shared phone number skips Almost done, so its alerts are linked here.
          if (outcome.kind === 'signedIn' && outcome.isNew) {
            await telegramApi
              .linkFromLogin({ ticket: telegramLinkTicket })
              .then(applyMe)
              .catch(() => undefined)
          }
          goAfterLogin(outcome, 'telegram', from, { ticket: telegramLinkTicket })
          return
        }
        if (result.status === 'declined' || result.status === 'expired') {
          setPhase({ kind: result.status })
          return
        }
        setPhase((p) => (p.kind === 'waiting' && p.login === login ? { ...p, asked: result.status === 'asked' } : p))
      } catch (err) {
        if (stopped) return
        // A lost connection is retried; an answer that the login is gone is not.
        if (err instanceof ApiError && err.status !== 0) {
          setPhase({ kind: 'error', message: err.message })
          return
        }
      }
      timer = setTimeout(check, POLL_MS)
    }

    timer = setTimeout(check, POLL_MS)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [login, from, applyProviderResult, applyMe, goAfterLogin])

  function tryAgain() {
    setPhase({ kind: 'starting' })
    setAttempt((a) => a + 1)
  }

  const retryButton = (
    <button
      type="button"
      onClick={tryAgain}
      className="h-14 w-full rounded-full bg-brand text-base font-extrabold text-white transition active:scale-[0.97]"
    >
      Try again
    </button>
  )

  return (
    <AuthShell title="Log in with Telegram" subtitle="Use the Telegram app you are already logged in to. Nothing to type.">
      {phase.kind === 'starting' && <Note>Getting your login link…</Note>}

      {phase.kind === 'waiting' && (
        <>
          <div className="flex flex-col items-center gap-1 rounded-[22px] bg-background p-5 text-center">
            <span className="text-[13px] font-bold text-soft">Your code</span>
            <span className="text-[44px] leading-none font-extrabold tracking-[0.2em] text-ink" aria-label={`Code ${phase.login.code}`}>
              {phase.login.code}
            </span>
            <span className="text-[13px] text-soft">Telegram shows the same code.</span>
          </div>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[14px] text-label">
            <li>
              Tap <strong>Open Telegram</strong>, then <strong>Start</strong>.
            </li>
            <li>
              Check the code is <strong>{phase.login.code}</strong>, then tap <strong>Yes, log me in</strong>. New to Red
              Drop? Tap <strong>Share my phone number</strong> and there is nothing else to fill in.
            </li>
            <li>Come back here. It continues by itself.</li>
          </ol>
          {/* A real link the person taps: browsers block windows opened after a network call. */}
          <a
            href={phase.login.deepLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#229ED9] text-base font-extrabold text-white shadow-[0_10px_24px_rgb(34_158_217/0.28)] transition active:scale-[0.97]"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#fff"
                d="M5.5 11.8l11.6-4.5c.54-.2 1.01.13.84.94l-1.98 9.32c-.15.66-.54.82-1.09.51l-3-2.21-1.45 1.4c-.16.16-.3.3-.6.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.38-.12l-6.87 4.33-2.96-.92c-.64-.2-.66-.64.13-.95z"
              />
            </svg>
            Open Telegram
          </a>
          <Note>{phase.asked ? 'Telegram is asking you now. Answer there.' : 'Waiting for you in Telegram…'}</Note>
        </>
      )}

      {phase.kind === 'declined' && (
        <>
          <Note tone="bad">You tapped No in Telegram, so nothing happened.</Note>
          {retryButton}
        </>
      )}
      {phase.kind === 'expired' && (
        <>
          <Note tone="warn">This login link has expired.</Note>
          {retryButton}
        </>
      )}
      {phase.kind === 'error' && (
        <>
          <Note tone="bad">{phase.message}</Note>
          {retryButton}
        </>
      )}

      <p className="text-center text-[13px] text-soft">
        No Telegram app on this device?{' '}
        <button type="button" onClick={() => startProviderLogin('telegram', from, returnTo)} className="font-bold text-brand">
          Log in on the Telegram website
        </button>
      </p>
      <p className="text-center text-sm text-soft">
        <Link to={returnTo} state={{ from }} className="font-extrabold text-brand">
          Back
        </Link>
      </p>
    </AuthShell>
  )
}
