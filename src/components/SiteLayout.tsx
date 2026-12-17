import { Aperture, ArrowUpRight, Menu, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { ThemePicker } from './ThemePicker'
import { Button } from './ui/Button'

// Only configure this after checking ownership and the public repository URL.
const repository: string | undefined = import.meta.env.VITE_VERIFIED_GITHUB_URL
const github =
  repository &&
  /^https:\/\/github\.com\/[\w-]+\/(?!\.{1,2}\/?$)[\w.-]+\/?$/.test(repository)
    ? repository
    : undefined

const navigation = [
  { label: 'Home', to: '/' },
  { label: 'Editor', to: '/editor' },
  { label: 'Features', to: '/#features' },
  { label: 'About', to: '/about' },
]

function Brand() {
  return (
    <Link to="/" className="brand">
      <Aperture
        aria-hidden="true"
        className="text-primary [--icon-size:2rem]"
      />
      FrameStamp
    </Link>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const { pathname, hash } = useLocation()
  const current = hash === '#features' ? '/#features' : pathname
  const Icon = open ? X : Menu

  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          setOpen(false)
          trigger.current?.focus()
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <div className="site-width header-row">
        <Brand />
        <Button
          ref={trigger}
          variant="ghost"
          className="icon-button menu-trigger"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => setOpen(!open)}
        >
          <Icon aria-hidden="true" />
        </Button>
        <nav id="navigation" data-open={open} aria-label="Main">
          {navigation.map(({ label, to }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              aria-current={
                current === to
                  ? to.includes('#')
                    ? 'location'
                    : 'page'
                  : undefined
              }
            >
              {label}
            </Link>
          ))}
          {github && (
            <a href={github}>
              GitHub <ArrowUpRight aria-hidden="true" />
            </a>
          )}
        </nav>
        <div className="header-tools">
          <ThemePicker compact />
          <Link
            className="button header-cta"
            data-variant="outline"
            to="/editor"
          >
            Open editor <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-width">
        <div className="cluster justify-between gap-6">
          <Brand />
          <nav className="cluster gap-x-6 gap-y-3" aria-label="Footer">
            {navigation.map(({ to, label }) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
            <Link to="/#privacy">Privacy</Link>
            <Link to="/#faq">FAQ</Link>
            {github ? (
              <a href={github}>GitHub ↗</a>
            ) : (
              <span>GitHub (not linked)</span>
            )}
          </nav>
        </div>
        <div className="cluster mt-7 justify-between border-t border-line pt-5 text-label text-muted">
          <span>© {new Date().getFullYear()} FrameStamp</span>
          <span>Developed By Suvra Chandra Das</span>
        </div>
      </div>
    </footer>
  )
}

export function SiteLayout() {
  const { pathname, hash, key } = useLocation()
  useLayoutEffect(() => {
    const title =
      pathname === '/'
        ? 'Free Photo Watermark Editor'
        : (navigation.find((item) => item.to === pathname)?.label ??
          'Page not found')
    document.title = `FrameStamp — ${title}`
    const section = hash && document.getElementById(hash.slice(1))
    if (section) {
      section.focus({ preventScroll: true })
      section.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
      if (key !== 'default')
        document.getElementById('content')?.focus({ preventScroll: true })
    }
  }, [pathname, hash, key])

  return (
    <div className="site flex min-h-dvh flex-col">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Header />
      <main tabIndex={-1} id="content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
