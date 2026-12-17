# FrameStamp design system

Run `npm run dev` and visit `/design-system` to inspect both palettes and try every control. The demonstration at [src/dev/Showcase.tsx](../src/dev/Showcase.tsx) owns the example data. Its controls do not process photographs. The production build omits the demonstration module.

Use the compact ThemePicker for the public header. Keep navigation semantic with React Router links styled using the shared `button` class and `data-variant`. Reserve Button for actions. Public page styles and the local headline and signature typefaces live in [site.css](../src/styles/site.css).

## Tokens and composition

Define shared values in [tokens.css](../src/styles/tokens.css). Tailwind exposes the same tokens to utility classes and plain CSS. Changing the theme on the root element updates descendants and document-level overlays together.

| Purpose                             | Tailwind example                                                        | CSS variable                                          |
| ----------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------- |
| Page and panel backgrounds          | `bg-background`, `bg-surface`                                           | `--color-background`, `--color-surface`               |
| Recessed fields and raised controls | `bg-inset`, `bg-raised`                                                 | `--color-inset`, `--color-raised`                     |
| Dividers and interactive outlines   | `border-line`, `border-control`                                         | `--color-line`, `--color-control`                     |
| Main and supporting text            | `text-foreground`, `text-muted`                                         | `--color-foreground`, `--color-muted`                 |
| Accent and accessible accent text   | `bg-primary`, `text-accent-text`                                        | `--color-primary`, `--color-accent-text`              |
| Filled actions                      | `bg-action text-on-action`                                              | `--color-action`, `--color-on-action`                 |
| Typography                          | `text-title`, `text-heading`, `text-body`, `text-label`, `text-caption` | `--text-title` through `--text-caption`               |
| Corners                             | `rounded-control`, `rounded-panel`, `rounded-pill`                      | `--radius-control`, `--radius-panel`, `--radius-pill` |
| Elevation                           | `shadow-panel`, `shadow-overlay`                                        | `--shadow-panel`, `--shadow-overlay`                  |

The primary purple is for accents. Filled buttons use a deeper shade to keep white text legible. Use text or icons alongside status colors. For new theme-dependent tokens, define the default dark value in `@theme static` and the light override in the existing root selector.

Use the four-pixel spacing scale with `gap-2`, `gap-4` and `p-6`. The [global stylesheet](../src/index.css) provides `container-page` for centered content, `stack` for vertical sections and `cluster` for inline groups that wrap. Title sizes and gutters scale with the viewport. Shared controls use `--control-height` and grow on coarse pointers. Keep focus rings visible outside control bounds.

## Components

Import directly from the relevant module. This example uses a relative path from a file in `src/pages/`.

```tsx
import { useState } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Feedback'
import { Input, Slider } from '../components/ui/Fields'

export function Example() {
  const [value, setValue] = useState(50)
  return (
    <Card className="stack">
      <Input label="Name" hint="Use a short, descriptive name." />
      <Slider
        label="Amount"
        value={value}
        valueText={`${value}%`}
        onChange={(event) => setValue(event.target.valueAsNumber)}
      />
      <Button variant="secondary" onClick={() => setValue(50)}>
        Reset amount
      </Button>
    </Card>
  )
}
```

- [Button](../src/components/ui/Button.tsx) defaults to `type="button"` and `variant="primary"`. Other variants are `secondary`, `outline`, `ghost` and `destructive`. Specify `type="submit"` for a form submission. Use `loading` with meaningful button text to block repeat activation.
- [Fields](../src/components/ui/Fields.tsx) use native elements. Supply a visible `label` for every field. `Input`, `Textarea` and `Select` connect `hint` or `error` to the control. Use native option children with Select. Slider is controlled and accepts numeric values. Checkbox and Switch accept standard checked properties. Use a switch for an immediate on/off setting and a checkbox for selection.
- [Feedback](../src/components/ui/Feedback.tsx) contains Card, Badge, Progress, Loading and EmptyState. Badge tones are neutral, accent, success, warning and danger. Use Progress for known percentages from 0 to 100 and Loading for an unknown duration. EmptyState accepts a Lucide icon, title, optional description as children and an optional action. Keep page heading structure in the caller.
- [Overlays](../src/components/ui/Overlays.tsx) provides a native modal Dialog controlled by `open`, `onClose` and `title`. Keep the trigger mounted for focus restoration. Dropdown uses a single focusable `trigger` and DropdownItem children with `onSelect`. Tooltip accepts a `label` and one focusable child. Radix handles keyboard behavior and collision avoidance. These floating panels mount under the document body. Use native controls inside a modal until modal-local portal support is needed.
- Use named imports from `lucide-react` with `aria-hidden="true"` for decorative icons. The default is 16px with a 1.8 stroke. Override `--icon-size` for headings or empty states. Pair `className="icon-button"` with a meaningful `aria-label`. Keep instructions available without a tooltip.

## Theme and verification

For a destructive action, explain what will be lost, give the dialog a description with `descriptionId` and keep a safe dismiss action first. When removing a focused trigger, move focus to a surviving control. For a multi-step dialog, `focusHeading` moves focus to the new title after each step. Set `closeLabel` if dismissing also cancels work. Escape closes only the top dialog.

Mount one [ThemePicker](../src/components/ThemePicker.tsx) per screen. The native radio group supports arrow keys. The root attribute `data-theme` controls colors and native color scheme. Only `light` and `dark` are stored under `framestamp.theme`. Missing, invalid or unreadable preferences start dark. If writes fail, the choice lasts for the page session.

Run [browser tests](../tests/README.md) after interaction changes. Check both themes with keyboard navigation, touch layouts, reduced motion and long labels. Use a screen reader to verify new labels and announcements. The current browser suite does not substitute for manual assistive technology testing.
