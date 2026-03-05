import Link from 'next/link'
import { Plus, Zap } from 'lucide-react'

const mockCharts = [
  { id: 'c1', name: 'Monthly Revenue', type: 'bar', createdAt: '2 min ago', size: '800×600' },
  { id: 'c2', name: 'User Growth Q1', type: 'line', createdAt: '1 hour ago', size: '1200×400' },
  { id: 'c3', name: 'Market Share', type: 'pie', createdAt: '3 hours ago', size: '600×600' },
  { id: 'c4', name: 'Performance Radar', type: 'radar', createdAt: 'Yesterday', size: '800×800' },
  { id: 'c5', name: 'Sales Scatter', type: 'scatter', createdAt: 'Yesterday', size: '900×500' },
  { id: 'c6', name: 'Quarterly KPIs', type: 'doughnut', createdAt: '3 days ago', size: '600×600' },
]

const typeColors: Record<string, string> = {
  bar: 'bg-amber-500/20 text-amber-400',
  line: 'bg-blue-500/20 text-blue-400',
  pie: 'bg-purple-500/20 text-purple-400',
  doughnut: 'bg-pink-500/20 text-pink-400',
  radar: 'bg-green-500/20 text-green-400',
  scatter: 'bg-orange-500/20 text-orange-400',
}

export default function ChartsPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Charts</h1>
          <p className="text-slate-400 mt-1">All your generated charts</p>
        </div>
        <Link
          href="/dashboard/charts/new"
          className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-400 transition-colors"
        >
          <Zap className="h-4 w-4" />
          New Chart
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {mockCharts.map((chart) => (
          <div
            key={chart.id}
            className="rounded-lg bg-slate-900 border border-slate-800 p-5 hover:border-slate-700 transition-colors"
          >
            <div className="flex h-32 items-center justify-center bg-slate-800 rounded-lg mb-4 text-4xl">
              📊
            </div>
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-white">{chart.name}</p>
                <p className="text-xs text-slate-400 mt-1">{chart.size} · {chart.createdAt}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${typeColors[chart.type] ?? 'bg-slate-800 text-slate-400'}`}>
                {chart.type}
              </span>
            </div>
          </div>
        ))}

        {/* Add new card */}
        <Link
          href="/dashboard/charts/new"
          className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-800 p-5 hover:border-amber-500/40 hover:bg-amber-500/5 transition-colors min-h-[200px] group"
        >
          <div className="h-10 w-10 rounded-full bg-slate-800 group-hover:bg-amber-500/10 flex items-center justify-center transition-colors">
            <Plus className="h-5 w-5 text-slate-400 group-hover:text-amber-400 transition-colors" />
          </div>
          <p className="text-sm text-slate-500 group-hover:text-amber-400 transition-colors">New Chart</p>
        </Link>
      </div>
    </div>
  )
}
