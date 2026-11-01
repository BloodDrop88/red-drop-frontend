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

type FieldErrors = Partial<Record<'bloodType' | 'age' | 'weightKg' | 'lat' | 'locationLabel', string[]>>
type Coords = { lat: number; lng: number }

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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function shareLocation() {
    if (!('geolocation' in navigator)) {
      setLocationNote('This browser cannot share your location. Type your area instead.')
      return
    }
    setLocating(true)
    setLocationNote(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude })
        setLocating(false)
      },
      () => {
        setLocationNote('Location was not shared. Allow it in your browser to be matched with nearby requests.')
        setLocating(false)
      },
      { enableHighAccuracy: false, timeout: 15000 },
    )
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
    <main className="mx-auto flex w-full max-w-[480px] sm:max-w-[600px] flex-1 flex-col px-5 pt-7 pb-7">
      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-5">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            aria-label="Back"
            onClick={() => navigate(-1)}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
          >
            <IconChevronLeft size={20} />
          </button>
          <h1 className="font-display text-lg font-semibold">Donor profile</h1>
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

        <div className="flex flex-col gap-2.5">
          <TextField
            id="location"
            label="Location"
            placeholder="Toul Kork, Phnom Penh"
            value={locationLabel}
            onChange={(e) => setLocationLabel(e.target.value)}
            errors={fieldErrors.locationLabel ?? fieldErrors.lat}
          />
          <button
            type="button"
            onClick={shareLocation}
            disabled={locating}
            className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] font-semibold text-ink disabled:opacity-60"
          >
            <IconPin size={16} />
            {locating ? 'Finding your location…' : coords ? 'Location shared. Update it' : 'Use my current location'}
          </button>
          {coords && <Note tone="ok">We will alert you about requests near this location.</Note>}
          {locationNote && <Note tone="warn">{locationNote}</Note>}
        </div>

        <TelegramCard />

        <button
          type="submit"
          disabled={submitting}
          className="mt-auto w-full rounded-[14px] bg-brand p-4 font-display text-[15px] font-semibold text-white disabled:opacity-60"
        >
          {submitting ? 'Saving…' : editing ? 'Save changes' : 'Finish setup'}
        </button>
      </form>
    </main>
  )
}