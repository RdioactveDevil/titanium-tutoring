'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { login, requestPasswordReset, setPassword, signup, type AuthState } from './actions/auth'

type Mode = 'login' | 'signup' | 'forgot' | 'set-password'

const ACTIONS = { login, signup, forgot: requestPasswordReset, 'set-password': setPassword }
const TITLES: Record<Mode, string> = {
  login: 'Staff sign in',
  signup: 'Set up your staff account',
  forgot: 'Reset your password',
  'set-password': 'Choose your password',
}
const SUBMIT: Record<Mode, string> = { login: 'Sign in', signup: 'Email me a sign-in link', forgot: 'Email me a reset link', 'set-password': 'Save password' }

export default function AuthForm({ mode, notice }: { mode: Mode; notice?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(ACTIONS[mode], {})
  // Once a link has been sent there is nothing more to do on this page.
  const sent = (mode === 'signup' || mode === 'forgot') && !!state.message

  return (
    <main className="office-auth">
      <form className="office-card" action={formAction} noValidate>
        <h1>{TITLES[mode]}</h1>
        {mode === 'signup' && <p className="office-muted">Only invited email addresses can join. Enter yours and we&apos;ll email you a link; you choose your password after clicking it.</p>}
        {mode === 'forgot' && <p className="office-muted">Enter your staff email and we&apos;ll send you a link to choose a new password.</p>}
        {mode === 'set-password' && <p className="office-muted">Use at least 10 characters. You&apos;ll use it with your email to sign in from now on.</p>}
        {notice && <p className="office-alert" role="alert">{notice}</p>}
        {state.error && <p className="office-alert" role="alert">{state.error}</p>}
        {state.message && <p className="office-ok" role="status">{state.message}</p>}
        {!sent && mode !== 'set-password' && (
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
        )}
        {mode === 'login' && (
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
        )}
        {mode === 'set-password' && (
          <>
            <label>
              New password
              <input name="password" type="password" autoComplete="new-password" required minLength={10} />
            </label>
            <label>
              Confirm new password
              <input name="confirm" type="password" autoComplete="new-password" required minLength={10} />
            </label>
          </>
        )}
        {!sent && <button type="submit" disabled={pending}>{pending ? 'Please wait…' : SUBMIT[mode]}</button>}
        {mode === 'login' && (
          <p className="office-muted">
            <Link href="/office/forgot-password">Forgot password?</Link>{' · '}First time? <Link href="/office/signup">Set up your account</Link>
          </p>
        )}
        {(mode === 'signup' || mode === 'forgot') && (
          <p className="office-muted">Already have a password? <Link href="/office/login">Sign in</Link></p>
        )}
      </form>
    </main>
  )
}
