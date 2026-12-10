import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/office/auth'
import { receiptUrl } from '@/lib/office/receipt-url'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin()
  const { id } = await params
  if (!UUID.test(id)) return new NextResponse('Not found', { status: 404 })
  const { data } = await supabase.from('expenses').select('receipt_path').eq('id', id).maybeSingle()
  if (!data?.receipt_path) return new NextResponse('Not found', { status: 404 })
  const url = await receiptUrl(data.receipt_path)
  if (!url) return new NextResponse('Not found', { status: 404 })
  const res = NextResponse.redirect(url, 302)
  res.headers.set('Cache-Control', 'no-store')
  return res
}
