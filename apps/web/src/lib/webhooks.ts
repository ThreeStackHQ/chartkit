import crypto from 'crypto'
import { getDb, webhookDeliveries, webhookEndpoints } from '@chartkit/db'
import { eq } from 'drizzle-orm'
import { getWebhookQueue } from './queue'

// SEC-003 FIX: SSRF prevention — block private/internal IP ranges and non-HTTPS URLs
const PRIVATE_IP_PATTERNS = [
  /^127\./,                          // 127.0.0.0/8 (loopback)
  /^10\./,                           // 10.0.0.0/8 (private)
  /^172\.(1[6-9]|2\d|3[01])\./,     // 172.16.0.0/12 (private)
  /^192\.168\./,                     // 192.168.0.0/16 (private)
  /^169\.254\./,                     // 169.254.0.0/16 (link-local / AWS metadata)
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,  // 100.64.0.0/10 (CGNAT)
  /^::1$/,                           // IPv6 loopback
  /^fc00:/i,                         // IPv6 unique local
  /^fe80:/i,                         // IPv6 link-local
]

export function isPrivateUrl(urlString: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(urlString)
  } catch {
    return true // Unparseable URL — block it
  }

  // Only allow HTTPS
  if (parsed.protocol !== 'https:') return true

  const hostname = parsed.hostname.toLowerCase()

  // Block localhost by name
  if (hostname === 'localhost' || hostname === '0.0.0.0') return true

  // Block private IP ranges
  for (const pattern of PRIVATE_IP_PATTERNS) {
    if (pattern.test(hostname)) return true
  }

  return false
}

export async function scheduleWebhook(params: {
  chartId: string
  workspaceId: string
  event: 'chart.completed' | 'chart.failed'
  payload: Record<string, unknown>
}) {
  const db = getDb()

  const endpoints = await db
    .select()
    .from(webhookEndpoints)
    .where(eq(webhookEndpoints.workspaceId, params.workspaceId))

  const activeEndpoints = endpoints.filter(
    (e) => e.isActive && e.events.includes(params.event)
  )

  const queue = getWebhookQueue()

  for (const endpoint of activeEndpoints) {
    // SEC-003: Validate webhook URL before queuing
    if (isPrivateUrl(endpoint.url)) {
      console.warn(`[webhooks] SSRF blocked: ${endpoint.url}`)
      continue
    }

    const [delivery] = await db
      .insert(webhookDeliveries)
      .values({
        endpointId: endpoint.id,
        chartId: params.chartId,
        event: params.event,
        status: 'pending',
        attempts: 0,
      })
      .returning()

    if (!delivery) continue

    await queue.add(
      'deliver',
      {
        deliveryId: delivery.id,
        endpointId: endpoint.id,
        url: endpoint.url,
        secret: endpoint.secret,
        event: params.event,
        payload: params.payload,
      },
      {
        attempts: 3,
        backoff: {
          type: 'fixed',
          // 30s, 5min, 30min
          delay: 30_000,
        },
      }
    )
  }
}

export function signPayload(secret: string, payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex')
}

export async function deliverWebhook(params: {
  deliveryId: string
  url: string
  secret: string
  event: string
  payload: Record<string, unknown>
}): Promise<void> {
  // SEC-003: Double-check SSRF protection at delivery time
  if (isPrivateUrl(params.url)) {
    throw new Error(`SSRF blocked: private/internal URL not allowed (${params.url})`)
  }

  const db = getDb()
  const body = JSON.stringify(params.payload)
  const signature = signPayload(params.secret, body)

  let responseText = ''
  let success = false

  try {
    const response = await fetch(params.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-ChartKit-Signature': `sha256=${signature}`,
        'X-ChartKit-Event': params.event,
      },
      body,
      signal: AbortSignal.timeout(15_000),
    })

    responseText = `${response.status} ${response.statusText}`
    success = response.ok
  } catch (error) {
    responseText = error instanceof Error ? error.message : 'Unknown error'
    success = false
  }

  await db
    .update(webhookDeliveries)
    .set({
      status: success ? 'delivered' : 'failed',
      response: responseText,
      attempts: 1, // Will be incremented by BullMQ
    })
    .where(eq(webhookDeliveries.id, params.deliveryId))

  if (!success) {
    throw new Error(`Webhook delivery failed: ${responseText}`)
  }
}
