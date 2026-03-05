import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getDb, webhookEndpoints, workspaces } from '@chartkit/db'
import { eq, and } from 'drizzle-orm'
import { auth } from '@/lib/auth'

async function getWorkspaceId(userId: string): Promise<string | null> {
  const db = getDb()
  const [ws] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.userId, userId))
    .limit(1)
  return ws?.id ?? null
}

const updateWebhookSchema = z.object({
  url: z.string().url().optional(),
  events: z.array(z.enum(['chart.completed', 'chart.failed'])).min(1).optional(),
  isActive: z.boolean().optional(),
})

// PATCH /api/webhooks/:id
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = await getWorkspaceId(session.user.id)
  if (!workspaceId) {
    return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = updateWebhookSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation error', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const db = getDb()

  // Ownership check
  const [endpoint] = await db
    .select({ id: webhookEndpoints.id })
    .from(webhookEndpoints)
    .where(
      and(
        eq(webhookEndpoints.id, params.id),
        eq(webhookEndpoints.workspaceId, workspaceId)
      )
    )
    .limit(1)

  if (!endpoint) {
    return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
  }

  const updates: Partial<typeof parsed.data> = {}
  if (parsed.data.url !== undefined) updates.url = parsed.data.url
  if (parsed.data.events !== undefined) updates.events = parsed.data.events
  if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive

  const [updated] = await db
    .update(webhookEndpoints)
    .set(updates)
    .where(eq(webhookEndpoints.id, params.id))
    .returning()

  return NextResponse.json({ endpoint: updated })
}

// DELETE /api/webhooks/:id
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = await getWorkspaceId(session.user.id)
  if (!workspaceId) {
    return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
  }

  const db = getDb()

  const [endpoint] = await db
    .select({ id: webhookEndpoints.id })
    .from(webhookEndpoints)
    .where(
      and(
        eq(webhookEndpoints.id, params.id),
        eq(webhookEndpoints.workspaceId, workspaceId)
      )
    )
    .limit(1)

  if (!endpoint) {
    return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
  }

  await db
    .delete(webhookEndpoints)
    .where(eq(webhookEndpoints.id, params.id))

  return NextResponse.json({ success: true })
}
