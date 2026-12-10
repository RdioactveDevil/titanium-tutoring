import AuthForm from '../AuthForm'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return (
    <AuthForm
      mode="login"
      notice={error === 'confirm' ? 'That confirmation link is invalid or has expired. Try signing in, or sign up again.' : undefined}
    />
  )
}
