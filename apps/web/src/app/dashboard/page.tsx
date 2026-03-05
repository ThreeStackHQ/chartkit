import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { Image, TrendingUp, Coins, Zap, ExternalLink } from 'lucide-react'
import Link from 'next/link'

const kpiCards = [
  {
    label: 'Total Charts',
    value: '12,847',
    change: '+18%',
    icon: Image,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    label: 'Charts This Month',
    value: '2,341',
    change: '+12%',
    icon: TrendingUp,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    label: 'Credits Used',
    value: '5,800',
    change: '58% of total',
    icon: Coins,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
  },
  {
    label: 'Credits Remaining',
    value: '4,200',
    change: '42% remaining',
    icon: Zap,
    color: 'text-green-400',
    bg: 'bg-green-500/10',
  },
]

const recentCharts = [
  {
    id: 'c1',
    name: 'Monthly Revenue',
    type: 'bar',
    createdAt: '2 min ago',
    size: '800×600',
    url: 'https://cdn.chartkit.io/c/abc123.png',
  },
  {
    id: 'c2',
    name: 'User Growth Q1',
    type: 'line',
    createdAt: '1 hour ago',
    size: '1200×400',
    url: 'https://cdn.chartkit.io/c/def456.png',
  },
  {
    id: 'c3',
    name: 'Market Share',
    type: 'pie',
    createdAt: '3 hours ago',
    size: '600×600',
    url: 'https://cdn.chartkit.io/c/ghi789.png',
  },
  {
    id: 'c4',
    name: 'Performance Radar',
    type: 'radar',
    createdAt: 'Yesterday',
    size: '800×800',
    url: 'https://cdn.chartkit.io/c/jkl012.png',
  },
  {
    id: 'c5',
    name: 'Sales Scatter',
    type: 'scatter',
    createdAt: 'Yesterday',
    size: '900×500',
    url: 'https://cdn.chartkit.io/c/mno345.png',
  },
]

const typeColors: Record<string, string> = {
  bar: 'bg-amber-500/20 text-amber-400',
  line: 'bg-blue-500/20 text-blue-400',
  pie: 'bg-purple-500/20 text-purple-400',
  doughnut: 'bg-pink-500/20 text-pink-400',
  radar: 'bg-green-500/20 text-green-400',
  scatter: 'bg-orange-500/20 text-orange-400',
}

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/auth/login')
  }

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">Welcome back, {session.user.name ?? session.user.email}!</p>
        </div>
        <Link
          href="/dashboard/charts/new"
          className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-400 transition-colors"
        >
          <Zap className="h-4 w-4" />
          New Chart
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="rounded-lg bg-slate-900 border border-slate-800 p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-slate-400">{card.label}</span>
                <div className={`rounded-lg p-2 ${card.bg}`}>
                  <Icon className={`h-4 w-4 ${card.color}`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-white">{card.value}</p>
              <p className="text-xs text-slate-500 mt-1">{card.change}</p>
            </div>
          )
        })}
      </div>

      {/* Recent Charts */}
      <div className="rounded-lg bg-slate-900 border border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="font-semibold text-white">Recent Charts</h2>
          <Link
            href="/dashboard/charts"
            className="text-sm text-amber-400 hover:text-amber-300 transition-colors"
          >
            View all →
          </Link>
        </div>
        <div className="divide-y divide-slate-800">
          {recentCharts.map((chart) => (
            <div key={chart.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-800/50 transition-colors">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-lg flex-shrink-0">
                📊
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{chart.name}</p>
                <p className="text-xs text-slate-400">{chart.size} · {chart.createdAt}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${typeColors[chart.type] ?? 'bg-slate-800 text-slate-400'}`}>
                {chart.type}
              </span>
              <a
                href={chart.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-500 hover:text-slate-300 transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
