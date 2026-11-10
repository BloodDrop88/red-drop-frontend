import { IconUpload } from '../icons'

// frontend-guide.md: jpg, png or pdf, up to 5 MB. The backend checks again, from the file's contents.
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024
const DOCUMENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf']

interface Props {
  file: File | null
  onChange: (file: File | null) => void
  onError: (message: string | undefined) => void
  hint: string
}

// The upload box, which becomes the attached file's row with a Remove link once a file is picked.
export function DocumentPicker({ file, onChange, onError, hint }: Props) {
  if (file) {
    return (
      <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl bg-background px-3.5 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface/60">
          <IconUpload size={16} />
        </span>
        <span className="flex-1 truncate text-sm font-medium">{file.name}</span>
        <button type="button" className="text-[13px] font-bold text-brand" onClick={() => onChange(null)}>
          Remove
        </button>
      </div>
    )
  }

  return (
    <label className="mt-2.5 flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-line bg-background px-4 py-6 text-soft transition hover:border-brand">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-tint text-ink">
        <IconUpload size={18} />
      </span>
      <span className="text-[13px] font-semibold text-ink">Tap to upload a photo or PDF</span>
      <span className="text-center text-[11px]">{hint}</span>
      <input
        type="file"
        accept="image/jpeg,image/png,application/pdf"
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null
          e.target.value = ''
          if (!picked) return
          if (!DOCUMENT_TYPES.includes(picked.type)) {
            onError('Attach a photo (JPG or PNG) or a PDF.')
          } else if (picked.size > MAX_DOCUMENT_BYTES) {
            onError('The file must be 5 MB or smaller.')
          } else {
            onError(undefined)
            onChange(picked)
          }
        }}
      />
    </label>
  )
}
