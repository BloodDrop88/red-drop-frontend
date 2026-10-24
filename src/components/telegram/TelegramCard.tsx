import { useEffect, useState } from 'react'
import * as authApi from '../../api/auth'
import { createLinkToken, unlinkTelegram } from '../../api/telegram'
import { useAuthStore } from '../../stores/authStore'
import { IconSend } from '../icons'
import { Note } from '../ui/Note'

// How often, and for how long, to check whether the user has tapped Start in Telegram.
const CHECK_EVERY_MS = 3000
const STOP_CHECKING_AFTER_MS = 5 * 60 * 1000

// Connect or disconnect Telegram alerts. The website never talks to Telegram:
// it gets a one-time link from the backend, and the bot finishes the linking.
export function TelegramCard() {
  const telegram = useAuthStore((s) => s.user?.telegram)
  const applyMe = useAuthStore((s) => s.applyMe)
  const [deepLink, setDeepLink] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const linked = !!telegram?.linked

  // While a link is out, keep checking /me so the card switches to Connected on its own.
  useEffect(() => {
    if (!deepLink || linked) return
    const refresh = () => {
      authApi.getMe().then(applyMe).catch(() => {})
    }
    const interval = setInterval(refresh, CHECK_EVERY_MS)
    const timeout = setTimeout(() => clearInterval(interval), STOP_CHECKING_AFTER_MS)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
      window.removeEventListener('focus', refresh)
    }
  }, [deepLink, linked, applyMe])

  async function getLink() {
    setBusy(true)
    setError(null)
    try {
      setDeepLink((await createLinkToken()).deepLink)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create a Telegram link.')
    } finally {
      setBusy(false)
    }
  }

  async function disconnect() {
    setBusy(true)
    setError(null)
    try {
      await unlinkTelegram()
      applyMe(await authApi.getMe())
      setDeepLink(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not disconnect Telegram.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
          <IconSend size={20} />
        </span>
        <div className="flex-1">
          <div className="text-sm font-semibold">Telegram notifications</div>
          <div className="mt-0.5 text-xs text-soft">Get notified for urgent matches</div>
        </div>
      </div>

      {error && <Note tone="bad">{error}</Note>}

      {linked ? (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-green-tint px-3 py-2.5">
          <span className="text-[13px] font-semibold text-green">
            Connected{telegram?.username ? ` as @${telegram.username}` : ''}
          </span>
          <button type="button" onClick={disconnect} disabled={busy} className="text-xs font-semibold text-soft">
            Disconnect
          </button>
        </div>
      ) : deepLink ? (
        <>
          <a
            href={deepLink}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-brand px-3 py-2.5 text-center text-[13px] font-semibold text-white"
          >
            Open Telegram
          </a>
          <p className="text-xs text-soft">
            Tap Start in Telegram, then come back here. This page updates by itself. The link works for 15 minutes.
          </p>
        </>
      ) : (
        <button
          type="button"
          onClick={getLink}
          disabled={busy}
          className="rounded-xl bg-brand px-3 py-2.5 text-[13px] font-semibold text-white disabled:opacity-60"
        >
          {busy ? 'Getting your link…' : 'Connect Telegram'}
        </button>
      )}
    </div>
  )
}
