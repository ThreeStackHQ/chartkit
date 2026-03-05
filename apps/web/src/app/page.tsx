import type { Metadata } from 'next'
import Link from 'next/link'
import { Zap, Check, ArrowRight, Code2, Clock, Globe, Webhook, Package, Gift } from 'lucide-react'

export const metadata: Metadata = {
  title: 'ChartKit — Generate Chart Images via API',
  description:
    'Generate beautiful chart images via REST API. Bar, line, pie, doughnut, radar, scatter — all in under 300ms. $9/mo.',
  openGraph: {
    title: 'ChartKit — Generate Chart Images via API',
    description: 'Generate beautiful chart images via REST API in under 300ms.',
  },
}

const chartTypes = [
  { name: 'Bar', emoji: '📊', desc: 'Compare values across categories' },
  { name: 'Line', emoji: '📈', desc: 'Show trends over time' },
  { name: 'Pie', emoji: '🥧', desc: 'Display proportions' },
  { name: 'Doughnut', emoji: '🍩', desc: 'Pie with a center cutout' },
  { name: 'Radar', emoji: '🕸️', desc: 'Multi-axis comparisons' },
  { name: 'Scatter', emoji: '✨', desc: 'Visualize correlations' },
  { name: 'Mixed', emoji: '🔀', desc: 'Combine multiple types' },
]

const features = [
  {
    icon: Code2,
    title: '7 Chart Types',
    desc: 'Bar, line, pie, doughnut, radar, scatter, and mixed charts all supported.',
  },
  {
    icon: Clock,
    title: 'Sub-300ms',
    desc: 'Blazing fast chart generation. Your users never wait.',
  },
  {
    icon: Globe,
    title: 'CDN Delivery',
    desc: 'Every chart is cached on a global CDN for instant repeat access.',
  },
  {
    icon: Webhook,
    title: 'Webhooks',
    desc: 'Get notified when charts are generated or expire.',
  },
  {
    icon: Package,
    title: 'Official SDK',
    desc: 'Node.js & Python SDKs with TypeScript support.',
  },
  {
    icon: Gift,
    title: 'Free Tier',
    desc: '100 charts per month forever free — no credit card required.',
  },
]

const pricingPlans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    desc: 'Perfect to get started',
    features: ['100 charts/month', 'All chart types', 'PNG output', 'CDN hosting', 'Community support'],
    cta: 'Get Started Free',
    href: '/auth/signup',
    highlight: false,
  },
  {
    name: 'Pro',
    price: '$9',
    period: '/month',
    desc: 'For teams and products',
    features: [
      '10,000 charts/month',
      'All chart types',
      'PNG + SVG output',
      'CDN hosting',
      'Webhooks',
      'Email support',
    ],
    cta: 'Start Pro',
    href: '/auth/signup',
    highlight: true,
  },
  {
    name: 'Scale',
    price: '$29',
    period: '/month',
    desc: 'For high-volume usage',
    features: [
      'Unlimited charts',
      'All chart types',
      'PNG + SVG + PDF',
      'CDN hosting',
      'Webhooks & SDK',
      'Priority support',
      'Custom branding',
    ],
    cta: 'Start Scale',
    href: '/auth/signup',
    highlight: false,
  },
]

const testimonials = [
  {
    quote:
      "ChartKit replaced our heavy chart rendering server overnight. It's 10x faster and costs a fraction of what we were paying.",
    author: 'Sarah Chen',
    role: 'CTO at DataFlow',
    avatar: 'SC',
  },
  {
    quote:
      "We embed ChartKit images in our weekly email reports. The API is dead simple and the charts look amazing.",
    author: 'Marcus Williams',
    role: 'Product Lead at Sendgraph',
    avatar: 'MW',
  },
  {
    quote:
      "Switched from QuickChart and never looked back. The pricing is better and the image quality is noticeably sharper.",
    author: 'Priya Mehta',
    role: 'Engineer at Metrics.io',
    avatar: 'PM',
  },
]

const codeSamples = {
  curl: `curl -X POST https://chartkit.threestack.io/api/v1/charts \\
  -H "X-API-Key: ck_live_your_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "bar",
    "data": {
      "labels": ["Jan", "Feb", "Mar", "Apr"],
      "datasets": [{
        "label": "Revenue",
        "data": [12000, 19000, 15000, 25000]
      }]
    },
    "options": { "width": 800, "height": 400 }
  }'
# Returns: { "url": "https://cdn.chartkit.io/c/abc123.png" }`,

  nodejs: `import { ChartKit } from '@chartkit/sdk'

const chartkit = new ChartKit('ck_live_your_key_here')

const { url } = await chartkit.charts.create({
  type: 'bar',
  data: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr'],
    datasets: [{ label: 'Revenue', data: [12000, 19000, 15000, 25000] }]
  },
  options: { width: 800, height: 400 }
})

console.log(url) // https://cdn.chartkit.io/c/abc123.png`,

  python: `from chartkit import ChartKit

client = ChartKit(api_key="ck_live_your_key_here")

chart = client.charts.create(
    type="bar",
    data={
        "labels": ["Jan", "Feb", "Mar", "Apr"],
        "datasets": [{"label": "Revenue", "data": [12000, 19000, 15000, 25000]}]
    },
    options={"width": 800, "height": 400}
)

print(chart.url)  # https://cdn.chartkit.io/c/abc123.png`,
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Sticky Nav */}
      <nav className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-lg text-white">ChartKit</span>
            </div>
            <div className="hidden sm:flex items-center gap-6">
              <a href="#pricing" className="text-sm text-slate-400 hover:text-white transition-colors">
                Pricing
              </a>
              <a href="#code" className="text-sm text-slate-400 hover:text-white transition-colors">
                Docs
              </a>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/auth/login" className="text-sm text-slate-400 hover:text-white transition-colors">
                Sign In
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-400 transition-colors"
              >
                Get API Key
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden py-24 lg:py-32">
        <div className="absolute inset-0 bg-gradient-to-b from-amber-500/5 via-transparent to-transparent" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-4 py-1.5 mb-6">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-xs text-amber-400 font-medium">QuickChart alternative at $9/mo</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Generate Chart Images
              <br />
              <span className="text-amber-400">via API</span>
            </h1>
            <p className="text-xl text-slate-400 mb-8 max-w-2xl mx-auto">
              One simple POST request. Get a chart image URL back in under 300ms.
              Bar, line, pie, doughnut, radar, scatter — all supported.
            </p>

            {/* Hero code snippet */}
            <div className="relative rounded-xl border border-slate-800 bg-slate-900 p-5 mb-8 text-left">
              <div className="flex gap-1.5 mb-3">
                <div className="h-3 w-3 rounded-full bg-red-500/60" />
                <div className="h-3 w-3 rounded-full bg-yellow-500/60" />
                <div className="h-3 w-3 rounded-full bg-green-500/60" />
              </div>
              <pre className="text-sm font-mono text-slate-300 overflow-x-auto">
                <span className="text-slate-500">$ </span>
                <span className="text-amber-300">curl</span>
                {` -X POST https://api.chartkit.io/v1/charts \\
  -H `}
                <span className="text-green-400">&quot;X-API-Key: ck_live_...&quot;</span>
                {` \\
  -d `}
                <span className="text-green-400">&apos;&#123;&quot;type&quot;:&quot;bar&quot;,&quot;data&quot;:&#123;...&#125;&#125;&apos;</span>
                {`

`}
                <span className="text-slate-500"># </span>
                <span className="text-slate-300">→ </span>
                <span className="text-amber-300">{`{ "url": "https://cdn.chartkit.io/c/abc123.png" }`}</span>
              </pre>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/auth/signup"
                className="flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-base font-semibold text-white hover:bg-amber-400 transition-colors w-full sm:w-auto justify-center"
              >
                Get API Key Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#code"
                className="flex items-center gap-2 rounded-lg border border-slate-700 px-6 py-3 text-base font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors w-full sm:w-auto justify-center"
              >
                View Docs
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <div className="border-y border-slate-800 bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
            {[
              { value: '10M+', label: 'Charts Generated' },
              { value: '<300ms', label: 'Avg Response Time' },
              { value: '99.9%', label: 'Uptime SLA' },
              { value: '$9/mo', label: 'Pro Plan' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-bold text-amber-400">{stat.value}</p>
                <p className="text-sm text-slate-400 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Types Grid */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">7 Chart Types</h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Every chart type you need, all accessible via the same simple API.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
            {chartTypes.map((ct) => (
              <div
                key={ct.name}
                className="flex flex-col items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 hover:border-amber-500/30 hover:bg-amber-500/5 transition-all cursor-default"
              >
                <span className="text-3xl">{ct.emoji}</span>
                <div className="text-center">
                  <p className="font-semibold text-white text-sm">{ct.name}</p>
                  <p className="text-xs text-slate-500 mt-1 hidden sm:block">{ct.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Everything You Need</h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Built for developers who need chart images, not a charting library.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => {
              const Icon = f.icon
              return (
                <div
                  key={f.title}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-6 hover:border-amber-500/20 transition-colors"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 mb-4">
                    <Icon className="h-5 w-5 text-amber-400" />
                  </div>
                  <h3 className="font-semibold text-white mb-2">{f.title}</h3>
                  <p className="text-sm text-slate-400">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Code Tabs */}
      <section id="code" className="py-20 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Simple Integration</h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              One API call. Works with any language or framework.
            </p>
          </div>

          {/* Code blocks */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              { lang: 'cURL', key: 'curl' as const, color: 'text-amber-300' },
              { lang: 'Node.js', key: 'nodejs' as const, color: 'text-green-300' },
              { lang: 'Python', key: 'python' as const, color: 'text-blue-300' },
            ].map(({ lang, key, color }) => (
              <div key={lang} className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800 bg-slate-800/50">
                  <div className="flex gap-1">
                    <div className="h-2.5 w-2.5 rounded-full bg-red-500/60" />
                    <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/60" />
                    <div className="h-2.5 w-2.5 rounded-full bg-green-500/60" />
                  </div>
                  <span className={`text-xs font-medium ${color} ml-2`}>{lang}</span>
                </div>
                <pre className="p-4 text-xs text-slate-300 font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {codeSamples[key]}
                </pre>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Simple Pricing</h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Start free, upgrade when you need more. No hidden fees.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {pricingPlans.map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-xl border p-7 flex flex-col ${
                  plan.highlight
                    ? 'border-amber-500/50 bg-amber-500/5 shadow-lg shadow-amber-500/10'
                    : 'border-slate-800 bg-slate-900'
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white">
                      Most Popular
                    </span>
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="font-semibold text-white text-lg mb-1">{plan.name}</h3>
                  <p className="text-sm text-slate-400 mb-3">{plan.desc}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-white">{plan.price}</span>
                    <span className="text-slate-400">{plan.period}</span>
                  </div>
                </div>
                <ul className="space-y-3 flex-1 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-slate-300">
                      <Check className="h-4 w-4 text-amber-400 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.href}
                  className={`block text-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                    plan.highlight
                      ? 'bg-amber-500 text-white hover:bg-amber-400'
                      : 'border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Loved by Developers</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.author} className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <p className="text-slate-300 text-sm leading-relaxed mb-5">&ldquo;{t.quote}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold">
                    {t.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{t.author}</p>
                    <p className="text-xs text-slate-400">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Start generating charts today
          </h2>
          <p className="text-xl text-slate-400 mb-8 max-w-xl mx-auto">
            Free tier included. No credit card required. Up and running in 2 minutes.
          </p>
          <Link
            href="/auth/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-8 py-4 text-base font-semibold text-white hover:bg-amber-400 transition-colors"
          >
            Get Your Free API Key
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500">
                <Zap className="h-3 w-3 text-white" />
              </div>
              <span className="text-sm font-semibold text-white">ChartKit</span>
              <span className="text-slate-600">·</span>
              <span className="text-xs text-slate-500">by ThreeStack</span>
            </div>
            <div className="flex items-center gap-6">
              <a href="#pricing" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                Pricing
              </a>
              <Link href="/auth/login" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                Sign In
              </Link>
              <Link href="/auth/signup" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                Sign Up
              </Link>
              <a href="#" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                Privacy
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
