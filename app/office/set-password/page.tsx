import { redirect } from 'next/navigation'
import { createOfficeClient } from '@/lib/office/supabase/server'
import AuthForm from '../AuthForm'

// Reached from an email link (first sign-in or password reset). Any signed-in user may set
// their own password here, including a brand-new invited user.
export default async function SetPasswordPage() {
  const supabase = await createOfficeClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) redirect('/office/login?error=confirm')
  return <AuthForm mode="set-password" />
}
