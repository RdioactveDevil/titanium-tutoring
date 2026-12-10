'use client'

import { useState } from 'react'
import ActionForm, { type OfficeAction } from '../../ActionForm'

/** A delete button that needs a second click ("Delete?") before it submits; errors show via ActionForm. */
export default function ConfirmDelete({ action, label = 'Delete' }: { action: OfficeAction; label?: string }) {
  const [armed, setArmed] = useState(false)
  if (!armed) {
    return <button type="button" className="office-btn office-btn-ghost" onClick={() => setArmed(true)}>{label}</button>
  }
  return (
    <span className="office-inline">
      <ActionForm action={action} submitLabel="Delete?" className="office-inline">{null}</ActionForm>
      <button type="button" className="office-btn office-btn-ghost" onClick={() => setArmed(false)}>Cancel</button>
    </span>
  )
}
