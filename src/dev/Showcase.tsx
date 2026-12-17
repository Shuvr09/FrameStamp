import { useState, type ReactNode } from 'react'
import {
  Aperture,
  ChevronDown,
  CircleHelp,
  Copy,
  Heart,
  Image,
  Layers,
  MessageSquareText,
  MousePointerClick,
  Palette,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'
import { ThemePicker } from '../components/ThemePicker'
import { Button } from '../components/ui/Button'
import {
  Checkbox,
  Input,
  Select,
  Slider,
  Switch,
  Textarea,
} from '../components/ui/Fields'
import {
  Badge,
  Card,
  EmptyState,
  Loading,
  Progress,
} from '../components/ui/Feedback'
import {
  Dialog,
  Dropdown,
  DropdownItem,
  Tooltip,
} from '../components/ui/Overlays'

function Heading({
  icon: Icon,
  children,
}: {
  icon: LucideIcon
  children: ReactNode
}) {
  return (
    <h2 className="flex items-center gap-2.5 text-heading font-semibold tracking-tight">
      <Icon
        aria-hidden="true"
        className="text-accent-text [--icon-size:1.25rem]"
      />
      {children}
    </h2>
  )
}

const colors = [
  ['Background', 'background'],
  ['Surface', 'surface'],
  ['Border', 'line'],
  ['Primary', 'primary'],
  ['Text', 'foreground'],
  ['Muted', 'muted'],
]

function ColorPalette() {
  const [message, setMessage] = useState('Click a swatch to copy')
  const styles = getComputedStyle(document.documentElement)
  async function copy(hex: string) {
    try {
      await navigator.clipboard.writeText(hex)
      setMessage(`Copied ${hex}`)
    } catch {
      setMessage(`Copy manually: ${hex}`)
    }
  }
  return (
    <Card className="stack gap-4">
      <div className="cluster justify-between">
        <Heading icon={Palette}>Color palette</Heading>
        <span className="text-caption text-muted" role="status">
          {message}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-4 min-[380px]:grid-cols-3 md:grid-cols-6">
        {colors.map(([name, token]) => {
          const hex = styles
            .getPropertyValue(`--color-${token}`)
            .trim()
            .toUpperCase()
          return (
            <button
              type="button"
              key={name}
              onClick={() => copy(hex)}
              aria-label={`Copy ${name} ${hex}`}
              className="group grid gap-0.5 rounded-control text-left"
            >
              <span
                style={{ backgroundColor: hex }}
                className="mb-2 h-16 rounded-control border border-line group-hover:border-muted"
              />
              <span className="flex items-center justify-between font-medium">
                {name}
                <Copy
                  aria-hidden="true"
                  className="text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              </span>
              <span className="font-mono text-caption text-muted">{hex}</span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}

function Buttons() {
  const [selected, setSelected] = useState('')
  const [liked, setLiked] = useState(false)
  return (
    <Card className="stack gap-4">
      <div className="cluster justify-between">
        <Heading icon={MousePointerClick}>Buttons</Heading>
        <span role="status" className="text-caption text-muted">
          {selected}
        </span>
      </div>
      <div className="cluster">
        {(
          ['primary', 'secondary', 'outline', 'ghost', 'destructive'] as const
        ).map((variant) => {
          const name = variant[0].toUpperCase() + variant.slice(1)
          return (
            <Button
              key={variant}
              variant={variant}
              onClick={() => setSelected(`${name} pressed`)}
            >
              {name}
            </Button>
          )
        })}
      </div>
      <div className="cluster">
        <Button
          variant="secondary"
          onClick={() => setSelected('Icon button pressed')}
        >
          <Plus aria-hidden="true" />
          With icon
        </Button>
        <Tooltip label={liked ? 'Remove from favorites' : 'Add to favorites'}>
          <Button
            className="icon-button"
            variant="secondary"
            aria-label="Favorite"
            aria-pressed={liked}
            onClick={() => setLiked(!liked)}
          >
            <Heart
              aria-hidden="true"
              className={liked ? 'fill-current text-accent-text' : ''}
            />
          </Button>
        </Tooltip>
        <Button variant="secondary" loading>
          Loading
        </Button>
        <Button disabled>Disabled</Button>
      </div>
    </Card>
  )
}

function Controls() {
  const [opacity, setOpacity] = useState(75)
  const [name, setName] = useState('Studio collection')
  return (
    <Card className="stack gap-5">
      <Heading icon={SlidersHorizontal}>Form controls</Heading>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={name.trim() ? undefined : 'Enter a name.'}
        />
        <Select label="Format">
          <option>JPEG</option>
          <option>PNG</option>
          <option>WebP</option>
        </Select>
      </div>
      <Textarea label="Description" rows={2} placeholder="Add a description…" />
      <Slider
        label="Opacity"
        min={0}
        max={100}
        value={opacity}
        valueText={`${opacity}%`}
        onChange={(e) => setOpacity(e.target.valueAsNumber)}
      />
      <div className="cluster justify-between border-t border-line pt-4">
        <Checkbox label="Keep proportions" defaultChecked />
        <Switch label="Live preview" defaultChecked />
      </div>
    </Card>
  )
}

function Overlays() {
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState('Dropdown')
  return (
    <Card className="stack gap-4">
      <Heading icon={Layers}>Overlays</Heading>
      <div className="cluster gap-3">
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
        <Dropdown
          trigger={
            <Button variant="secondary">
              {choice}
              <ChevronDown aria-hidden="true" />
            </Button>
          }
        >
          {['Compact', 'Comfortable', 'Spacious'].map((size) => (
            <DropdownItem key={size} onSelect={() => setChoice(size)}>
              {size}
            </DropdownItem>
          ))}
        </Dropdown>
        <Tooltip label="Extra detail on hover or keyboard focus">
          <Button variant="ghost">
            <CircleHelp aria-hidden="true" />
            Tooltip
          </Button>
        </Tooltip>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Example dialog">
        <p className="my-4 text-muted">
          Press Escape or use the close button to return to the component
          library.
        </p>
        <div className="flex justify-end">
          <Button onClick={() => setOpen(false)}>Done</Button>
        </div>
      </Dialog>
    </Card>
  )
}

export default function Showcase() {
  const [revision, setRevision] = useState(0)
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  return (
    <>
      <header className="border-b border-line">
        <div className="container-page flex min-h-18 items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Aperture
              aria-hidden="true"
              className="text-primary [--icon-size:1.875rem]"
            />
            <span className="text-xl font-semibold tracking-tight">
              FrameStamp
            </span>
            <span className="ml-2 hidden border-l border-line pl-5 text-muted sm:inline">
              Design system
            </span>
          </div>
          <ThemePicker onChange={setTheme} />
        </div>
      </header>
      <main className="container-page stack py-8 sm:py-10">
        <div className="cluster justify-between">
          <h1 className="text-title font-semibold tracking-tight">
            Component library
          </h1>
          <Button
            variant="ghost"
            className="text-muted max-sm:px-2"
            onClick={() => setRevision(revision + 1)}
          >
            <RotateCcw aria-hidden="true" />
            <span className="max-sm:sr-only">Reset examples</span>
          </Button>
        </div>
        <div key={revision} className="stack">
          <ColorPalette key={theme} />
          <div className="grid gap-[var(--space-section)] lg:grid-cols-2">
            <div className="stack">
              <Buttons />
              <Card className="stack gap-5">
                <Heading icon={MessageSquareText}>Feedback</Heading>
                <div className="cluster">
                  <Badge>Default</Badge>
                  <Badge tone="accent">Active</Badge>
                  <Badge tone="success">Success</Badge>
                  <Badge tone="warning">Warning</Badge>
                  <Badge tone="danger">Error</Badge>
                </div>
                <Progress label="Progress" value={64} />
                <Loading label="Loading preview…" />
              </Card>
              <Overlays />
            </div>
            <div className="stack">
              <Controls />
              <Card className="stack gap-4">
                <Heading icon={Image}>Empty state</Heading>
                <div className="rounded-control border border-dashed border-control bg-inset">
                  <EmptyState icon={Image} title="No images yet">
                    Your collection is empty.
                  </EmptyState>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
