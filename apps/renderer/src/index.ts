import 'dotenv/config'
import { Worker, type ConnectionOptions } from 'bullmq'
import { getDb, charts } from '@chartkit/db'
import { eq } from 'drizzle-orm'
import { renderChart, getCacheKey, type RenderOptions } from './render'
import { uploadToR2, fileExistsInR2 } from './r2'
import { fireWebhooks } from './webhooks'

const REDIS_URL = process.env['REDIS_URL'] ?? 'redis://localhost:6379'

// Parse Redis URL into ConnectionOptions to avoid version conflicts
function parseRedisUrl(url: string): ConnectionOptions {
  const parsed = new URL(url)
  return {
    host: parsed.hostname,
    port: parsed.port ? parseInt(parsed.port, 10) : 6379,
    password: parsed.password || undefined,
    db: parsed.pathname ? parseInt(parsed.pathname.slice(1), 10) || 0 : 0,
    maxRetriesPerRequest: null,
  }
}

const connection = parseRedisUrl(REDIS_URL)

const worker = new Worker(
  'chart-render',
  async (job) => {
    const {
      chartId,
      workspaceId,
      type,
      data,
      options,
      format,
      width,
      height,
      backgroundColor,
    } = job.data as {
      chartId: string
      workspaceId: string
      type: RenderOptions['type']
      data: RenderOptions['data']
      options: Record<string, unknown>
      format: RenderOptions['format']
      width: number
      height: number
      backgroundColor: string
    }

    console.log(`[renderer] Processing chart ${chartId} (${type}, ${format})`)

    const db = getDb()

    // Mark as processing
    await db
      .update(charts)
      .set({ status: 'processing' })
      .where(eq(charts.id, chartId))

    const renderOpts: RenderOptions = {
      type,
      data,
      options,
      format,
      width,
      height,
      backgroundColor,
    }

    // Check cache
    const cacheKey = getCacheKey(renderOpts)
    const r2Key = `charts/${cacheKey}.${format === 'svg' ? 'png' : format}`
    const publicUrl = process.env['R2_PUBLIC_URL'] ?? ''
    let imageUrl = `${publicUrl}/${r2Key}`

    const cached = await fileExistsInR2(r2Key)

    if (!cached) {
      // Render chart
      const buffer = await renderChart(renderOpts)

      // Upload to R2
      imageUrl = await uploadToR2({
        key: r2Key,
        buffer,
        format: format === 'svg' ? 'png' : format,
      })
    }

    // Mark completed
    await db
      .update(charts)
      .set({
        status: 'completed',
        imageUrl,
        cachedAt: cached ? new Date() : null,
      })
      .where(eq(charts.id, chartId))

    console.log(`[renderer] Chart ${chartId} completed → ${imageUrl}`)

    // Fire webhooks
    await fireWebhooks({
      chartId,
      workspaceId,
      event: 'chart.completed',
      payload: {
        chartId,
        status: 'completed',
        imageUrl,
        format,
        width,
        height,
        type,
      },
    })
  },
  {
    connection,
    concurrency: 5,
    limiter: {
      max: 10,
      duration: 1000,
    },
  }
)

worker.on('failed', async (job, err) => {
  if (!job) return
  const { chartId, workspaceId, type, format, width, height } = job.data as {
    chartId: string
    workspaceId: string
    type: string
    format: string
    width: number
    height: number
  }

  console.error(`[renderer] Chart ${chartId} failed:`, err.message)

  const db = getDb()
  await db
    .update(charts)
    .set({ status: 'failed' })
    .where(eq(charts.id, chartId))

  await fireWebhooks({
    chartId,
    workspaceId,
    event: 'chart.failed',
    payload: {
      chartId,
      status: 'failed',
      error: err.message,
      type,
      format,
      width,
      height,
    },
  })
})

worker.on('ready', () => {
  console.log('[renderer] ChartKit Renderer Worker ready')
})

// Graceful shutdown
async function shutdown() {
  console.log('[renderer] Shutting down...')
  await worker.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

console.log('[renderer] ChartKit Renderer Worker starting...')
