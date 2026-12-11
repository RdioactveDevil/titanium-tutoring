'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { emailInput, LINK_SENT, RESET_SENT, SET_PASSWORD_NEXT, setPasswordInput } from '@/lib/office/auth-flow'
import { createOfficeClient } from '@/lib/office/supabase/server'

export type AuthState = { error?: string; message?: string }

const loginSchema = z.object({
  email: emailInput,
  password: z.string().min(1).max(200),
})

/** Where email links send people back to: /office/auth/confirm, then the set-password step. */
async function confirmUrl(): Promise<string> {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? (host?.startsWith('localhost') ? 'http' : 'https')
  const origin = host ? `${proto}://${host}` : ''
  return `${origin}/office/auth/confirm?next=${encodeURIComponent(SET_PASSWORD_NEXT)}`
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({ email: formData.get('email'), password: formData.get('password') })
  if (!parsed.success) return { error: 'Email or password is incorrect' }

  const supabase = await createOfficeClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { error: 'Email or password is incorrect' }

  redirect('/office')
}

/**
 * Email-only sign-up: sends a sign-in link. The database only accepts invited emails and never
 * keeps a password chosen before the email is confirmed, so the password is set after the link.
 * The reply is the same whether or not the email was invited.
 */
export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = emailInput.safeParse(formData.get('email'))
  if (!email.success) return { error: 'Enter a valid email address' }

  const supabase = await createOfficeClient()
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { shouldCreateUser: true, emailRedirectTo: await confirmUrl() },
  })
  // Uninvited emails fail inside the database; never tell the visitor which case it was.
  if (error && error.status === 429) return { error: 'Too many requests. Please wait a few minutes and try again.' }
  return { message: LINK_SENT }
}

/** "Forgot password?": always the same reply, whether or not the email has an account. */
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = emailInput.safeParse(formData.get('email'))
  if (!email.success) return { error: 'Enter a valid email address' }

  const supabase = await createOfficeClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: await confirmUrl() })
  if (error && error.status === 429) return { error: 'Too many requests. Please wait a few minutes and try again.' }
  return { message: RESET_SENT }
}

/** Sets the signed-in user's password (first sign-in after the email link, or after a reset). */
export async function setPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = setPasswordInput.safeParse({ password: formData.get('password'), confirm: formData.get('confirm') })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Enter a password' }

  const supabase = await createOfficeClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) return { error: 'Your sign-in link has expired. Request a new one from the sign-in page.' }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) {
    switch (error.code) {
      case 'same_password': return { error: 'Choose a password different from your current one.' }
      case 'weak_password': return { error: 'That password is too weak. Try a longer one.' }
      case 'reauthentication_needed':
      case 'session_expired':
        return { error: 'Your sign-in link has expired. Request a new one from the sign-in page.' }
      default: return { error: 'Could not save the password. Please try again.' }
    }
  }
  redirect('/office')
}

export async function signOut(): Promise<void> {
  const supabase = await createOfficeClient()
  await supabase.auth.signOut()
  redirect('/office/login')
}
