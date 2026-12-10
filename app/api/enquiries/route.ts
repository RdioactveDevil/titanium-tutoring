import { createClient } from '@supabase/supabase-js'
import { createRateLimiter, enquiryFromForm } from '@/lib/office/enquiry'

const MAX_BYTES = 20 * 1024
const allow = createRateLimiter(5, 10 * 60 * 1000)

export async function POST(request: Request) {
  const fwd = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip = fwd || request.headers.get('x-real-ip')?.trim() || 'unknown'
  if (!allow(ip)) return Response.json({ ok: false }, { status: 429 })

  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > MAX_BYTES) return Response.json({ ok: false }, { status: 413 })
  const raw = await request.text()
  if (new TextEncoder().encode(raw).length > MAX_BYTES) return Response.json({ ok: false }, { status: 413 })

  const type = request.headers.get('content-type') ?? ''
  let fields: Record<string, string> = {}
  try {
    if (type.includes('application/json')) {
      const body: unknown = JSON.parse(raw)
      if (body && typeof body === 'object' && !Array.isArray(body)) {
        for (const [k, v] of Object.entries(body)) if (typeof v === 'string') fields[k] = v
      }
    } else {
      const params = new URLSearchParams(
        type.includes('multipart/form-data')
          ? [...(await new Request(request.url, { method: 'POST', headers: { 'content-type': type }, body: raw }).formData()).entries()]
              .filter((e): e is [string, string] => typeof e[1] === 'string')
          : raw,
      )
      fields = Object.fromEntries(params.entries())
    }
  } catch {
    return Response.json({ ok: false }, { status: 400 })
  }

  const parsed = enquiryFromForm(fields)
  if (!parsed.ok) {
    if (parsed.reason === 'honeypot') return Response.json({ ok: true })
    return Response.json({ ok: false }, { status: 400 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
  const { error } = await supabase.rpc('submit_enquiry', { p: parsed.value })
  if (error) {
    // Never log the payload: it holds names, emails and phone numbers.
    console.error('submit_enquiry failed', error.code ?? 'unknown')
    return Response.json({ ok: false }, { status: error.message.includes('invalid enquiry') ? 400 : 500 })
  }
  return Response.json({ ok: true })
}
