import { useEffect, useId, useRef, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'

type Props = {
  title: string
  /** Closes the popup. Called only after any discard question was answered yes. */
  onClose: () => void
  /** Header buttons shown after Cancel, such as the Save button. */
  actions?: ReactNode
  /** When given, the content is a form and a submit button in `actions` sends it. */
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void
  /** Unsaved input: closing asks first so it is never lost by accident. */
  dirty?: boolean
  /** Saving or importing: the popup cannot be closed until it finishes. */
  busy?: boolean
  error?: string
  cancelLabel?: string
  size?: 'wide' | 'narrow'
  children: ReactNode
}

const FIRST_FIELD = 'input, select, textarea, button'

export default function AdminDialog({
  title, onClose, actions, onSubmit, dirty = false, busy = false, error, cancelLabel = 'Cancel', size = 'wide', children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  // showModal() puts the popup above the page with a backdrop, keeps keyboard
  // focus inside it and makes the rest of the page inert until it closes.
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    // Start typing in the first field rather than on the Cancel button.
    bodyRef.current?.querySelector<HTMLElement>(FIRST_FIELD)?.focus()
    return () => dialog?.close()
  }, [])

  const requestClose = () => {
    if (busy) return
    if (dirty && !window.confirm('Discard what you entered?')) return
    onClose()
  }

  // Escape is handled here rather than left to the browser, so unsaved input
  // is never thrown away without asking.
  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    requestClose()
  }

  const content = (
    <>
      <div className="admin-dialog-head">
        <h3 id={titleId}>{title}</h3>
      </div>
      <div className="admin-dialog-body" ref={bodyRef}>{children}</div>
      {/* Below the fields and always in view, so the error sits right above the button that caused it. */}
      {error && <div className="err admin-dialog-err" role="alert">{error}</div>}
      <div className="admin-dialog-foot">
        <button className="btn ghost" type="button" onClick={requestClose} disabled={busy}>{cancelLabel}</button>
        {actions}
      </div>
    </>
  )

  return (
    <dialog
      ref={ref}
      className={size === 'narrow' ? 'admin-dialog narrow' : 'admin-dialog'}
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      onCancel={e => { e.preventDefault(); requestClose() }}
    >
      {onSubmit ? <form onSubmit={onSubmit}>{content}</form> : <div className="admin-dialog-frame">{content}</div>}
    </dialog>
  )
}
