import * as Menu from '@radix-ui/react-dropdown-menu'
import * as Tip from '@radix-ui/react-tooltip'
import { X } from 'lucide-react'
import {
  useId,
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react'
import { Button } from './Button'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  className?: string
  descriptionId?: string
  closeLabel?: string
  focusHeading?: boolean
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  className = '',
  descriptionId,
  closeLabel = 'Close dialog',
  focusHeading = false,
}: DialogProps) {
  const heading = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || !open) return
    element.showModal()
    return () => element.close()
  }, [open])

  useLayoutEffect(() => {
    // Multi-step dialogs replace their focused action when the step changes.
    if (open && focusHeading) titleRef.current?.focus()
  }, [open, focusHeading, title])

  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      aria-describedby={descriptionId}
      className={`dialog ${className}`}
      onClose={(event) => {
        event.stopPropagation()
        if (open && !ref.current?.open) onClose()
      }}
      onCancel={(event) => {
        event.stopPropagation()
        event.preventDefault()
        onClose()
      }}
    >
      <div className="dialog-heading flex items-center justify-between gap-3">
        <h2
          ref={titleRef}
          tabIndex={focusHeading ? -1 : undefined}
          id={heading}
          className="text-heading font-semibold"
        >
          {title}
        </h2>
        <Button
          variant="ghost"
          aria-label={closeLabel}
          className="icon-button"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      {children}
    </dialog>
  )
}

export function Tooltip({
  label,
  children,
}: {
  label: string
  children: ReactElement
}) {
  return (
    <Tip.Provider delayDuration={350}>
      <Tip.Root>
        <Tip.Trigger asChild>{children}</Tip.Trigger>
        <Tip.Portal>
          <Tip.Content sideOffset={8} collisionPadding={12} className="tooltip">
            {label}
          </Tip.Content>
        </Tip.Portal>
      </Tip.Root>
    </Tip.Provider>
  )
}

export function Dropdown({
  trigger,
  children,
}: {
  trigger: ReactElement
  children: ReactNode
}) {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="dropdown"
        >
          {children}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

export const DropdownItem = Menu.Item
