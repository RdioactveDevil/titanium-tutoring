'use client'
import { useSyncExternalStore } from 'react'

const never = () => () => {}

/**
 * Submit button that stays off until the page's scripts are running. Without them the browser
 * would reload the page, send nothing, and could put the family's details in the address bar.
 * If they never load, a note (delayed in CSS, see .send-fallback) points to email instead.
 */
export default function SendButton({ className, sending, children }: { className: string; sending: boolean; children: React.ReactNode }) {
  const ready = useSyncExternalStore(never, () => true, () => false)
  return (
    <>
      <button type="submit" className={className} disabled={!ready || sending}>{sending ? 'Sending…' : children}</button>
      {!ready && (
        <p className="send-fallback">Can&apos;t press the button? Email us at <a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a> instead.</p>
      )}
    </>
  )
}
