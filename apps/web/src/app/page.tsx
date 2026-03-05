export default function HomePage() {
  return (
    <main style={{ fontFamily: 'sans-serif', maxWidth: 800, margin: '0 auto', padding: 32 }}>
      <h1>⚡ ChartKit</h1>
      <p>Chart &amp; Graph Image Generation API</p>
      <p>Generate beautiful chart images via REST API. Supports bar, line, pie, doughnut, radar, and scatter charts.</p>
      <h2>Quick Start</h2>
      <pre style={{ background: '#1e293b', color: '#a5f3fc', padding: 16, borderRadius: 8, overflowX: 'auto' }}>
{`curl -X POST https://chartkit.threestack.io/api/v1/charts \\
  -H "X-API-Key: ck_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"type":"bar","data":{"labels":["Jan","Feb","Mar"],"datasets":[{"data":[10,20,30]}]}}'`}
      </pre>
      <p><a href="/auth/login">Sign in</a> · <a href="/auth/signup">Create account</a> · <a href="/dashboard">Dashboard</a></p>
    </main>
  )
}
