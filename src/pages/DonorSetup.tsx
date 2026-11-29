import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import * as donorApi from '../api/donor'
import { ApiError } from '../api/client'
import { IconChevronLeft, IconPin } from '../components/icons'
import { TelegramCard } from '../components/telegram/TelegramCard'
import { BloodTypeChips } from '../components/ui/BloodTypeChips'
import { Note } from '../components/ui/Note'
import { StepProgress } from '../components/ui/StepProgress'
import { TextField } from '../components/ui/TextField'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import type { BloodType } from '../types'
import { getCurrentLocation, type Coords } from '../lib/location'

type FieldErrors = Partial<Record<'bloodType' | 'age' | 'weightKg' | 'lat' | 'locationLabel', string[]>>

// Empty means "not given"; anything else must be a whole number.
function parseWholeNumber(value: string): number | null | 'invalid' {
  if (value.trim() === '') return null
  const n = Number(value)
  return Number.isInteger(n) ? n : 'invalid'
}

export default function DonorSetup({ editing = false }: { editing?: boolean }) {
  const navigate = useNavigate()
  const applyMe = useAuthStore((s) => s.applyMe)
  // Editing an existing profile starts from what is saved.
  const existing = useDonorStore((s) => s.profile)

  const [bloodType, setBloodType] = useState<BloodType | null>(existing?.bloodType ?? null)
  const [age, setAge] = useState(existing?.age?.toString() ?? '')
  const [weight, setWeight] = useState(existing?.weightKg?.toString() ?? '')
  const [locationLabel, setLocationLabel] = useState(existing?.location ?? '')
  const [coords, setCoords] = useState<Coords | null>(
    existing?.lat != null && existing.lng != null ? { lat: existing.lat, lng: existing.lng } : null,
  )
  const [locating, setLocating] = useState(false)
  const [locationNote, setLocationNote] = useState<string | null>(null)
  // Finishing without a location is allowed, but only after being told it means no alerts.
  const [warnedNoLocation, setWarnedNoLocation] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function shareLocation() {
    setLocating(true)
    setLocationNote(null)
    try {
      setCoords(await getCurrentLocation())
      setWarnedNoLocation(false)
    } catch (err) {
      setLocationNote(err instanceof Error ? err.message : 'Your location could not be shared.')
    } finally {
      setLocating(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)

    const ageValue = parseWholeNumber(age)
    const weightValue = parseWholeNumber(weight)
    const localErrors: FieldErrors = {}
    if (!bloodType) localErrors.bloodType = ['Choose your blood type.']
    if (ageValue === 'invalid') localErrors.age = ['Enter your age in years.']
    if (weightValue === 'invalid') localErrors.weightKg = ['Enter your weight in whole kilograms.']
    if (!bloodType || ageValue === 'invalid' || weightValue === 'invalid') {
      setFieldErrors(localErrors)
      return
    }
    // The area name alone is not enough: alerts need the shared location. Say so once before going on without it.
    if (!coords && !warnedNoLocation) {
      setWarnedNoLocation(true)
      return
    }

    setSubmitting(true)
    try {
      const me = await donorApi.saveDonorProfile({
        bloodType,
        age: ageValue,
        weightKg: weightValue,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        locationLabel: locationLabel.trim() || null,
      })
      applyMe(me)
      navigate(editing ? '/profile' : '/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields)
      else setFormError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] nav:max-w-[760px] flex-1 flex-col px-5 pt-7 pb-7">
      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-5">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            aria-label="Back"
            onClick={() => navigate(-1)}
            className="flex size-11 shrink-0 items-center justify-center rounded-full glass text-ink"
          >
            <IconChevronLeft size={20} />
          </button>
          <h1 className="text-lg font-extrabold">Donor profile</h1>
        </div>

        {!editing && <StepProgress step={3} label="Profile" />}

        {formError && <Note tone="bad">{formError}</Note>}

        <div>
          <span className="text-[13px] font-semibold">Blood type</span>
          <div className="mt-2.5">
            <BloodTypeChips value={bloodType} onChange={setBloodType} label="Your blood type" />
          </div>
          {fieldErrors.bloodType && (
            <p className="mt-1.5 text-xs font-medium text-brand">{fieldErrors.bloodType[0]}</p>
          )}
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <TextField
              id="age"
              label="Age"
              inputMode="numeric"
              placeholder="24"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              errors={fieldErrors.age}
            />
          </div>
          <div className="flex-1">
            <TextField
              id="weight"
              label="Weight (kg)"
              inputMode="numeric"
              placeholder="58"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              errors={fieldErrors.weightKg}
            />
          </div>
        </div>

        <section aria-labelledby="location-title" className="flex flex-col gap-2.5">
          <div>
            <h2 id="location-title" className="text-[13px] font-semibold">
              Your location
            </h2>
            <p className="mt-1 text-[13px] text-soft">
              Red Drop alerts you about requests within 10 km of where you share. Nobody sees your exact location.
            </p>
          </div>
          <button
            type="button"
            onClick={shareLocation}
            disabled={locating}
            className={
              coords
                ? 'flex h-12 items-center justify-center gap-2 rounded-full glass px-4 text-[14px] font-bold text-ink disabled:opacity-60'
                : 'flex h-12 items-center justify-center gap-2 rounded-full bg-brand-tint px-4 text-[14px] font-extrabold text-brand-dark disabled:opacity-60 dark:text-brand-deep'
            }
          >
            <IconPin size={18} />
            {locating ? 'Finding your location…' : coords ? 'Location shared. Update it' : 'Share my location to get alerts'}
          </button>
          {coords && <Note tone="ok">We will alert you about requests near this location.</Note>}
          {locationNote && <Note tone="warn">{locationNote}</Note>}
          <TextField
            id="location"
            label="Area name (optional)"
            placeholder="Toul Kork, Phnom Penh"
            value={locationLabel}
            onChange={(e) => setLocationLabel(e.target.value)}
            errors={fieldErrors.locationLabel ?? fieldErrors.lat}
          />
          <p className="-mt-1 text-xs text-soft">Shown to people. Alerts use your shared location, not this name.</p>
        </section>

        <TelegramCard />

        {warnedNoLocation && !coords && (
          <Note tone="warn">
            Without your location you won't get any alerts. Share it above, or tap the button again to go on without it.
          </Note>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-auto w-full rounded-full bg-brand p-4 text-[15px] font-extrabold text-white disabled:opacity-60"
        >
          {submitting
            ? 'Saving…'
            : warnedNoLocation && !coords
              ? editing
                ? 'Save without location'
                : 'Finish without location'
              : editing
                ? 'Save changes'
                : 'Finish setup'}
        </button>
      </form>
    </main>
  )
}