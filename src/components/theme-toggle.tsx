import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const toggle = () => {
    const root = document.documentElement
    root.classList.add('theme-transition')
    const next = !dark
    root.classList.toggle('dark', next)
    localStorage.setItem('feiku-theme', next ? 'dark' : 'light')
    setDark(next)
    setTimeout(() => root.classList.remove('theme-transition'), 450)
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  )
}
