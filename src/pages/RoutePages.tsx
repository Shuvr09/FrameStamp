import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import forest from '../assets/photos/forest.webp'

export function About() {
  return (
    <article className="site-width site-section about">
      <div className="about-intro">
        <div>
          <p className="eyebrow">The studio</p>
          <h1 className="route-title">About FrameStamp</h1>
          <p className="intro">
            FrameStamp is a free browser editor for photographers. Add a
            signature to a single portrait or apply your studio logo across a
            collection. You can position each watermark and download full-size
            copies without creating an account.
          </p>
          <div className="cluster">
            <Link className="button" data-variant="primary" to="/editor">
              Open editor <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="button" data-variant="outline" to="/#privacy">
              Our privacy approach
            </Link>
          </div>
        </div>
        <img
          src={forest}
          width="1360"
          height="906"
          alt="Pines in warm morning mist"
        />
      </div>
      <section aria-labelledby="privacy-title" className="about-privacy">
        <div>
          <p className="eyebrow">Privacy</p>
          <h2 id="privacy-title">What happens to your files?</h2>
        </div>
        <dl>
          <dt>While you edit</dt>
          <dd>
            Your browser reads photos and logos locally. FrameStamp never sends
            them, their filenames or their metadata to a server.
          </dd>
          <dt>When you export</dt>
          <dd>
            Your original files stay unchanged. Copies omit the original EXIF
            and GPS data. Your browser may write new metadata. Check visible
            details, filenames and ZIP timestamps before sharing.
          </dd>
          <dt>When you leave</dt>
          <dd>
            Leaving or reloading the editor clears the gallery, logos and undo
            history. Download any copies you want to keep first. Only your theme
            preference is saved in browser storage.
          </dd>
        </dl>
      </section>
    </article>
  )
}

export function NotFound() {
  return (
    <div className="site-width site-section stack justify-items-start">
      <h1 className="route-title">Page not found</h1>
      <Link to="/" className="button" data-variant="primary">
        Back to Home
      </Link>
    </div>
  )
}
