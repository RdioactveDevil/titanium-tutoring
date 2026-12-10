import { requireAdmin } from './auth'

const SIGNED_URL_SECONDS = 60

/**
 * Server-only (kept out of the 'use server' actions file so it is never a client-callable endpoint).
 * Returns a short-lived signed URL for a receipt in the private bucket, or null.
 */
export async function receiptUrl(path: string): Promise<string | null> {
  const { supabase } = await requireAdmin()
  if (!path.startsWith('receipts/') || path.includes('..')) return null
  const { data, error } = await supabase.storage.from('receipts').createSignedUrl(path, SIGNED_URL_SECONDS)
  if (error || !data?.signedUrl) return null
  return data.signedUrl
}
