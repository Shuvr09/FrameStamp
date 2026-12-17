import type { ComponentProps } from 'react'
import { LoaderCircle } from 'lucide-react'

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'
  loading?: boolean
}

export function Button({
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy']}
      data-variant={variant}
      className={`button ${className}`}
    >
      {loading && (
        <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
      )}
      {children}
    </button>
  )
}
