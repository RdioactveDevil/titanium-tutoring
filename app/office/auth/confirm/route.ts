import { NextResponse, type NextRequest } from 'next/server'
import { confirmType, safeNext } from '@/lib/office/auth-flow'
import { createOfficeClient } from '@/lib/office/supabase/server'

// Email links (sign-up confirmation, magic link, password reset) land here.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const tokenHash = searchParams.get('token_hash')
  const type = confirmType(searchParams.get('type'))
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
