import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/auth/login')
  }

  return (
    <main style={{ fontFamily: 'sans-serif', maxWidth: 800, margin: '0 auto', padding: 32 }}>
      <h1>ChartKit Dashboard</h1>
      <p>Welcome, {session.user.name}!</p>
      <p>Email: {session.user.email}</p>
      <nav>
        <a href="/dashboard/billing">Billing</a> ·{' '}
        <a href="/dashboard/api-keys">API Keys</a> ·{' '}
        <a href="/dashboard/webhooks">Webhooks</a>
      </nav>
    </main>
  )
}
