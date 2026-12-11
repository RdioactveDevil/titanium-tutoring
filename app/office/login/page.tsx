import AuthForm from '../AuthForm'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return (
    <AuthForm
      mode="login"
      notice={error === 'confirm' ? 'That link is invalid or has expired. Request a new one with "Set up your account" or "Forgot password?".' : undefined}
    />
  )
}
