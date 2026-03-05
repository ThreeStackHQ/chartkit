import { NextRequest, NextResponse } from 'next/server'
import { getDb, charts } from '@chartkit/db'
import { eq, and } from 'drizzle-orm'
import { authenticateWithRateLimit, CORS_HEADERS } from '@/lib/apiAuth'

// OPTIONS — CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}

// GET /api/v1/charts/:id — poll status
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await authenticateWithRateLimit(request)
  if (!auth.ok) return auth.response

  const { workspaceId } = auth
  const db = getDb()

  const [chart] = await db
    .select()
    .from(charts)
    .where(and(eq(charts.id, params.id), eq(charts.workspaceId, workspaceId)))
    .limit(1)

  if (!chart) {
    return NextResponse.json(
      { error: 'Chart not found' },
      { status: 404, headers: CORS_HEADERS }
    )
  }

  return NextResponse.json(
    {
      chartId: chart.id,
      status: chart.status,
      type: chart.type,
      format: chart.format,
      width: chart.width,
      height: chart.height,
      imageUrl: chart.imageUrl,
      createdAt: chart.createdAt,
      cachedAt: chart.cachedAt,
    },
    { headers: CORS_HEADERS }
  )
}

// DELETE /api/v1/charts/:id — soft delete
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await authenticateWithRateLimit(request)
  if (!auth.ok) return auth.response

  const { workspaceId } = auth
  const db = getDb()

  const [chart] = await db
    .select({ id: charts.id })
    .from(charts)
    .where(and(eq(charts.id, params.id), eq(charts.workspaceId, workspaceId)))
    .limit(1)

  if (!chart) {
    return NextResponse.json(
      { error: 'Chart not found' },
      { status: 404, headers: CORS_HEADERS }
    )
  }

  await db.delete(charts).where(eq(charts.id, params.id))

  return NextResponse.json({ success: true }, { headers: CORS_HEADERS })
}
