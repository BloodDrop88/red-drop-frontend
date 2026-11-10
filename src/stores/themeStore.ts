import { flushSync } from 'react-dom'
import { create } from 'zustand'

export type ThemeChoice = 'light' | 'dark' | 'system'

const KEY = 'reddrop-theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

function read(): ThemeChoice {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  } catch {
    // Storage can be blocked; fall back to following the device.
  }
  return 'system'
}

// Puts the `dark` class on <html>. index.html does the same before the first paint.
function apply(choice: ThemeChoice) {
  const dark = choice === 'dark' || (choice === 'system' && media().matches)
  document.documentElement.classList.toggle('dark', dark)
}

// Where the new theme should spread out from (the control that was clicked), in viewport pixels.
export interface RevealOrigin {
  x: number
  y: number
}

interface ThemeState {
  choice: ThemeChoice
  setChoice: (choice: ThemeChoice, origin?: RevealOrigin) => void
}

export const useThemeStore = create<ThemeState>()((set) => ({
  choice: read(),
  setChoice: (choice, origin) => {
    try {
      localStorage.setItem(KEY, choice)
    } catch {
      // Not saved, still applied for this visit.
    }
    const change = () => {
      apply(choice)
      set({ choice })
    }

    // No view transitions, or the person asked for less motion: switch straight away.
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change()
      return
    }

    // The new theme spreads outward from the click as a growing circle (see `rd-reveal` in index.css).
    const root = document.documentElement
    const x = origin?.x ?? window.innerWidth / 2
    const y = origin?.y ?? window.innerHeight / 2
    root.style.setProperty('--vt-x', `${x}px`)
    root.style.setProperty('--vt-y', `${y}px`)
    root.style.setProperty('--vt-r', `${Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))}px`)
    root.dataset.vt = 'theme'
    document
      .startViewTransition(() => flushSync(change))
      .finished.finally(() => {
        delete root.dataset.vt
      })
  },
}))

// "Match device" follows the OS while the page is open.
export function watchSystemTheme() {
  const onChange = () => useThemeStore.getState().choice === 'system' && apply('system')
  media().addEventListener('change', onChange)
  return () => media().removeEventListener('change', onChange)
}
