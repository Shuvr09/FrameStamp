import { useId, type ComponentProps, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

type FieldProps = {
  label: string
  hint?: string
  error?: string
  id?: string
  'aria-describedby'?: string
}

function useField({
  id,
  label,
  hint,
  error,
  'aria-describedby': describedBy,
}: FieldProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const messageId = `${controlId}-message`
  const description = [describedBy, (error || hint) && messageId]
    .filter(Boolean)
    .join(' ')

  return {
    control: {
      id: controlId,
      'aria-describedby': description || undefined,
      ...(error && { 'aria-invalid': true }),
    },
    label: <label htmlFor={controlId}>{label}</label>,
    message: (error || hint) && (
      <span
        id={messageId}
        className={
          error ? 'text-caption text-danger' : 'text-caption text-muted'
        }
        role={error ? 'alert' : undefined}
      >
        {error || hint}
      </span>
    ),
  }
}

type TextProps = Omit<ComponentProps<'input'>, 'type'> &
  FieldProps & {
    type?: 'text' | 'search' | 'number' | 'email' | 'url' | 'password' | 'tel'
  }

export function Input({
  label,
  hint,
  error,
  className = '',
  ...props
}: TextProps) {
  const field = useField({ ...props, label, hint, error })
  return (
    <div className="field">
      {field.label}
      <input {...props} {...field.control} className={`control ${className}`} />
      {field.message}
    </div>
  )
}

export function Textarea({
  label,
  hint,
  error,
  className = '',
  ...props
}: ComponentProps<'textarea'> & FieldProps) {
  const field = useField({ ...props, label, hint, error })
  return (
    <div className="field">
      {field.label}
      <textarea
        rows={3}
        {...props}
        {...field.control}
        className={`control ${className}`}
      />
      {field.message}
    </div>
  )
}

export function Select({
  label,
  hint,
  error,
  className = '',
  ...props
}: Omit<ComponentProps<'select'>, 'multiple' | 'size'> & FieldProps) {
  const field = useField({ ...props, label, hint, error })
  return (
    <div className="field">
      {field.label}
      <div className="relative">
        <select
          {...props}
          {...field.control}
          className={`control ${className}`}
        />
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
        />
      </div>
      {field.message}
    </div>
  )
}

type SliderProps = Omit<
  ComponentProps<'input'>,
  'type' | 'value' | 'defaultValue'
> & {
  label: string
  value: number
  valueText?: string
}

export function Slider({
  label,
  value,
  valueText,
  className = '',
  ...props
}: SliderProps) {
  const id = useId()
  return (
    <div className="field">
      <div className="flex justify-between gap-2">
        <label htmlFor={props.id ?? id}>{label}</label>
        <span aria-hidden="true" className="font-mono text-muted">
          {valueText ?? value}
        </span>
      </div>
      <input
        id={id}
        {...props}
        type="range"
        value={value}
        aria-valuetext={valueText}
        className={`slider ${className}`}
      />
    </div>
  )
}

type ChoiceProps = Omit<ComponentProps<'input'>, 'type' | 'role'> & {
  label: ReactNode
}

export function Checkbox({ label, className = '', ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...props} type="checkbox" className={`checkbox ${className}`} />
      {label}
    </label>
  )
}

export function Switch({ label, className = '', ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input
        {...props}
        type="checkbox"
        role="switch"
        className={`switch ${className}`}
      />
      {label}
    </label>
  )
}
