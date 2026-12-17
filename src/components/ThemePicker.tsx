import { useId, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from './ui/Button'
import { Tooltip } from './ui/Overlays'

type Theme = 'dark' | 'light'

export function ThemePicker({
  onChange,
  compact = false,
}: {
  onChange?: (theme: Theme) => void
  compact?: boolean
}) {
  const name = useId()
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  )

  function select(next: Theme) {
    document.documentElement.setAttribute('data-theme', next)
    setTheme(next)
    try {
      localStorage.setItem('framestamp.theme', next)
    } catch {
      // Continue using the selected theme for this page.
    }
    onChange?.(next)
  }

  if (compact) {
    const next = theme === 'dark' ? 'light' : 'dark'
    const Icon = next === 'light' ? Sun : Moon
    return (
      <Tooltip label={`Switch to ${next} theme`}>
        <Button
          variant="ghost"
          className="icon-button [--icon-size:1.25rem]"
          aria-label={`Switch to ${next} theme`}
          onClick={() => select(next)}
        >
          <Icon aria-hidden="true" />
        </Button>
      </Tooltip>
    )
  }

  return (
    <div role="radiogroup" aria-label="Theme" className="theme-picker">
      {(['light', 'dark'] as const).map((option) => {
        const Icon = option === 'light' ? Sun : Moon
        return (
          <label key={option}>
            <input
              type="radio"
              className="absolute inset-0 size-full opacity-0"
              name={name}
              value={option}
              checked={theme === option}
              onChange={() => select(option)}
            />
            <Icon aria-hidden="true" />
            <span className="max-sm:sr-only">
              {option === 'light' ? 'Light' : 'Dark'}
            </span>
          </label>
        )
      })}
    </div>
  )
}
