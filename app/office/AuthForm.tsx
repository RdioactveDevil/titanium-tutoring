'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { login, signup, type AuthState } from './actions/auth'

export default function AuthForm({ mode, notice }: { mode: 'login' | 'signup'; notice?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(mode === 'login' ? login : signup, {})
  const isLogin = mode === 'login'

  return (
    <main className="office-auth">
      <form className="office-card" action={formAction} noValidate>
        <h1>{isLogin ? 'Staff sign in' : 'Create your staff account'}</h1>
        {!isLogin && <p className="office-muted">Only invited email addresses can sign up.</p>}
        {notice && <p className="office-alert" role="alert">{notice}</p>}
        {state.error && <p className="office-alert" role="alert">{state.error}</p>}
        {state.message && <p className="office-ok" role="status">{state.message}</p>}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} required minLength={isLogin ? undefined : 8} />
        </label>
        <button type="submit" disabled={pending}>{pending ? 'Please wait…' : isLogin ? 'Sign in' : 'Sign up'}</button>
        <p className="office-muted">
          {isLogin ? <>First time? <Link href="/office/signup">Sign up</Link></> : <>Already have an account? <Link href="/office/login">Sign in</Link></>}
        </p>
      </form>
    </main>
  )
}
