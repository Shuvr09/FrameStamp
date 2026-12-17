import { Link } from 'react-router'
import {
  ArrowDown,
  ArrowRight,
  Check,
  Download,
  Eye,
  ImageDown,
  Layers,
  LockKeyhole,
  PenTool,
  Plus,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import {
  CoastPhoto,
  SamplePhoto,
  WorkspacePreview,
} from '../components/SamplePhoto'

const features = [
  [
    Layers,
    'Batch watermarking',
    'Apply one signature across a whole collection.',
  ],
  [
    PenTool,
    'Text and logo customization',
    'Choose your type, logo, size, position and opacity.',
  ],
  [Eye, 'Live preview', 'See each adjustment on the photograph as you work.'],
  [
    ShieldCheck,
    'Local image processing',
    'Keep every edit inside your browser.',
  ],
  [
    ImageDown,
    'Multiple export formats',
    'Choose the right file format for each destination.',
  ],
] as const

const steps = [
  [
    Upload,
    'Choose photographs',
    'Open one photo or a collection from your device.',
  ],
  [
    PenTool,
    'Customize watermark',
    'Add text or a logo, then adjust the size, transparency and placement.',
  ],
  [
    Eye,
    'Preview results',
    'Review the watermark on each shot, from landscapes to portraits.',
  ],
  [
    Download,
    'Export photographs',
    'Download separate copies individually or together in a ZIP file.',
  ],
] as const

const questions = [
  [
    'Can I edit my photos today?',
    'You can customize a text watermark or add a local logo, then download a full-size photo or a ZIP of the collection.',
  ],
  [
    'Is FrameStamp free?',
    'Yes. You can watermark and export photos for free without an account.',
  ],
  [
    'Will my photos be uploaded to a server?',
    'No. The gallery reads images directly on your device. Photos and filenames stay in your browser and are cleared when you leave the editor or reload the page.',
  ],
  [
    'Will my original files or resolution change?',
    'FrameStamp creates new copies at the original pixel dimensions. Exports omit original EXIF and GPS data. The browser may add its own metadata.',
  ],
  [
    'Can I use my own logo?',
    'Yes. Choose Logo in the editor and select a PNG, JPEG or WebP file. Use a transparent PNG to let the photograph show through the background of your logo.',
  ],
  [
    'Which formats are supported?',
    'Import JPEG, PNG and WebP files up to 50 MiB each. Export options depend on your browser. PNG and WebP preserve transparency. JPEG fills transparent areas with white.',
  ],
]

export function Home() {
  return (
    <>
      <section className="site-width hero" aria-labelledby="headline">
        <div className="hero-copy">
          <p className="eyebrow">Browser-based editor</p>
          <h1 id="headline">
            Your photos. <em>Your signature.</em>
          </h1>
          <p className="intro">
            Add a signature or logo to your photos. Export a single image or an
            entire collection for free, right in your browser.
          </p>
          <div className="hero-actions">
            <Link
              className="button"
              data-variant="primary"
              to="/editor"
              aria-describedby="editor-status"
            >
              Start Editing <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="button" data-variant="outline" to="/#features">
              Explore Features <ArrowDown aria-hidden="true" />
            </Link>
          </div>
          <span id="editor-status" className="sr-only">
            Watermark and export your photographs locally.
          </span>
          <p className="privacy-note">
            <LockKeyhole aria-hidden="true" />
            Photos stay on your device. No account required.
          </p>
        </div>
        <SamplePhoto />
      </section>

      <section
        id="features"
        tabIndex={-1}
        className="site-section shaded"
        aria-labelledby="tools"
      >
        <div className="site-width feature-layout">
          <div>
            <p className="eyebrow">Editing tools</p>
            <h2 id="tools">Inside the studio</h2>
            <ul className="feature-list">
              {features.map(([Icon, title, description]) => (
                <li key={title}>
                  <Icon aria-hidden="true" />
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <WorkspacePreview />
        </div>
      </section>

      <section className="site-section site-width" aria-labelledby="how">
        <p className="eyebrow">Workflow</p>
        <h2 id="how">How it works</h2>
        <ol className="steps">
          {steps.map(([Icon, title, description], index) => (
            <li key={title}>
              <div>
                <Icon aria-hidden="true" />
                <span aria-hidden="true">0{index + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="privacy"
        tabIndex={-1}
        className="site-width privacy-section"
        aria-labelledby="privacy-heading"
      >
        <CoastPhoto />
        <div>
          <p className="eyebrow">Privacy by design</p>
          <h2 id="privacy-heading">Your files stay yours.</h2>
          <ul>
            {[
              'Photos and logos stay on your device.',
              'No sign-up or account required.',
              'Downloads preserve your original pixel dimensions.',
            ].map((line) => (
              <li key={line}>
                <Check aria-hidden="true" />
                {line}
              </li>
            ))}
          </ul>
          <Link className="privacy-link" to="/about">
            How FrameStamp handles your files <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section
        id="faq"
        tabIndex={-1}
        className="site-section site-width faq"
        aria-labelledby="faq-title"
      >
        <div>
          <p className="eyebrow">FAQ</p>
          <h2 id="faq-title">Frequently asked questions</h2>
        </div>
        <div>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <Plus aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
