'use client'

import { useState } from 'react'
import {
  BarChart3,
  TrendingUp,
  PieChart,
  Donut,
  Radar,
  ChartScatter,
  Download,
  Copy,
  BookmarkPlus,
  Zap,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type ChartType = 'bar' | 'line' | 'pie' | 'doughnut' | 'radar' | 'scatter'

interface ChartOption {
  type: ChartType
  label: string
  icon: React.ElementType
  emoji: string
}

const chartOptions: ChartOption[] = [
  { type: 'bar', label: 'Bar', icon: BarChart3, emoji: '📊' },
  { type: 'line', label: 'Line', icon: TrendingUp, emoji: '📈' },
  { type: 'pie', label: 'Pie', icon: PieChart, emoji: '🥧' },
  { type: 'doughnut', label: 'Doughnut', icon: Donut, emoji: '🍩' },
  { type: 'radar', label: 'Radar', icon: Radar, emoji: '🕸️' },
  { type: 'scatter', label: 'Scatter', icon: ChartScatter, emoji: '✨' },
]

const sampleData: Record<ChartType, string> = {
  bar: JSON.stringify({
    labels: ['January', 'February', 'March', 'April', 'May', 'June'],
    datasets: [
      {
        label: 'Revenue ($)',
        data: [12000, 19000, 15000, 25000, 22000, 30000],
        backgroundColor: ['#f59e0b', '#f59e0b', '#f59e0b', '#f59e0b', '#f59e0b', '#f59e0b'],
      },
    ],
  }, null, 2),
  line: JSON.stringify({
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    datasets: [
      {
        label: 'Users',
        data: [1200, 2400, 3600, 5800],
        borderColor: '#f59e0b',
        fill: false,
      },
    ],
  }, null, 2),
  pie: JSON.stringify({
    labels: ['Direct', 'Organic', 'Referral', 'Social'],
    datasets: [
      {
        data: [40, 25, 20, 15],
        backgroundColor: ['#f59e0b', '#3b82f6', '#8b5cf6', '#10b981'],
      },
    ],
  }, null, 2),
  doughnut: JSON.stringify({
    labels: ['Product A', 'Product B', 'Product C'],
    datasets: [
      {
        data: [55, 30, 15],
        backgroundColor: ['#f59e0b', '#3b82f6', '#8b5cf6'],
      },
    ],
  }, null, 2),
  radar: JSON.stringify({
    labels: ['Speed', 'Quality', 'Reliability', 'Support', 'Price'],
    datasets: [
      {
        label: 'ChartKit',
        data: [90, 85, 95, 88, 92],
        borderColor: '#f59e0b',
      },
    ],
  }, null, 2),
  scatter: JSON.stringify({
    datasets: [
      {
        label: 'Data Points',
        data: [
          { x: 10, y: 20 },
          { x: 30, y: 50 },
          { x: 50, y: 30 },
          { x: 70, y: 80 },
          { x: 90, y: 60 },
        ],
        backgroundColor: '#f59e0b',
      },
    ],
  }, null, 2),
}

interface ChartOptions {
  title: string
  width: number
  height: number
  backgroundColor: string
  showLegend: boolean
  colors: string
}

export default function NewChartPage() {
  const [chartType, setChartType] = useState<ChartType>('bar')
  const [jsonData, setJsonData] = useState(sampleData.bar)
  const [options, setOptions] = useState<ChartOptions>({
    title: 'My Chart',
    width: 800,
    height: 600,
    backgroundColor: '#0f172a',
    showLegend: true,
    colors: '#f59e0b, #3b82f6, #8b5cf6',
  })
  const [loading, setLoading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cdnUrl, setCdnUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleTypeChange = (type: ChartType) => {
    setChartType(type)
    setJsonData(sampleData[type])
    setPreviewUrl(null)
    setError(null)
  }

  const handleGenerate = async () => {
    setLoading(true)
    setError(null)
    setPreviewUrl(null)

    let parsedData: unknown
    try {
      parsedData = JSON.parse(jsonData)
    } catch {
      setError('Invalid JSON data. Please check your input.')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/v1/charts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: chartType,
          data: parsedData,
          options: {
            title: options.title || undefined,
            width: options.width,
            height: options.height,
            backgroundColor: options.backgroundColor,
            legend: { display: options.showLegend },
            colors: options.colors.split(',').map((c) => c.trim()).filter(Boolean),
          },
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Generation failed' }))
        throw new Error((err as { message?: string }).message ?? 'Generation failed')
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      setPreviewUrl(url)
      setCdnUrl('https://cdn.chartkit.io/c/' + Math.random().toString(36).slice(2) + '.png')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate chart')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (!previewUrl) return
    const a = document.createElement('a')
    a.href = previewUrl
    a.download = `${options.title.replace(/\s+/g, '-').toLowerCase() || 'chart'}.png`
    a.click()
  }

  const handleCopyUrl = async () => {
    if (!cdnUrl) return
    await navigator.clipboard.writeText(cdnUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const safeJson = (() => {
    try {
      return JSON.stringify(JSON.parse(jsonData || '{}'), null, 4).replace(/\n/g, '\n    ')
    } catch {
      return jsonData || '{}'
    }
  })()

  const curlSnippet = `curl -X POST https://chartkit.threestack.io/api/v1/charts \\
  -H "X-API-Key: ck_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"type": "${chartType}", "data": ${safeJson}}'`

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">New Chart</h1>
          <p className="text-slate-400 mt-1">Build and generate your chart image</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[280px_1fr_280px] gap-6">
        {/* Left: Chart Type Selector */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Chart Type</h2>
          <div className="grid grid-cols-2 xl:grid-cols-1 gap-2">
            {chartOptions.map((opt) => {
              const Icon = opt.icon
              return (
                <button
                  key={opt.type}
                  onClick={() => handleTypeChange(opt.type)}
                  className={`flex items-center gap-3 rounded-lg p-3 border text-left transition-all ${
                    chartType === opt.type
                      ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="text-xl">{opt.emoji}</span>
                  <div>
                    <p className="text-sm font-medium">{opt.label}</p>
                    <Icon className="h-3 w-3 mt-0.5 opacity-60" />
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Center: JSON Editor */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Data (JSON)</h2>
          <textarea
            value={jsonData}
            onChange={(e) => setJsonData(e.target.value)}
            className="w-full h-80 xl:h-[420px] rounded-lg bg-slate-900 border border-slate-800 p-4 text-sm text-slate-100 font-mono placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
            placeholder="Enter chart data as JSON..."
            spellCheck={false}
          />

          {/* Preview result */}
          {error && (
            <div className="rounded-lg bg-red-900/20 border border-red-800 p-4 text-sm text-red-400">
              {error}
            </div>
          )}

          {previewUrl && (
            <div className="space-y-3">
              <div className="rounded-lg bg-slate-900 border border-slate-800 p-3 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Chart preview" className="max-w-full rounded" />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleDownload} className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Download PNG
                </Button>
                <Button variant="outline" size="sm" onClick={handleCopyUrl} className="flex-1">
                  <Copy className="h-4 w-4 mr-2" />
                  {copied ? 'Copied!' : 'Copy CDN URL'}
                </Button>
                <Button variant="outline" size="sm" className="flex-1">
                  <BookmarkPlus className="h-4 w-4 mr-2" />
                  Save to Library
                </Button>
              </div>
            </div>
          )}

          {/* Generate button */}
          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 mr-2" />
                Generate Preview
              </>
            )}
          </Button>
        </div>

        {/* Right: Options */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Options</h2>
          <div className="rounded-lg bg-slate-900 border border-slate-800 p-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="chart-title">Title</Label>
              <Input
                id="chart-title"
                value={options.title}
                onChange={(e) => setOptions((o) => ({ ...o, title: e.target.value }))}
                placeholder="My Chart"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="chart-width">Width (px)</Label>
                <Input
                  id="chart-width"
                  type="number"
                  value={options.width}
                  onChange={(e) =>
                    setOptions((o) => ({ ...o, width: parseInt(e.target.value, 10) || 800 }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="chart-height">Height (px)</Label>
                <Input
                  id="chart-height"
                  type="number"
                  value={options.height}
                  onChange={(e) =>
                    setOptions((o) => ({ ...o, height: parseInt(e.target.value, 10) || 600 }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="chart-bg">Background Color</Label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={options.backgroundColor}
                  onChange={(e) =>
                    setOptions((o) => ({ ...o, backgroundColor: e.target.value }))
                  }
                  className="h-10 w-12 rounded-lg border border-slate-700 bg-slate-800 cursor-pointer"
                />
                <Input
                  id="chart-bg"
                  value={options.backgroundColor}
                  onChange={(e) =>
                    setOptions((o) => ({ ...o, backgroundColor: e.target.value }))
                  }
                  placeholder="#0f172a"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="chart-legend"
                type="checkbox"
                checked={options.showLegend}
                onChange={(e) => setOptions((o) => ({ ...o, showLegend: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-700 bg-slate-800 accent-amber-500"
              />
              <Label htmlFor="chart-legend">Show Legend</Label>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="chart-colors">Colors (comma-separated)</Label>
              <Input
                id="chart-colors"
                value={options.colors}
                onChange={(e) => setOptions((o) => ({ ...o, colors: e.target.value }))}
                placeholder="#f59e0b, #3b82f6, #8b5cf6"
              />
            </div>
          </div>
        </div>
      </div>

      {/* cURL snippet */}
      <div className="rounded-lg bg-slate-900 border border-slate-800 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-300">Example cURL</h3>
        <pre className="text-xs text-amber-300 font-mono bg-slate-950 rounded-lg p-4 overflow-x-auto whitespace-pre-wrap">
          {curlSnippet}
        </pre>
      </div>
    </div>
  )
}
