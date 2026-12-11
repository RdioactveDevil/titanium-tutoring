'use client'

import { useState } from 'react'
import ActionForm, { type OfficeAction } from './ActionForm'

/**
 * A button that needs a second click before it submits; errors show via ActionForm.
 * Used for deletes and other changes that are hard to undo (the confirm text says what happens).
 */
export default function ConfirmDelete({ action, label = 'Delete', confirmLabel = 'Delete?', note }: {
  action: OfficeAction
  label?: string
  confirmLabel?: string
  /** Shown next to the confirm button, e.g. what else the change does. */
  note?: string
}) {
  const [armed, setArmed] = useState(false)
  if (!armed) {
    return <button type="button" className="office-btn office-btn-ghost" onClick={() => setArmed(true)}>{label}</button>
  }
  return (
    <span className="office-inline">
      {note && <span className="office-muted">{note}</span>}
      <ActionForm action={action} submitLabel={confirmLabel} className="office-inline">{null}</ActionForm>
      <button type="button" className="office-btn office-btn-ghost" onClick={() => setArmed(false)}>Cancel</button>
    </span>
  )
}
