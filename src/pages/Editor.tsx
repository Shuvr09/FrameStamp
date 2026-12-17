import {
  Download,
  Images,
  PanelLeft,
  PanelRight,
  SlidersHorizontal,
} from 'lucide-react'
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { WatermarkContext, useWatermarkSession } from '../hooks/useWatermark'
import { EditorToolbar } from '../components/editor/Toolbar'
import { Gallery } from '../components/editor/Gallery'
import { ImportFeedback } from '../components/editor/ImportFeedback'
import { useImageGallery, type ImageGallery } from '../hooks/useImageGallery'
import { acceptedImages } from '../image-processing/validation'
import { Preview } from '../components/editor/Preview'
import { WatermarkControls } from '../components/editor/WatermarkControls'
import {
  ExportControls,
  type OutputPreferences,
} from '../components/editor/ExportControls'
import {
  ExportDialog,
  type ExportRequest,
} from '../components/editor/ExportDialog'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Overlays'
import { Badge } from '../components/ui/Feedback'
import '../styles/editor.css'

const phone = window.matchMedia('(width < 46rem)')
const desktop = window.matchMedia('(width >= 66rem)')

function subscribeToLayout(update: () => void) {
  phone.addEventListener('change', update)
  desktop.addEventListener('change', update)
  return () => {
    phone.removeEventListener('change', update)
    desktop.removeEventListener('change', update)
  }
}

function getLayout() {
  if (phone.matches) return 'phone'
  return desktop.matches ? 'desktop' : 'tablet'
}

const panels = [
  {
    name: 'Gallery',
    title: 'Image Gallery',
    icon: Images,
  },
  {
    name: 'Watermark',
    title: 'Watermark',
    icon: SlidersHorizontal,
  },
  { name: 'Export', title: 'Export', icon: Download },
] as const

function MobileDock({
  gallery,
  exports,
}: {
  gallery: ImageGallery
  exports: ReactNode
}) {
  const [active, setActive] = useState<(typeof panels)[number] | null>(null)
  return (
    <>
      <div className="editor-dock" role="group" aria-label="Editor panels">
        {panels.map((panel) => (
          <Button
            variant="ghost"
            key={panel.name}
            aria-haspopup="dialog"
            onClick={() => setActive(panel)}
          >
            <panel.icon aria-hidden="true" />
            {panel.name}
          </Button>
        ))}
      </div>
      <Dialog
        title={
          active?.name === 'Gallery'
            ? `Image Gallery (${gallery.items.length})`
            : (active?.title ?? 'Editor panel')
        }
        open={!!active}
        onClose={() => setActive(null)}
        className="editor-sheet"
      >
        {active?.name === 'Gallery' && (
          <>
            <ImportFeedback gallery={gallery} />
            <Gallery gallery={gallery} onPreview={() => setActive(null)} />
          </>
        )}
        {active?.name === 'Watermark' && <WatermarkControls />}
        {active?.name === 'Export' && exports}
      </Dialog>
    </>
  )
}

function WideWorkspace({
  tablet,
  grid,
  gallery,
  exports,
}: {
  tablet: boolean
  grid: boolean
  gallery: ImageGallery
  exports: ReactNode
}) {
  const [panel, setPanel] = useState<'gallery' | 'watermark' | null>('gallery')
  const galleryVisible = !tablet || panel === 'gallery'
  const controlsVisible = !tablet || panel === 'watermark'

  return (
    <>
      {tablet && (
        <div className="tablet-panels">
          <Button
            variant="ghost"
            aria-expanded={galleryVisible}
            aria-controls="gallery"
            onClick={() => setPanel(galleryVisible ? null : 'gallery')}
          >
            <PanelLeft aria-hidden="true" />
            Gallery
          </Button>
          <Button
            variant="ghost"
            aria-expanded={controlsVisible}
            aria-controls="watermark"
            onClick={() => setPanel(controlsVisible ? null : 'watermark')}
          >
            Watermark
            <PanelRight aria-hidden="true" />
          </Button>
        </div>
      )}
      <div className="editor-body">
        <aside id="gallery" aria-label="Image Gallery" hidden={!galleryVisible}>
          <div className="panel-heading">
            <Images aria-hidden="true" />
            <h2>Image Gallery</h2>
            <Badge>{gallery.items.length}</Badge>
          </div>
          {galleryVisible && <Gallery gallery={gallery} />}
        </aside>
        <Preview
          grid={grid}
          active={gallery.active}
          chooseFiles={gallery.chooseFiles}
        />
        <aside id="watermark" aria-label="Watermark" hidden={!controlsVisible}>
          <div className="panel-heading">
            <SlidersHorizontal aria-hidden="true" />
            <h2>Watermark</h2>
          </div>
          <WatermarkControls />
        </aside>
      </div>
      <footer aria-label="Export">{exports}</footer>
    </>
  )
}

// Only the toolbar, controls and preview subscribe to edits. Gallery rows and the
// surrounding workspace stay mounted without rerendering on every keystroke.
function WatermarkSession({
  children,
  gallery,
}: {
  children: ReactNode
  gallery: ImageGallery
}) {
  const session = useWatermarkSession(gallery.activeId, gallery.items)
  return <WatermarkContext value={session}>{children}</WatermarkContext>
}

export default function Editor() {
  const layout = useSyncExternalStore(subscribeToLayout, getLayout)
  const [grid, setGrid] = useState(true)
  const { picker, ...gallery } = useImageGallery()
  const [request, setRequest] = useState<ExportRequest>()
  const [preferences, setPreferences] = useState<OutputPreferences>({
    quality: 90,
  })
  const exports = (
    <ExportControls
      gallery={gallery}
      review={setRequest}
      preferences={preferences}
      change={setPreferences}
    />
  )
  const [dragging, setDragging] = useState(false)
  const workspace = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    document.title = 'FrameStamp — Editor'
    workspace.current?.focus()
  }, [])

  return (
    <main
      ref={workspace}
      tabIndex={-1}
      aria-label="FrameStamp editor"
      className="editor"
      data-layout={layout}
      data-dragging={dragging}
      onDragOver={(event) => {
        event.preventDefault()
        if (request) return
        const files = event.dataTransfer.types.includes('Files')
        event.dataTransfer.dropEffect = files ? 'copy' : 'none'
        setDragging(files)
      }}
      onDragLeave={(event) => {
        if (!(
          event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)
        ))
          setDragging(false)
      }}
      onDrop={(event) => {
        setDragging(false)
        if (event.defaultPrevented) return
        event.preventDefault()
        if (request) return
        if (event.dataTransfer?.files.length)
          void gallery.addFiles(event.dataTransfer.files)
      }}
    >
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        accept={acceptedImages}
        aria-label="Choose local images"
        onChange={(event) => {
          if (event.currentTarget.files)
            void gallery.addFiles(event.currentTarget.files)
          event.currentTarget.value = ''
        }}
      />
      <WatermarkSession gallery={gallery}>
        <EditorToolbar grid={grid} onGridChange={setGrid} />
        <ImportFeedback gallery={gallery} />
        {layout === 'phone' ? (
          <>
            <Preview
              grid={grid}
              active={gallery.active}
              chooseFiles={gallery.chooseFiles}
            />
            <MobileDock gallery={gallery} exports={exports} />
          </>
        ) : (
          <WideWorkspace
            tablet={layout === 'tablet'}
            exports={exports}
            grid={grid}
            gallery={gallery}
          />
        )}
        {request && (
          <ExportDialog {...request} close={() => setRequest(undefined)} />
        )}
      </WatermarkSession>
    </main>
  )
}
