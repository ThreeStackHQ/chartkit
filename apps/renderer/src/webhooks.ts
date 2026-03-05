import crypto from 'crypto'
import { getDb, webhookDeliveries, webhookEndpoints } from '@chartkit/db'
import { eq } from 'drizzle-orm'

export function signPayload(secret: string, payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex')
}

interface WebhookEndpoint {
  id: string
  url: string
  secret: string
  isActive: boolean
  events: string[]
}

export async function fireWebhooks(params: {
  chartId: string
  workspaceId: string
  event: 'chart.completed' | 'chart.failed'
  payload: Record<string, unknown>
}): Promise<void> {
  const db = getDb()

  const endpointRows = await db
    .select()
    .from(webhookEndpoints)
    .where(eq(webhookEndpoints.workspaceId, params.workspaceId))

  const active: WebhookEndpoint[] = endpointRows.filter(
    (e: WebhookEndpoint) => e.isActive && e.events.includes(params.event)
  )

  // Fire all webhooks concurrently (best-effort)
  await Promise.allSettled(
    active.map(async (endpoint: WebhookEndpoint) => {
      const [delivery] = await db
        .insert(webhookDeliveries)
        .values({
          endpointId: endpoint.id,
          chartId: params.chartId,
          event: params.event,
          status: 'pending',
          attempts: 1,
        })
        .returning()

      if (!delivery) return

      const body = JSON.stringify(params.payload)
      const signature = signPayload(endpoint.secret, body)

      const delays = [0, 30_000, 300_000, 1_800_000]
      let lastError = ''
      let success = false

      for (let i = 0; i < delays.length; i++) {
        const delay = delays[i] ?? 0
        if (delay > 0) {
          await new Promise((r) => setTimeout(r, delay))
        }

        try {
          const res = await fetch(endpoint.url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-ChartKit-Signature': `sha256=${signature}`,
              'X-ChartKit-Event': params.event,
            },
            body,
            signal: AbortSignal.timeout(15_000),
          })

          lastError = `${res.status} ${res.statusText}`
          if (res.ok) {
            success = true
            await db
              .update(webhookDeliveries)
              .set({ status: 'delivered', response: lastError, attempts: i + 1 })
              .where(eq(webhookDeliveries.id, delivery.id))
            break
          }
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Unknown error'
        }
      }

      if (!success) {
        await db
          .update(webhookDeliveries)
          .set({ status: 'failed', response: lastError, attempts: delays.length })
          .where(eq(webhookDeliveries.id, delivery.id))
      }
    })
  )
}
