import crypto from 'crypto'
import { getDb, webhookDeliveries, webhookEndpoints } from '@chartkit/db'
import { eq } from 'drizzle-orm'
import { getWebhookQueue } from './queue'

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
