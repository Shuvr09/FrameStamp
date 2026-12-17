import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

export function Card({ className = '', ...props }: ComponentProps<'div'>) {
  return <div {...props} className={`card ${className}`} />
}

export function Badge({
  tone = 'neutral',
  className = '',
  ...props
}: ComponentProps<'span'> & {
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger'
}) {
  return <span {...props} data-tone={tone} className={`badge ${className}`} />
}

export function Progress({ label, value }: { label: string; value: number }) {
  const percent = Math.min(100, Math.max(0, value))
  return (
    <label className="field">
      <span className="flex justify-between gap-2">
        {label}
        <span aria-hidden="true" className="font-mono text-muted">
          {Math.round(percent)}%
        </span>
      </span>
      <progress className="progress" max={100} value={percent} />
    </label>
  )
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-muted">
      <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
      {label}
    </span>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className = '',
}: {
  icon: LucideIcon
  title: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={`grid justify-items-center gap-2 px-4 py-6 text-center ${className}`}
    >
      <Icon className="mb-1 text-muted [--icon-size:2rem]" aria-hidden="true" />
      <p className="font-semibold">{title}</p>
      {children && <div className="max-w-sm text-muted">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
