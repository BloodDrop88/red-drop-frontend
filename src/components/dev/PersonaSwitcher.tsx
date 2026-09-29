import { cn } from '../../lib/format'
import { useAuthStore, type PersonaKey } from '../../stores/authStore'

const OPTIONS: { key: PersonaKey; label: string }[] = [
  { key: 'user', label: 'Donor' },
  { key: 'staff', label: 'Org staff' },
  { key: 'admin', label: 'Admin' },
]

// Dev-only: stands in for real login/persona switching so all three roles
// (plain user, verified org staff, platform admin) can be demoed from one
// mock account before auth exists. Tree-shaken out of production builds.
export function PersonaSwitcher() {
  if (!import.meta.env.DEV) return null
  return <PersonaSwitcherInner />
}

function PersonaSwitcherInner() {
  const persona = useAuthStore((s) => s.persona)
  const setPersona = useAuthStore((s) => s.setPersona)

  return (
    // Fixed on the far side of the centered column, not the header or the
    // bottom of the page, so it never sits on top of a real nav control or
    // a screen's primary CTA button (e.g. Send request, Respond).
    <div className="fixed top-1/2 left-2.5 z-50 flex -translate-y-1/2 flex-col items-stretch gap-1 rounded-2xl border border-line bg-surface p-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.15)]">
      <span className="px-2 pt-0.5 pb-1 text-center text-[11px] font-semibold text-soft">Demo as</span>
      {OPTIONS.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={persona === o.key}
          onClick={() => setPersona(o.key)}
          className={cn(
            'rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap',
            persona === o.key ? 'bg-brand text-white' : 'text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
