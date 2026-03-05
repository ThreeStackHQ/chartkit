import { Queue, type ConnectionOptions } from 'bullmq'

function getRedisConnection(): ConnectionOptions {
  const url = process.env['REDIS_URL'] ?? 'redis://localhost:6379'
  try {
    const parsed = new URL(url)
    return {
      host: parsed.hostname || 'localhost',
      port: parsed.port ? parseInt(parsed.port, 10) : 6379,
      password: parsed.password || undefined,
      db: parsed.pathname ? parseInt(parsed.pathname.slice(1), 10) || 0 : 0,
      maxRetriesPerRequest: null,
    }
  } catch {
    return { host: 'localhost', port: 6379, maxRetriesPerRequest: null }
  }
}

let _chartQueue: Queue | null = null
let _webhookQueue: Queue | null = null

export function getChartQueue(): Queue {
  if (!_chartQueue) {
    _chartQueue = new Queue('chart-render', {
      connection: getRedisConnection(),
    })
  }
  return _chartQueue
}

export function getWebhookQueue(): Queue {
  if (!_webhookQueue) {
    _webhookQueue = new Queue('webhook-deliver', {
      connection: getRedisConnection(),
    })
  }
  return _webhookQueue
}
