import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { createOfficeClient } from '@/lib/office/supabase/server'

// Only same-origin relative paths under /office are allowed.
function safeNext(next: string | null): string {
  if (next && next.startsWith('/office') && !next.startsWith('//') && !next.includes('\\')) return next
  return '/office'
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const code = searchParams.get('code')
  const next = safeNext(searchParams.get('next'))

  const supabase = await createOfficeClient()
  let ok = false
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    ok = !error
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    ok = !error
  }

  return NextResponse.redirect(new URL(ok ? next : '/office/login?error=confirm', origin))
}
