import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getDb, webhookEndpoints } from '@chartkit/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { getDb as _getDb, workspaces } from '@chartkit/db'
import crypto from 'crypto'

const createWebhookSchema = z.object({
  url: z.string().url(),
  events: z
    .array(z.enum(['chart.completed', 'chart.failed']))
    .min(1)
    .default(['chart.completed', 'chart.failed']),
})

async function getWorkspaceId(userId: string): Promise<string | null> {
  const db = _getDb()
  const [ws] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.userId, userId))
    .limit(1)
  return ws?.id ?? null
}

// POST /api/webhooks — create endpoint
export async function POST(request: NextRequest) {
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

  const parsed = createWebhookSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation error', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const secret = crypto.randomBytes(32).toString('hex')
  const db = getDb()

  const [endpoint] = await db
    .insert(webhookEndpoints)
    .values({
      workspaceId,
      url: parsed.data.url,
      events: parsed.data.events,
      secret,
      isActive: true,
    })
    .returning()

  return NextResponse.json(
    {
      ...endpoint,
      secret, // Only shown once
    },
    { status: 201 }
  )
}

// GET /api/webhooks — list
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = await getWorkspaceId(session.user.id)
  if (!workspaceId) {
    return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
  }

  const db = getDb()
  const endpoints = await db
    .select({
      id: webhookEndpoints.id,
      url: webhookEndpoints.url,
      events: webhookEndpoints.events,
      isActive: webhookEndpoints.isActive,
      createdAt: webhookEndpoints.createdAt,
    })
    .from(webhookEndpoints)
    .where(eq(webhookEndpoints.workspaceId, workspaceId))

  return NextResponse.json({ endpoints })
}
