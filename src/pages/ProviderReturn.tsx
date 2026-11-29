import { useEffect, useRef } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import type { ApiProvider } from '../api/types'
import { AuthShell } from '../components/layout/AuthShell'
import { Note } from '../components/ui/Note'
import { useProviderFinish } from '../lib/providerLogin'
import { LABELS, readProviderReturn } from '../lib/providerRedirects'

const PROVIDERS: ApiProvider[] = ['google', 'facebook', 'telegram']

// /auth/google, /auth/facebook, /auth/telegram: the provider sends the person back here after Continue with …
// The proof is checked by the backend; on an error or Cancel they go back to Log in or Sign up, where the message
// shows. Every navigation from here replaces this page, so the token never stays in the history.
export default function ProviderReturn() {
  const { provider } = useParams()
  const known = PROVIDERS.includes(provider as ApiProvider)
  const navigate = useNavigate()
  const finishLogin = useProviderFinish()
  const started = useRef(false)

  useEffect(() => {
    // Development mode runs effects twice; the proof can be used only once.
    if (!known || started.current) return
    started.current = true

    const name = provider as ApiProvider
    const result = readProviderReturn(name)
    const goBack = (providerError?: string) => {
      void navigate(result.returnTo, { replace: true, state: { from: result.from, providerError } })
    }

    if (result.kind === 'cancelled') goBack()
    else if (result.kind === 'failed') goBack(result.message)
    else {
      finishLogin(name, result.credential, result.from).catch((err: unknown) =>
        goBack(err instanceof Error ? err.message : 'Something went wrong.'),
      )
    }
  }, [known, provider, finishLogin, navigate])

  if (!known) return <Navigate to="/login" replace />

  return (
    <AuthShell title="Logging you in" subtitle={`Checking your ${LABELS[provider as ApiProvider]} account.`}>
      <Note>One moment…</Note>
    </AuthShell>
  )
}
