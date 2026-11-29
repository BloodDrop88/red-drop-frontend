import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ApiProvider, TelegramLinkProof, TelegramLoginData } from '../api/types'
import { useAuthStore, type ProviderOutcome } from '../stores/authStore'

// The state the contact step (/signup/finish) reads.
export interface FinishSignupState {
  signupToken: string
  name: string
  provider: ApiProvider
  // For a new Telegram account: proof to link its chat for alerts straight after signing up.
  telegram?: TelegramLinkProof
  from: string
}

// Where to go once logged in: Choose role (new account), the contact step (new account without an email or phone),
// or the page they were heading to.
export function useGoAfterLogin() {
  const navigate = useNavigate()
  return useCallback(
    (outcome: ProviderOutcome, provider: ApiProvider, from: string, telegram?: TelegramLinkProof) => {
      if (outcome.kind === 'needsContact') {
        const state: FinishSignupState = { signupToken: outcome.signupToken, name: outcome.name, provider, telegram, from }
        navigate('/signup/finish', { replace: true, state })
      } else {
        navigate(outcome.isNew ? '/onboarding/role' : from, { replace: true })
      }
    },
    [navigate],
  )
}

// After a provider confirmed who someone is: log in, then go on. Errors are thrown for the caller to show.
export function useProviderFinish() {
  const loginWithProvider = useAuthStore((s) => s.loginWithProvider)
  const goAfterLogin = useGoAfterLogin()

  return useCallback(
    async (provider: ApiProvider, credential: string | TelegramLoginData, from: string) => {
      const outcome = await loginWithProvider(provider, credential)
      goAfterLogin(outcome, provider, from, provider === 'telegram' ? (credential as TelegramLoginData) : undefined)
    },
    [loginWithProvider, goAfterLogin],
  )
}
