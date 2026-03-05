// @chartkit/js — ChartKit JavaScript SDK (<2KB gzipped)

export interface ChartKitConfig {
  apiKey: string
  baseUrl?: string
}

export interface GenerateOptions {
  type: 'bar' | 'line' | 'pie' | 'doughnut' | 'radar' | 'scatter' | 'horizontalBar'
  data: {
    labels?: string[]
    datasets: Array<{
      label?: string
      data: (number | null)[]
      backgroundColor?: string | string[]
      borderColor?: string | string[]
      borderWidth?: number
      fill?: boolean
      tension?: number
    }>
  }
  options?: Record<string, unknown>
  format?: 'png' | 'webp' | 'svg'
  width?: number
  height?: number
  backgroundColor?: string
}

export interface GenerateResult {
  url: string
  chartId: string
}

class ChartKitSDK {
  private apiKey = ''
  private baseUrl = 'https://chartkit.threestack.io'

  init(config: ChartKitConfig): void {
    this.apiKey = config.apiKey
    if (config.baseUrl) {
      this.baseUrl = config.baseUrl.replace(/\/$/, '')
    }
  }

  async generate(options: GenerateOptions): Promise<GenerateResult> {
    if (!this.apiKey) {
      throw new Error('ChartKit: call chartkit.init({ apiKey }) first')
    }

    // Submit chart generation
    const createRes = await fetch(`${this.baseUrl}/api/v1/charts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey,
      },
      body: JSON.stringify(options),
    })

    if (!createRes.ok) {
      const err = await createRes.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(`ChartKit: ${err.error ?? createRes.statusText}`)
    }

    const { chartId } = await createRes.json() as { chartId: string }

    // Poll until completed (max 30s)
    const deadline = Date.now() + 30_000
    const intervals = [500, 1000, 2000, 3000]
    let attempt = 0

    while (Date.now() < deadline) {
      const delay = intervals[Math.min(attempt, intervals.length - 1)] ?? 3000
      await new Promise((r) => setTimeout(r, delay))

      const pollRes = await fetch(`${this.baseUrl}/api/v1/charts/${chartId}`, {
        headers: { 'X-API-Key': this.apiKey },
      })

      if (!pollRes.ok) continue

      const chart = await pollRes.json() as {
        status: string
        imageUrl?: string
        chartId: string
      }

      if (chart.status === 'completed' && chart.imageUrl) {
        return { url: chart.imageUrl, chartId }
      }

      if (chart.status === 'failed') {
        throw new Error(`ChartKit: chart generation failed`)
      }

      attempt++
    }

    throw new Error('ChartKit: timeout waiting for chart (30s)')
  }
}

// Singleton
const chartkit = new ChartKitSDK()

// Auto-init from data-api-key attribute on script tag
if (typeof document !== 'undefined') {
  const script = document.currentScript as HTMLScriptElement | null
  const apiKey = script?.getAttribute('data-api-key')
  if (apiKey) {
    chartkit.init({ apiKey })
  }

  // Expose as global
  ;(window as unknown as Record<string, unknown>)['ChartKit'] = chartkit
}

export default chartkit
export { chartkit }
