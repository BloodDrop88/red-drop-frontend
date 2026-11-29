import type { ApiProvider, TelegramLoginData } from '../api/types'

// Continue with Google, Facebook or Telegram all work the same way: this tab goes to the provider's own page
// ("Choose an account", "Continue as …", "Accept") and comes back to /auth/<provider> with proof of who the person
// is, which the backend then checks with the provider. No provider script runs on Red Drop's pages.
//   Google:   OpenID Connect, response_type=id_token; comes back with #id_token=…&state=…
//   Facebook: Meta's manual login flow, response_type=token, name only; comes back with #access_token=…&state=…
//   Telegram: Telegram's login page; comes back with #tgAuthResult=<the signed login data, base64 JSON>
// Each return address must be registered with the provider: Google (Authorized redirect URIs), Meta (Valid OAuth
// Redirect URIs). Telegram only accepts the domain set with /setdomain in @BotFather.
// A provider whose id is missing from .env.local (or the Cloudflare Pages settings) has no button.
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
const FACEBOOK_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID as string | undefined
const FACEBOOK_API_VERSION = (import.meta.env.VITE_FACEBOOK_API_VERSION as string | undefined) || 'v26.0'
// The digits before the colon in the bot token. Public on its own: it is the bot's Telegram user id.
const TELEGRAM_BOT_ID = import.meta.env.VITE_TELEGRAM_BOT_ID as string | undefined

export const providerEnabled: Record<ApiProvider, boolean> = {
  google: Boolean(GOOGLE_CLIENT_ID),
  facebook: Boolean(FACEBOOK_APP_ID),
  telegram: Boolean(TELEGRAM_BOT_ID),
}

// What this tab remembers while it is away at the provider. `state` (and Google's `nonce`) must come back unchanged,
// so proof sent to us through someone else's link is refused.
interface Pending {
  provider: ApiProvider
  state: string
  nonce: string
  // Where to go after logging in, and the page (Log in or Sign up) to come back to on an error.
  from: string
  returnTo: string
  startedAt: number
}

const PENDING_KEY = 'reddrop.providerLogin'
// Long enough to type a phone number and confirm it in Telegram.
const PENDING_MAX_AGE_MS = 15 * 60 * 1000

export function returnAddress(provider: ApiProvider) {
  return `${window.location.origin}/auth/${provider}`
}

function providerUrl(pending: Pending) {
  const back = returnAddress(pending.provider)
  if (pending.provider === 'google') {
    return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID!,
      redirect_uri: back,
      response_type: 'id_token',
      scope: 'openid email profile',
      state: pending.state,
      nonce: pending.nonce,
    })}`
  }
  if (pending.provider === 'facebook') {
    // Name and profile only. Asking for the email needs Meta's App Review; people add a phone or email on
    // Almost done instead, like Telegram users.
    return `https://www.facebook.com/${FACEBOOK_API_VERSION}/dialog/oauth?${new URLSearchParams({
      client_id: FACEBOOK_APP_ID!,
      redirect_uri: back,
      state: pending.state,
      response_type: 'token',
      scope: 'public_profile',
    })}`
  }
  // "write" lets the bot send alerts without the user pressing Start.
  return `https://oauth.telegram.org/auth?${new URLSearchParams({
    bot_id: TELEGRAM_BOT_ID!,
    origin: window.location.origin,
    request_access: 'write',
    return_to: back,
  })}`
}

export function startProviderLogin(provider: ApiProvider, from: string, returnTo: string) {
  const pending: Pending = {
    provider,
    state: crypto.randomUUID(),
    nonce: crypto.randomUUID(),
    from,
    returnTo,
    startedAt: Date.now(),
  }
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  } catch {
    // Storage blocked: the return page will say the login could not be checked.
  }
  window.location.assign(providerUrl(pending))
}

export type ProviderReturn =
  | { kind: 'credential'; credential: string | TelegramLoginData; from: string; returnTo: string }
  | { kind: 'cancelled'; from: string; returnTo: string }
  | { kind: 'failed'; message: string; from: string; returnTo: string }

function decodeBase64Json(value: string): unknown {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  // Names can be Khmer, so the bytes are read as UTF-8.
  return JSON.parse(new TextDecoder().decode(bytes))
}

// The `nonce` Google put inside the ID token. The backend checks the token's signature; this checks it was made for
// the login this tab started.
function googleNonce(idToken: string) {
  try {
    return (decodeBase64Json(idToken.split('.')[1] ?? '') as { nonce?: string }).nonce ?? null
  } catch {
    return null
  }
}

// Reads what the provider sent back to /auth/<provider>. The pending login is used once and removed.
export function readProviderReturn(provider: ApiProvider): ProviderReturn {
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  const get = (key: string) => hash.get(key) ?? query.get(key)

  let pending: Pending | null
  try {
    pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null')
    sessionStorage.removeItem(PENDING_KEY)
  } catch {
    pending = null
  }
  const where = { from: pending?.from ?? '/', returnTo: pending?.returnTo ?? '/login' }
  const unchecked = { kind: 'failed' as const, message: `This ${LABELS[provider]} login could not be checked. Try again.`, ...where }
  const fresh = pending && pending.provider === provider && Date.now() - pending.startedAt < PENDING_MAX_AGE_MS

  if (provider === 'telegram') {
    const result = get('tgAuthResult')
    // Telegram sends "false" when the person declines.
    if (result === 'false') return { kind: 'cancelled', ...where }
    if (!result || !fresh) return unchecked
    try {
      return { kind: 'credential', credential: decodeBase64Json(result) as TelegramLoginData, ...where }
    } catch {
      return unchecked
    }
  }

  if (get('error')) {
    // Pressing Cancel on Google or Facebook is not an error worth a message.
    if (get('error') === 'access_denied' || get('error_reason') === 'user_denied') return { kind: 'cancelled', ...where }
    return { kind: 'failed', message: `${LABELS[provider]} could not log you in. Try again.`, ...where }
  }
  if (!fresh || get('state') !== pending!.state) return unchecked

  if (provider === 'google') {
    const idToken = get('id_token')
    if (!idToken || googleNonce(idToken) !== pending!.nonce) return unchecked
    return { kind: 'credential', credential: idToken, ...where }
  }
  const accessToken = get('access_token')
  if (!accessToken) return unchecked
  return { kind: 'credential', credential: accessToken, ...where }
}

export const LABELS: Record<ApiProvider, string> = { google: 'Google', facebook: 'Facebook', telegram: 'Telegram' }
