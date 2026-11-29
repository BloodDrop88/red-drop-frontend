import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconChevronLeft } from '../icons'
import { Link } from '../../lib/links'

// The address people write to about their data. Set VITE_CONTACT_EMAIL in .env.local and in Cloudflare Pages.
const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) || null

export function ContactLink({ subject }: { subject?: string }) {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : ''
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}${query}`} className="font-bold text-brand underline">
      {CONTACT_EMAIL}
    </a>
  ) : (
    <>the Red Drop team</>
  )
}

// Public reading pages (privacy policy, data deletion): readable without an account, so Google and Facebook can
// link to them.
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  const navigate = useNavigate()

  return (
    <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col gap-5 px-5 pt-7 pb-12">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          // Opened from a link in Google or Facebook there is no page to go back to, so go to Red Drop.
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="flex size-11 shrink-0 items-center justify-center rounded-full glass text-ink"
        >
          <IconChevronLeft size={20} />
        </button>
        <div className="flex items-center gap-2">
          <img src="/mascot.png" alt="" className="size-8 object-contain" />
          <span className="text-base font-extrabold text-brand">Red Drop</span>
        </div>
      </div>

      <article className="flex flex-col gap-5 rounded-[28px] glass p-6 text-[14px] leading-[1.6] text-label sm:p-9">
        <header className="flex flex-col gap-1">
          <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-ink">{title}</h1>
          <span className="text-[13px] text-soft">Last updated {updated}</span>
        </header>
        {children}
      </article>

      <p className="text-center text-[13px] text-soft">
        <Link to="/privacy" className="font-bold">
          Privacy policy
        </Link>
        {' · '}
        <Link to="/data-deletion" className="font-bold">
          Delete your data
        </Link>
        {' · '}
        <Link to="/" className="font-bold">
          Open Red Drop
        </Link>
      </p>
    </main>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[16px] font-extrabold text-ink">{title}</h2>
      {children}
    </section>
  )
}

export function List({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-1.5 pl-5">{children}</ul>
}
