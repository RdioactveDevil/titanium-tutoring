'use client'

import { useActionState } from 'react'

export type ActionState = { error?: string; message?: string }
export type OfficeAction = (prev: ActionState, formData: FormData) => Promise<ActionState>

/** A form wired to a server action, with error/success display. */
export default function ActionForm({
  action, children, submitLabel, className = 'office-form',
}: { action: OfficeAction; children: React.ReactNode; submitLabel: string; className?: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {})
  return (
    <form className={className} action={formAction}>
      {children}
      <div className="office-form-actions">
        <button className="office-btn" type="submit" disabled={pending}>{pending ? 'Saving…' : submitLabel}</button>
        {state.error && <p className="office-alert" role="alert">{state.error}</p>}
        {state.message && <p className="office-ok" role="status">{state.message}</p>}
      </div>
    </form>
  )
}
