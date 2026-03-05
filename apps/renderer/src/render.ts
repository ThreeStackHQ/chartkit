import { createCanvas } from '@napi-rs/canvas'
import {
  Chart,
  registerables,
  type ChartConfiguration,
  type ChartType as CjsChartType,
} from 'chart.js'
import sharp from 'sharp'
import crypto from 'crypto'

// Register all Chart.js components
Chart.register(...registerables)

export type ChartType = 'bar' | 'line' | 'pie' | 'doughnut' | 'radar' | 'scatter' | 'horizontalBar'
export type ChartFormat = 'png' | 'webp' | 'svg'

export interface RenderOptions {
  type: ChartType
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
  format: ChartFormat
  width: number
  height: number
  backgroundColor: string
}

// Cache key for deduplication
export function getCacheKey(opts: RenderOptions): string {
  const input = `${opts.type}${JSON.stringify(opts.data)}${JSON.stringify(opts.options ?? {})}${opts.format}${opts.width}${opts.height}${opts.backgroundColor}`
  return crypto.createHash('sha256').update(input).digest('hex')
}

// Map horizontalBar to Chart.js 'bar' with indexAxis: 'y'
function normalizeType(type: ChartType): CjsChartType {
  if (type === 'horizontalBar') return 'bar'
  return type as CjsChartType
}

export async function renderChart(opts: RenderOptions): Promise<Buffer> {
  const { type, data, options = {}, width, height, backgroundColor } = opts
  const isHorizontal = type === 'horizontalBar'
  const chartType = normalizeType(type)

  // Create offscreen canvas
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')

  // Fill background
  ctx.fillStyle = backgroundColor
  ctx.fillRect(0, 0, width, height)

  const config: ChartConfiguration = {
    type: chartType,
    data: {
      labels: data.labels ?? [],
      datasets: data.datasets.map((ds) => ({ ...ds })),
    },
    options: {
      responsive: false,
      animation: false as unknown as undefined,
      ...(isHorizontal ? { indexAxis: 'y' as const } : {}),
      plugins: {
        legend: { display: true },
        ...(typeof options['plugins'] === 'object' && options['plugins'] !== null
          ? (options['plugins'] as Record<string, unknown>)
          : {}),
      },
      ...options,
    },
  }

  // Render chart to canvas (cast needed for Chart.js type compatibility)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  new Chart(ctx as any, config)

  // Export to Buffer
  let buffer: Buffer

  if (opts.format === 'webp') {
    const pngBuffer = canvas.toBuffer('image/png')
    buffer = await sharp(pngBuffer).webp({ quality: 85 }).toBuffer()
  } else {
    // png (default) or svg fallback to png
    const pngBuffer = canvas.toBuffer('image/png')
    buffer = await sharp(pngBuffer).png({ compressionLevel: 6 }).toBuffer()
  }

  return buffer
}
