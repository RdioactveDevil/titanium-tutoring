'use client'

import { useState } from 'react'
import { createBrowserOfficeClient } from '@/lib/office/supabase/browser'
import { fitWithin, gstIncluded, MAX_RECEIPT_BYTES, receiptPath } from '@/lib/office/receipt'
import { parseDollarsToCents } from '@/lib/office/validation'
import { addExpense, attachReceipt } from './actions'

type Upload = { blob: Blob; fileName: string; contentType: string }

/** Validate the picked file and shrink photos to a JPEG; PDFs pass through unchanged. Throws a user-facing message. */
async function prepareReceipt(file: File): Promise<Upload> {
  // Some phones and file pickers give PDFs an empty MIME type; trust the extension then.
  if (file.type === 'application/pdf' || (file.type === '' && /\.pdf$/i.test(file.name))) {
    if (file.size > MAX_RECEIPT_BYTES) throw new Error('That PDF is over 5 MB. Please choose a smaller file.')
    return { blob: file, fileName: file.name, contentType: 'application/pdf' }
  }
  if (!file.type.startsWith('image/')) throw new Error('Receipts must be a photo or a PDF.')
  let bitmap: ImageBitmap
  try {
    // Apply the photo's EXIF rotation so receipts aren't stored sideways.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error("This browser can't read that image (HEIC photos often can't be read outside Safari). Please choose a JPEG or PDF.")
  }
  try {
    const { w, h } = fitWithin(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error("This browser can't process that image. Please choose a PDF instead.")
    ctx.fillStyle = '#fff' // JPEG has no alpha; avoid black backgrounds on transparent PNGs
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(bitmap, 0, 0, w, h)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.8))
    if (!blob) throw new Error("This browser can't process that image. Please choose a PDF instead.")
    if (blob.size > MAX_RECEIPT_BYTES) throw new Error('That image is still over 5 MB after shrinking. Please choose a smaller file.')
    return { blob, fileName: file.name.replace(/\.[^.]*$/, '') + '.jpg', contentType: 'image/jpeg' }
  } finally {
    bitmap.close()
  }
}

export default function ExpenseForm({ categories, today }: { categories: { id: string; name: string }[]; today: string }) {
  const [amount, setAmount] = useState('')
  const [gst, setGst] = useState('')
  const [pending, setPending] = useState(false)
  const [state, setState] = useState<{ error?: string; message?: string }>({})

  function fillGst() {
    const cents = parseDollarsToCents(amount)
    if (cents === null || cents <= 0) { setState({ error: 'Enter the amount first' }); return }
    const g = gstIncluded(cents)
    setGst(`${Math.floor(g / 100)}.${String(g % 100).padStart(2, '0')}`)
    setState({})
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const picked = fd.get('receipt')
    fd.delete('receipt')
    setPending(true)
    setState({})
    try {
      // Check the file first so a bad pick doesn't leave a half-finished expense behind.
      let upload: Upload | null = null
      if (picked instanceof File && picked.size > 0) {
        try { upload = await prepareReceipt(picked) } catch (err) { setState({ error: (err as Error).message }); return }
      }
      const res = await addExpense(fd)
      if (res.error || !res.id) { setState({ error: res.error ?? 'Could not save. Please try again.' }); return }
      let problem: string | null = null
      if (upload) {
        const path = receiptPath(res.id, upload.fileName)
        const { error } = await createBrowserOfficeClient().storage.from('receipts').upload(path, upload.blob, { upsert: false, contentType: upload.contentType })
        if (error) problem = error.message
        else {
          const att = await attachReceipt(res.id, path)
          if (att.error) problem = att.error
        }
      }
      form.reset()
      setAmount('')
      setGst('')
      setState(problem ? { error: `Expense saved, but the receipt didn't upload: ${problem}` } : { message: upload ? 'Expense saved with receipt.' : 'Expense saved.' })
    } catch {
      setState({ error: 'Could not save. Please try again.' })
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="office-form" onSubmit={onSubmit}>
      <div className="office-form-grid">
        <label>Date<input name="spent_on" type="date" defaultValue={today} required /></label>
        <label>Amount ($)<input name="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
        <label>GST ($)
          <span className="office-inline">
            <input name="gst" inputMode="decimal" value={gst} onChange={(e) => setGst(e.target.value)} placeholder="0.00" />
            <button type="button" className="office-btn office-btn-ghost" onClick={fillGst}>GST included</button>
          </span>
        </label>
        <label>Category
          <select name="category_id" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Supplier<input name="supplier" maxLength={120} /></label>
        <label>Note<input name="note" maxLength={500} /></label>
        <label>Receipt (photo or PDF, optional)<input name="receipt" type="file" accept="image/*,application/pdf,.pdf" /></label>
      </div>
      <div className="office-form-actions">
        <button className="office-btn" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Add expense'}</button>
        {state.error && <p className="office-alert" role="alert">{state.error}</p>}
        {state.message && <p className="office-ok" role="status">{state.message}</p>}
      </div>
    </form>
  )
}
