import type { ReactNode } from 'react'

// Centered narrow card used by the screens outside the main nav (sign up, log in).
export function AuthShell({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-[480px] sm:max-w-[600px] flex-1 flex-col justify-center gap-7 px-5 pt-12 pb-10">
      <div className="flex flex-col items-center gap-1.5">
        <img src="/logo.svg" alt="Red Drop logo" className="mb-1 size-16 object-contain" />
        <span className="font-display text-2xl font-bold text-brand">Red Drop</span>
        <span className="text-sm text-soft">{subtitle}</span>
      </div>
      <div className="flex flex-col gap-7 sm:rounded-[20px] sm:border sm:border-line sm:bg-surface sm:p-7">{children}</div>
    </main>
  )
}