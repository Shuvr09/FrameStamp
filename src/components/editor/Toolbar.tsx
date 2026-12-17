import { Aperture, ArrowLeft, Redo2, Settings, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useWatermark } from '../../hooks/useWatermark'
import { Link, useNavigate } from 'react-router'
import { ThemePicker } from '../ThemePicker'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Feedback'
import { Switch } from '../ui/Fields'
import { Dialog, Tooltip } from '../ui/Overlays'

type ToolbarProps = {
  grid: boolean
  onGridChange: (visible: boolean) => void
}

export function EditorToolbar({ grid, onGridChange }: ToolbarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const navigate = useNavigate()
  const { canUndo, canRedo, undo, redo, custom, hasPhoto, logo } =
    useWatermark()
  return (
    <header className="editor-toolbar">
      <Tooltip label="Back to home">
        <Link
          to="/"
          aria-label="FrameStamp home"
          className="editor-brand"
          onClick={(event) => {
            if (
              (!hasPhoto && !logo.asset) ||
              event.button !== 0 ||
              event.ctrlKey ||
              event.metaKey ||
              event.altKey ||
              event.shiftKey
            )
              return
            event.preventDefault()
            setLeaving(true)
          }}
        >
          <ArrowLeft className="text-muted" aria-hidden="true" />
          <Aperture aria-hidden="true" className="text-primary" />
          <span>FrameStamp</span>
        </Link>
      </Tooltip>
      <Dialog
        open={leaving}
        title="Leave the editor?"
        className="removal-dialog"
        descriptionId="leave-detail"
        onClose={() => setLeaving(false)}
      >
        <p className="mt-4 text-body text-muted" id="leave-detail">
          Leaving clears this session’s photos, logos and edits. Your original
          files and downloaded copies stay on your device.
        </p>
        <div className="cluster mt-5 justify-end">
          <Button variant="outline" onClick={() => setLeaving(false)}>
            Keep editing
          </Button>
          <Button variant="destructive" onClick={() => void navigate('/')}>
            Leave editor
          </Button>
        </div>
      </Dialog>
      <div className="session">
        <h1>Untitled session</h1>
        <Badge tone="accent" aria-live="polite">
          {custom ? 'This photo only' : 'Shared edits'}
        </Badge>
      </div>
      <div className="editor-tools">
        <Tooltip label="Undo (Ctrl or ⌘ + Z)">
          <Button
            variant="ghost"
            className="icon-button"
            disabled={!canUndo}
            onClick={undo}
            aria-label="Undo"
            aria-keyshortcuts="Control+z Meta+z"
          >
            <Undo2 aria-hidden="true" />
          </Button>
        </Tooltip>
        <Tooltip label="Redo (Ctrl or ⌘ + Shift + Z)">
          <Button
            variant="ghost"
            className="icon-button"
            disabled={!canRedo}
            onClick={redo}
            aria-label="Redo"
            aria-keyshortcuts="Control+Shift+z Meta+Shift+z Control+y"
          >
            <Redo2 aria-hidden="true" />
          </Button>
        </Tooltip>
        <span className="tool-divider" />
        <ThemePicker compact />
        <Tooltip label="Workspace settings">
          <Button
            variant="ghost"
            className="icon-button"
            aria-label="Workspace settings"
            aria-haspopup="dialog"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings aria-hidden="true" />
          </Button>
        </Tooltip>
      </div>
      <Dialog
        title="Workspace settings"
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      >
        <div className="mt-5 border-t border-line pt-4">
          <Switch
            label="Show preview grid"
            checked={grid}
            onChange={(e) => onGridChange(e.target.checked)}
          />
          <p className="mt-2 text-label text-muted">
            This changes the workspace background for this session only.
          </p>
        </div>
      </Dialog>
    </header>
  )
}
