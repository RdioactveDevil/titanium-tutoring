/**
 * Sends a public enquiry form to Formspree (email) and to the back office at the same time.
 * True if either one accepted it. Field names must match enquiryFromForm in lib/office/enquiry.
 */
export async function sendEnquiry(data: FormData): Promise<boolean> {
  const [formspree, intake] = await Promise.allSettled([
    fetch('https://formspree.io/f/mjgjorqe', {
      method: 'POST',
      body: data,
      headers: { Accept: 'application/json' },
    }),
    fetch('/api/enquiries', { method: 'POST', body: data, signal: AbortSignal.timeout(8000) }),
  ])
  if (formspree.status === 'fulfilled' && !formspree.value.ok) {
    const text = await formspree.value.text().catch(() => '')
    let body: unknown = {}
    try { body = JSON.parse(text) } catch { body = { _raw: text } }
    console.error('Formspree submission failed', formspree.value.status, body)
  } else if (formspree.status === 'rejected') {
    console.error('Formspree fetch threw an exception', formspree.reason)
  }
  if (intake.status === 'fulfilled' && !intake.value.ok) console.error('Enquiry intake failed', intake.value.status)
  else if (intake.status === 'rejected') console.error('Enquiry intake fetch threw an exception')
  const ok = (r: PromiseSettledResult<Response>) => r.status === 'fulfilled' && r.value.ok
  return ok(formspree) || ok(intake)
}
