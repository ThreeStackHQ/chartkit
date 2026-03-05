'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function SignupPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    setLoading(false)

    if (!res.ok) {
      setError(data.error ?? 'Signup failed')
    } else {
      router.push('/auth/login?signup=true')
    }
  }

  return (
    <main style={{ fontFamily: 'sans-serif', maxWidth: 400, margin: '80px auto', padding: 32 }}>
      <h1>Create ChartKit Account</h1>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 16 }}>
          <label>Name<br />
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={{ width: '100%', padding: 8, marginTop: 4 }} />
          </label>
        </div>
        <div style={{ marginBottom: 16 }}>
          <label>Email<br />
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required style={{ width: '100%', padding: 8, marginTop: 4 }} />
          </label>
        </div>
        <div style={{ marginBottom: 16 }}>
          <label>Password (min 8 chars)<br />
            <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} style={{ width: '100%', padding: 8, marginTop: 4 }} />
          </label>
        </div>
        {error && <p style={{ color: 'red' }}>{error}</p>}
        <button type="submit" disabled={loading} style={{ padding: '8px 24px' }}>
          {loading ? 'Creating...' : 'Create Account'}
        </button>
      </form>
      <p><a href="/auth/login">Already have an account?</a></p>
    </main>
  )
}
