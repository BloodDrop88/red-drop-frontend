import { useNavigate } from 'react-router-dom'
import { IconChevronLeft } from '../components/icons'

interface Props {
  title: string
  reference?: string
  // Screens without the app header get the reference files' back button.
  showBack?: boolean
}

// Temporary stand-in until each screen is ported from design-reference/.
export default function PlaceholderPage({ title, reference, showBack = false }: Props) {
  const navigate = useNavigate()

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-[22px] px-5 pt-7 pb-10">
      <div className="flex items-center gap-3.5">
        {showBack && (
          <button
            type="button"
            aria-label="Back"
            onClick={() => navigate(-1)}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
          >
            <IconChevronLeft size={20} />
          </button>
        )}
        <h1 className="font-display text-lg font-semibold">{title}</h1>
      </div>
      <p className="text-[13px] text-soft">
        {reference ? (
          <>
            Not built yet — port from <code>design-reference/{reference}</code>.
          </>
        ) : (
          "This page doesn't exist."
        )}
      </p>
    </main>
  )
}
