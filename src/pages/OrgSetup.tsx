import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Link } from '../lib/links'
import * as authApi from '../api/auth'
import { ApiError } from '../api/client'
import {
  listOrganizations,
  ORGANIZATION_TYPE_LABEL,
  registerOrganization,
  type ApiOrganization,
  type OrganizationType,
} from '../api/organizations'
import { IconBuilding, IconChevronLeft, IconChevronRight, IconPin, IconSearch } from '../components/icons'
import { DocumentPicker } from '../components/ui/DocumentPicker'
import { Note } from '../components/ui/Note'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { StepProgress } from '../components/ui/StepProgress'
import { TextField } from '../components/ui/TextField'
import { useAuthStore } from '../stores/authStore'

type Tab = 'join' | 'register'
type FieldErrors = Record<string, string[] | undefined>

const SEARCH_DELAY_MS = 300

export default function OrgSetup() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [tab, setTab] = useState<Tab>('join')

  if (user?.role === 'admin') return <Navigate to="/" replace />
  // One organization at a time: leave the current one first, from this page.
  if (user?.memberships[0]) return <Navigate to="/profile/organization" replace />

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-[22px] px-5 pt-7 pb-10">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-10 shrink-0 items-center justify-center rounded-full glass text-ink"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="text-lg font-extrabold">Organization</h1>
      </div>

      <StepProgress step={3} label="Profile" />

      <SegmentedControl
        aria-label="Join or register"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'join', label: 'Join existing' },
          { value: 'register', label: 'Register new' },
        ]}
      />

      {tab === 'join' ? <JoinTab onRegister={() => setTab('register')} /> : <RegisterTab />}
    </main>
  )
}

function JoinTab({ onRegister }: { onRegister: () => void }) {
  const [query, setQuery] = useState('')
  const [organizations, setOrganizations] = useState<ApiOrganization[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    const timer = setTimeout(() => {
      listOrganizations(query.trim() || undefined)
        .then((orgs) => {
          if (!current) return
          setOrganizations(orgs)
          setError(null)
        })
        .catch((err) => {
          if (current) setError(err instanceof Error ? err.message : 'Could not load organizations.')
        })
    }, SEARCH_DELAY_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query])

  return (
    <div className="flex flex-col gap-4">
      <label className="relative block">
        <span className="sr-only">Search organizations</span>
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft">
          <IconSearch size={18} />
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search hospitals or blood banks"
          className="h-[46px] w-full rounded-full border border-transparent bg-background transition focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12 focus:outline-none pr-4 pl-11 text-sm placeholder:text-muted"
        />
      </label>

      {error && <Note tone="bad">{error}</Note>}
      {organizations === null && !error && <p className="text-center text-sm text-soft">Loading organizations…</p>}
      {organizations?.length === 0 && (
        <p className="text-center text-sm text-soft">No organization matches that name.</p>
      )}

      <div className="flex flex-col gap-2.5">
        {organizations?.map((org) => (
          <Link
            key={org.id}
            to={`/onboarding/organization/join/${org.id}`}
            className="flex items-center gap-3 rounded-3xl glass p-3.5"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
              <IconBuilding size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{org.name}</span>
              <span className="mt-0.5 block text-xs text-soft">
                {ORGANIZATION_TYPE_LABEL[org.type]}, {org.address}
              </span>
            </span>
            <IconChevronRight size={16} className="shrink-0 text-muted" />
          </Link>
        ))}
      </div>

      <p className="text-center text-[13px] text-soft">
        Do not see your organization?{' '}
        <button type="button" onClick={onRegister} className="font-semibold text-brand">
          Register a new one
        </button>
      </p>
    </div>
  )
}

function RegisterTab() {
  const navigate = useNavigate()
  const applyMe = useAuthStore((s) => s.applyMe)
  const [name, setName] = useState('')
  const [type, setType] = useState<OrganizationType>('hospital')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationNote, setLocationNote] = useState<string | null>(null)
  const [document, setDocument] = useState<File | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function shareLocation() {
    if (!('geolocation' in navigator)) {
      setLocationNote('This browser cannot share a location. Try another browser.')
      return
    }
    setLocating(true)
    setLocationNote(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude })
        setErrors((prev) => ({ ...prev, lat: undefined, lng: undefined }))
        setLocating(false)
      },
      () => {
        setLocationNote('Location was not shared. Allow it in your browser to register the organization.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)
    setSubmitting(true)
    try {
      await registerOrganization({ name, type, address, phone, ...coords }, document ?? undefined)
      // The page redirects to the new membership as soon as /me shows it.
      applyMe(await authApi.getMe())
      navigate('/profile/organization', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields)
      else setFormError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  // A field stops showing its error as soon as it is edited.
  function edit(field: string, setValue: (value: string) => void) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      setValue(event.target.value)
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const locationError = errors.lat ?? errors.lng

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[18px]">
      {formError && <Note tone="bad">{formError}</Note>}

      <TextField
        id="org-name"
        label="Organization name"
        value={name}
        onChange={edit('name', setName)}
        placeholder="e.g. Battambang Provincial Hospital"
        errors={errors.name}
      />

      <div>
        <span className="text-[13px] font-semibold">Type</span>
        <div className="mt-2">
          <SegmentedControl
            aria-label="Type of organization"
            value={type}
            onChange={setType}
            options={[
              { value: 'hospital', label: 'Hospital' },
              { value: 'blood_bank', label: 'Blood bank' },
              { value: 'clinic', label: 'Clinic' },
            ]}
          />
        </div>
        {errors.type && <p className="mt-1.5 text-xs font-medium text-brand">{errors.type[0]}</p>}
      </div>

      <TextField
        id="org-address"
        label="Address"
        value={address}
        onChange={edit('address', setAddress)}
        placeholder="Street, district, city"
        errors={errors.address}
      />

      <TextField
        id="org-phone"
        label="Contact phone"
        type="tel"
        inputMode="tel"
        value={phone}
        onChange={edit('phone', setPhone)}
        placeholder="023 000 000"
        errors={errors.phone}
      />

      <div>
        <span className="text-[13px] font-semibold">Location</span>
        <p className="mt-1 text-xs text-soft">
          Donors are matched by distance from here. Tap this while you are at the organization.
        </p>
        {coords ? (
          <div className="mt-2.5">
            <Note tone="ok">Location saved.</Note>
          </div>
        ) : (
          <button
            type="button"
            onClick={shareLocation}
            disabled={locating}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-3xl glass p-3.5 text-sm font-semibold disabled:opacity-60"
          >
            <IconPin size={18} />
            {locating ? 'Getting your location…' : 'Use my current location'}
          </button>
        )}
        {locationNote && <p className="mt-1.5 text-xs text-soft">{locationNote}</p>}
        {locationError && <p className="mt-1.5 text-xs font-medium text-brand">{locationError[0]}</p>}
      </div>

      <div>
        <span className="text-[13px] font-semibold">Verification document</span>
        <DocumentPicker
          file={document}
          onChange={setDocument}
          onError={(message) => setErrors((prev) => ({ ...prev, document: message ? [message] : undefined }))}
          hint="Registration letter or license. JPG, PNG or PDF, up to 5 MB"
        />
        {errors.document && <p className="mt-1.5 text-xs font-medium text-brand">{errors.document[0]}</p>}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-full bg-brand py-4 text-[15px] font-extrabold text-white disabled:opacity-60"
      >
        {submitting ? 'Submitting…' : 'Submit for verification'}
      </button>
      <p className="-mt-2 text-center text-xs text-soft">
        A platform admin reviews new organizations before they go live.
      </p>
    </form>
  )
}
