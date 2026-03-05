import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getDb, charts } from '@chartkit/db'
import { eq, desc } from 'drizzle-orm'
import { authenticateWithRateLimit, CORS_HEADERS } from '@/lib/apiAuth'
import { canGenerate, incrementChartsUsed } from '@/lib/tier'
import { getChartQueue } from '@/lib/queue'

const chartBodySchema = z.object({
  type: z.enum(['bar', 'line', 'pie', 'doughnut', 'radar', 'scatter', 'horizontalBar']),
  data: z.object({
    labels: z.array(z.string()).optional(),
    datasets: z.array(
      z.object({
        label: z.string().optional(),
        data: z.array(z.union([z.number(), z.null()])),
        backgroundColor: z.union([z.string(), z.array(z.string())]).optional(),
        borderColor: z.union([z.string(), z.array(z.string())]).optional(),
        borderWidth: z.number().optional(),
        fill: z.boolean().optional(),
        tension: z.number().optional(),
      })
    ),
  }),
  options: z.record(z.unknown()).optional(),
  format: z.enum(['png', 'webp', 'svg']).default('png'),
  width: z.number().int().min(100).max(4096).default(800),
  height: z.number().int().min(100).max(4096).default(400),
  backgroundColor: z.string().default('#ffffff'),
})

// OPTIONS — CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}

// POST /api/v1/charts — generate a chart
export async function POST(request: NextRequest) {
  const auth = await authenticateWithRateLimit(request)
  if (!auth.ok) return auth.response

  const { workspaceId } = auth

  // Check tier quota
  const allowed = await canGenerate(workspaceId)
  if (!allowed) {
    return NextResponse.json(
      { error: 'Monthly chart quota exceeded. Upgrade your plan.' },
      { status: 403, headers: CORS_HEADERS }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400, headers: CORS_HEADERS }
    )
  }

  const parsed = chartBodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation error', details: parsed.error.flatten() },
      { status: 400, headers: CORS_HEADERS }
    )
  }

  const input = parsed.data
  const db = getDb()

  // Insert chart row
  const [chart] = await db
    .insert(charts)
    .values({
      workspaceId,
      type: input.type,
      config: {
        data: input.data,
        options: input.options ?? {},
      },
      format: input.format,
      width: input.width,
      height: input.height,
      backgroundColor: input.backgroundColor,
      status: 'pending',
    })
    .returning()

  if (!chart) {
    return NextResponse.json(
      { error: 'Failed to create chart' },
      { status: 500, headers: CORS_HEADERS }
    )
  }

  // Increment usage
  await incrementChartsUsed(workspaceId)

  // Enqueue render job
  const queue = getChartQueue()
  await queue.add('render', {
    chartId: chart.id,
    workspaceId,
    type: input.type,
    data: input.data,
    options: input.options ?? {},
    format: input.format,
    width: input.width,
    height: input.height,
    backgroundColor: input.backgroundColor,
  })

  return NextResponse.json(
    {
      chartId: chart.id,
      status: 'pending',
      createdAt: chart.createdAt,
    },
    { status: 202, headers: CORS_HEADERS }
  )
}

// GET /api/v1/charts — list charts (paginated)
export async function GET(request: NextRequest) {
  const auth = await authenticateWithRateLimit(request)
  if (!auth.ok) return auth.response

  const { workspaceId } = auth
  const { searchParams } = new URL(request.url)
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
  const pageSize = 20
  const offset = (page - 1) * pageSize

  const db = getDb()
  const rows = await db
    .select()
    .from(charts)
    .where(eq(charts.workspaceId, workspaceId))
    .orderBy(desc(charts.createdAt))
    .limit(pageSize)
    .offset(offset)

  return NextResponse.json(
    {
      charts: rows,
      page,
      pageSize,
    },
    { headers: CORS_HEADERS }
  )
}
