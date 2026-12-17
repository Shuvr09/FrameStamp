import { useState } from 'react'
import { Switch } from './ui/Fields'
import alps from '../assets/photos/alps.webp'
import shore from '../assets/photos/shore.webp'
import forest from '../assets/photos/forest.webp'

const samples = [
  {
    src: alps,
    name: 'Alps',
    alt: 'Last sunlight on the snowy peaks of the Austrian Alps',
  },
  {
    src: shore,
    name: 'Coast',
    alt: 'White waves rolling onto a rocky beach at dusk',
  },
  {
    src: forest,
    name: 'Forest',
    alt: 'Pines emerging from golden morning mist',
  },
]

function Signature() {
  return (
    <span className="signature" aria-hidden="true">
      FrameStamp
      <span>Photography</span>
    </span>
  )
}

export function SamplePhoto() {
  const [active, setActive] = useState(samples[0])
  const [marked, setMarked] = useState(true)
  return (
    <figure className="demo" aria-label="Sample watermark comparison">
      <div className="sample-photo">
        <img
          src={active.src}
          alt={active.alt}
          width="1500"
          height="1000"
          fetchPriority="high"
        />
        {marked && <Signature />}
      </div>
      <figcaption className="filmstrip">
        <div className="thumbnails" role="group" aria-label="Sample photos">
          {samples.map((photo) => (
            <button
              type="button"
              key={photo.src}
              aria-label={`Show ${photo.name} sample`}
              aria-pressed={active === photo}
              onClick={() => setActive(photo)}
            >
              <img src={photo.src} alt="" width="60" height="40" />
            </button>
          ))}
        </div>
        <Switch
          label="Watermark"
          checked={marked}
          onChange={(event) => setMarked(event.target.checked)}
        />
      </figcaption>
    </figure>
  )
}

export function WorkspacePreview() {
  return (
    <figure className="workspace" aria-labelledby="workspace-label">
      <figcaption id="workspace-label">
        <span>Editor preview</span>
        <span className="text-caption text-muted">Illustration only</span>
      </figcaption>
      <div aria-hidden="true" className="mock-editor">
        <div className="mock-canvas">
          <div className="sample-photo">
            <img src={forest} alt="" width="1360" height="906" loading="lazy" />
            <Signature />
          </div>
          <div className="mock-strip">
            {samples.map((photo) => (
              <img key={photo.src} src={photo.src} alt="" loading="lazy" />
            ))}
          </div>
        </div>
        <div className="mock-panel">
          <strong>Watermark</strong>
          <div className="mock-tabs">
            <span>Text</span>
            <span>Logo</span>
          </div>
          <span className="mock-text">FrameStamp</span>
          <div>
            Opacity <span>85%</span>
          </div>
          <div className="mock-line" />
          <div>
            Size <span>32%</span>
          </div>
          <div className="mock-line short" />
          <span>Position</span>
          <div className="mock-position">
            {Array.from({ length: 9 }, (_, index) => (
              <i key={index} />
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only">
        An illustration of a forest photograph beside controls for watermark
        text, logo, opacity, size and position. Open the editor to use these
        controls.
      </p>
    </figure>
  )
}

export function CoastPhoto() {
  return (
    <img
      className="coast"
      src={shore}
      alt="Sea foam tracing the edge of the shoreline"
      width="1200"
      height="675"
      loading="lazy"
    />
  )
}
