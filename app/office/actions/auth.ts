'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createOfficeClient } from '@/lib/office/supabase/server'

export type AuthState = { error?: string; message?: string }

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(200),
})

const signupSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
})

const NOT_INVITED = "This email hasn't been invited. Ask the Titanium Tutoring admin to invite you."

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({ email: formData.get('email'), password: formData.get('password') })
  if (!parsed.success) return { error: 'Email or password is incorrect' }

  const supabase = await createOfficeClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { error: 'Email or password is incorrect' }

  redirect('/office')
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse({ email: formData.get('email'), password: formData.get('password') })
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return { error: first.path[0] === 'password' ? first.message : 'Enter a valid email address' }
  }

  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? (host?.startsWith('localhost') ? 'http' : 'https')
  const origin = host ? `${proto}://${host}` : ''

  const supabase = await createOfficeClient()
  const { error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${origin}/office/auth/confirm` },
  })

  if (error) {
    // Our DB trigger rejects uninvited emails; GoTrue reports it as a generic database error.
    const msg = error.message.toLowerCase()
    if (msg.includes('database error saving new user') || msg.includes('not invited')) {
      return { error: NOT_INVITED }
    }
    return { error: 'Could not create the account. Please try again.' }
  }
  return { message: 'Check your email to confirm your account' }
}

export async function signOut(): Promise<void> {
  const supabase = await createOfficeClient()
  await supabase.auth.signOut()
  redirect('/office/login')
}
