import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Image,
  RotateCcw,
  Type,
} from 'lucide-react'
import { LogoFields } from './LogoFields'
import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useWatermark } from '../../hooks/useWatermark'
import { alignments, textLimits } from '../../types/rendering'
import { Button } from '../ui/Button'
import { Select, Slider, Switch, Textarea } from '../ui/Fields'

const modes = [
  { kind: 'text', name: 'Text', icon: Type },
  { kind: 'logo', name: 'Logo', icon: Image },
] as const

const lineAlignments = [
  ['left', AlignLeft],
  ['center', AlignCenter],
  ['right', AlignRight],
] as const

const supportsSpacing = 'letterSpacing' in CanvasRenderingContext2D.prototype

function TextFields() {
  const { text: mark, updateText: update } = useWatermark()
  const spacing = Math.round(mark.letterSpacing * 100)
  const size = Math.round(mark.fontSize * 1000) / 10
  return (
    <>
      <div className="text-entry">
        <Textarea
          label="Watermark text"
          rows={2}
          value={mark.text}
          maxLength={textLimits.length}
          placeholder="Your name or studio"
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => update({ text: e.target.value })}
          hint={
            !mark.text.trim()
              ? 'Enter text to show the watermark.'
              : mark.text.length >= textLimits.length
                ? 'Text limit reached.'
                : mark.text.split('\n').some((line) => line.length > 32)
                  ? 'Long lines shrink to fit. Press Enter to split a line.'
                  : undefined
          }
        />
        <span className="font-mono">
          {mark.text.length}/{textLimits.length}
        </span>
      </div>
      <Select
        label="Font family"
        value={mark.fontFamily}
        onChange={(e) => update({ fontFamily: e.target.value })}
      >
        <option>Inter</option>
        <option value="serif">Serif</option>
        <option value="monospace">Monospace</option>
        <option>Mrs Saint Delafield</option>
        <option>Noto Sans Bengali</option>
      </Select>
      <div className="type-options">
        <Select
          label="Font weight"
          value={mark.fontWeight}
          onChange={(e) => update({ fontWeight: Number(e.target.value) })}
        >
          <option value="300">Light</option>
          <option value="400">Regular</option>
          <option value="500">Medium</option>
          <option value="600">Semibold</option>
          <option value="700">Bold</option>
          <option value="800">Extra bold</option>
        </Select>
        <Select
          label="Font style"
          value={mark.fontStyle}
          onChange={(e) =>
            update({
              fontStyle: e.target.value === 'italic' ? 'italic' : 'normal',
            })
          }
        >
          <option value="normal">Normal</option>
          <option value="italic">Italic</option>
        </Select>
      </div>
      <div className="type-options">
        <label className="color-field">
          Text color
          <span>
            <input
              type="color"
              value={mark.color}
              aria-label="Text color"
              onChange={(e) => update({ color: e.target.value })}
            />
            {mark.color.toUpperCase()}
          </span>
        </label>
        <fieldset className="text-alignment">
          <legend>Text alignment</legend>
          <div>
            {lineAlignments.map(([value, Icon]) => (
              <button
                key={value}
                type="button"
                aria-label={`Align text ${value}`}
                title={`Align text ${value}`}
                aria-pressed={mark.textAlign === value}
                onClick={() => update({ textAlign: value })}
              >
                <Icon aria-hidden="true" />
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <Slider
        label="Font size"
        {...textLimits.sizePercent}
        step={0.5}
        value={size}
        valueText={`${size}%`}
        aria-description="Percentage of the shorter photo edge. Oversized text scales down to fit."
        onChange={(e) => update({ fontSize: e.target.valueAsNumber / 100 })}
      />
      <Slider
        label="Letter spacing"
        {...textLimits.spacingPercent}
        value={spacing}
        valueText={`${spacing}%`}
        disabled={!supportsSpacing}
        aria-description="Percentage of the font size"
        onChange={(e) =>
          update({ letterSpacing: e.target.valueAsNumber / 100 })
        }
      />
      {!supportsSpacing && (
        <p className="text-caption text-muted">
          This browser doesn't support letter spacing.
        </p>
      )}
      <div className="type-options">
        <Switch
          label="Shadow"
          checked={mark.shadow}
          onChange={(e) => update({ shadow: e.target.checked })}
        />
        <Switch
          label="Outline"
          checked={mark.outline}
          onChange={(e) => update({ outline: e.target.checked })}
        />
      </div>
    </>
  )
}

function PlacementFields() {
  const { watermark: mark, updateText, updateLogo, reset } = useWatermark()
  const update = mark.kind === 'text' ? updateText : updateLogo
  const disabled = mark.kind === 'logo' && !mark.asset
  const opacity = Math.round(mark.opacity * 100)
  const selected = typeof mark.position === 'string' ? mark.position : 'Center'

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const row = Math.floor(index / 3) * 3
    const column = index % 3
    let next
    switch (event.key) {
      case 'Home':
        next = 0
        break
      case 'End':
        next = 8
        break
      case 'ArrowRight':
        next = row + ((column + 1) % 3)
        break
      case 'ArrowLeft':
        next = row + ((column + 2) % 3)
        break
      case 'ArrowDown':
        next = (index + 3) % 9
        break
      case 'ArrowUp':
        next = (index + 6) % 9
        break
      default:
        return
    }
    event.preventDefault()
    event.currentTarget.parentElement?.querySelectorAll('button')[next].focus()
    update({ position: alignments[next] })
  }
  return (
    <>
      <Slider
        disabled={disabled}
        label="Opacity"
        min={0}
        max={100}
        value={opacity}
        valueText={`${opacity}%`}
        onChange={(e) => update({ opacity: e.target.valueAsNumber / 100 })}
      />
      <Slider
        disabled={disabled}
        label="Rotation"
        {...textLimits.rotation}
        value={mark.rotation}
        valueText={`${mark.rotation}°`}
        onChange={(e) => update({ rotation: e.target.valueAsNumber })}
      />
      <fieldset>
        <legend className="mb-2 font-medium">Position</legend>
        <div className="alignment-grid">
          {alignments.map((name, index) => (
            <button
              disabled={disabled}
              key={name}
              type="button"
              aria-label={name}
              title={name}
              tabIndex={name === selected ? 0 : -1}
              onKeyDown={(event) => navigate(event, index)}
              aria-description="Use arrow keys to choose a position."
              aria-pressed={name === mark.position}
              onClick={() => update({ position: name })}
            >
              <span />
            </button>
          ))}
        </div>
        <p className="mt-2 text-caption text-muted" aria-live="polite">
          {typeof mark.position === 'string'
            ? mark.position
            : 'Custom position'}{' '}
          · Drag on the photo or use arrow keys.
        </p>
      </fieldset>
      <Slider
        label="Edge margin"
        min={0}
        max={20}
        value={Math.round(mark.margin * 100)}
        valueText={`${Math.round(mark.margin * 100)}%`}
        disabled={disabled}
        onChange={(e) => update({ margin: e.target.valueAsNumber / 100 })}
        aria-description="Inset from each edge as a percentage of the shorter image side."
      />
      <Switch
        label="Allow overflow"
        checked={mark.allowOverflow}
        disabled={disabled}
        onChange={(e) => update({ allowOverflow: e.target.checked })}
      />
      {mark.allowOverflow && (
        <p className="text-caption text-muted">
          Dragging past an edge will crop the watermark.
        </p>
      )}
      <Button
        variant="secondary"
        className="w-full"
        onClick={reset}
        disabled={disabled}
      >
        <RotateCcw aria-hidden="true" /> Reset to defaults
      </Button>
    </>
  )
}

export function WatermarkControls() {
  const {
    watermark,
    setMode,
    custom,
    hasPhoto,
    hasOverrides,
    applyAll,
    toggleOverride,
    historyAction,
  } = useWatermark()
  const mode = modes.findIndex((item) => item.kind === watermark.kind)
  const rangePointer = useRef<number | null>(null)

  // A responsive panel may unmount while it owns pointer capture.
  useEffect(
    () => () => {
      if (rangePointer.current !== null) historyAction({ type: 'cancel' })
    },
    [historyAction],
  )

  function changeTab(event: KeyboardEvent<HTMLButtonElement>) {
    let next
    switch (event.key) {
      case 'Home':
        next = 0
        break
      case 'End':
        next = modes.length - 1
        break
      case 'ArrowRight':
        next = (mode + 1) % modes.length
        break
      case 'ArrowLeft':
        next = (mode + modes.length - 1) % modes.length
        break
      default:
        return
    }
    event.preventDefault()
    setMode(modes[next].kind)
    document.getElementById(`watermark-tab-${next}`)?.focus()
  }

  return (
    <div
      className="watermark-controls"
      onPointerDownCapture={(e) => {
        if (
          e.isPrimary &&
          e.button === 0 &&
          e.target instanceof HTMLInputElement &&
          e.target.type === 'range'
        ) {
          rangePointer.current = e.pointerId
          e.target.setPointerCapture(e.pointerId)
          historyAction({ type: 'begin' })
        }
      }}
      onPointerCancel={(e) => {
        if (rangePointer.current !== e.pointerId) return
        rangePointer.current = null
        historyAction({ type: 'cancel' })
      }}
      onLostPointerCapture={(e) => {
        if (rangePointer.current !== e.pointerId) return
        rangePointer.current = null
        historyAction({ type: 'commit' })
      }}
    >
      {hasPhoto && (
        <div className="edit-scope">
          <Switch
            label="This photo only"
            checked={custom}
            onChange={toggleOverride}
            aria-description="Turn on to edit this image independently. Turn off to restore shared settings."
          />
          <Button
            variant="outline"
            disabled={!hasOverrides}
            onClick={applyAll}
            title="Use these settings on every photo and replace all individual edits"
          >
            Apply to all
          </Button>
        </div>
      )}
      <div
        role="tablist"
        aria-label="Watermark type"
        className="watermark-tabs"
      >
        {modes.map(({ name, icon: Icon, kind }, index) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`watermark-tab-${index}`}
            aria-selected={mode === index}
            aria-controls={`watermark-panel-${index}`}
            tabIndex={mode === index ? 0 : -1}
            onClick={() => setMode(kind)}
            onKeyDown={changeTab}
          >
            <Icon aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      {modes.map(({ name, kind }, index) => (
        <div
          key={name}
          role="tabpanel"
          id={`watermark-panel-${index}`}
          aria-labelledby={`watermark-tab-${index}`}
          hidden={mode !== index}
          tabIndex={0}
        >
          {mode === index && (
            <div className="watermark-fields">
              {kind === 'text' ? <TextFields /> : <LogoFields />}
              <PlacementFields />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
