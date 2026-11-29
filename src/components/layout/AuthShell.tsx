import type { ReactNode } from 'react'
import { Link } from '../../lib/links'

const perks = [
  'Alerts for your blood type, nearby',
  'Post a request when someone needs blood',
  'Find blood banks that need your type',
]

interface Props {
  title: string
  subtitle: string
  // Headline and line on the red brand panel.
  panelTitle?: string
  panelText?: string
  children: ReactNode
}

// Split layout for the screens outside the main nav (sign up, log in): brand panel + form card.
export function AuthShell({
  title,
  subtitle,
  panelTitle = 'Welcome back, hero.',
  panelText = 'Sign in to see who needs blood near you and how your requests are going.',
  children,
}: Props) {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4 sm:p-6">
      <div className="flex w-full max-w-[1200px] flex-wrap items-stretch gap-4 sm:gap-6">
        <aside className="relative hidden min-h-[560px] flex-[1_1_360px] flex-col gap-7 overflow-hidden rounded-[36px] bg-brand p-10 text-white md:flex">
          <svg
            width="420"
            height="420"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="0.5"
            aria-hidden="true"
            className="absolute -right-[150px] -bottom-[120px] opacity-10"
          >
            <path d="M12 2.5c3.5 4.2 6.5 7.8 6.5 11.5a6.5 6.5 0 0 1-13 0c0-3.7 3-7.3 6.5-11.5z" />
          </svg>
          <div className="relative flex items-center gap-3">
            <span className="flex size-[52px] items-center justify-center rounded-[18px] bg-white">
              <img src="/mascot.png" alt="" className="h-[38px] w-[42px] object-contain" />
            </span>
            <span className="text-[22px] font-extrabold tracking-tight">Red Drop</span>
          </div>
          <div className="relative flex flex-1 items-center justify-center">
            <div className="absolute size-[260px] rounded-full bg-white/10" />
            <img
              src="/mascot.png"
              alt="Red Drop mascot"
              className="relative h-[212px] w-[240px] object-contain drop-shadow-[0_18px_30px_rgba(80,10,20,0.35)]"
            />
          </div>
          <div className="relative flex flex-col gap-2.5">
            <h2 className="text-[32px] leading-[1.15] font-extrabold tracking-tight">{panelTitle}</h2>
            <p className="text-[15px] leading-[1.55] text-[#ffe3e5]">{panelText}</p>
          </div>
          <ul className="relative flex flex-col gap-2.5">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-2.5 text-sm font-semibold">
                <span className="flex size-[26px] flex-none items-center justify-center rounded-full bg-white/20">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                {perk}
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex flex-[999_1_420px] flex-col rounded-[36px] glass p-6  sm:px-12 sm:py-10">
          <div className="rd-stagger mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-[22px] py-4">
            <div className="flex items-center gap-2.5 md:hidden">
              <img src="/mascot.png" alt="" className="size-10 object-contain" />
              <span className="text-lg font-extrabold text-brand">Red Drop</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h1 className="text-[32px] font-extrabold tracking-tight">{title}</h1>
              <span className="text-[15px] text-soft">{subtitle}</span>
            </div>
            {children}
            <p className="text-center text-xs text-soft">
              <Link to="/privacy" className="font-semibold hover:text-ink">
                Privacy policy
              </Link>
              {' · '}
              <Link to="/data-deletion" className="font-semibold hover:text-ink">
                Delete your data
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
