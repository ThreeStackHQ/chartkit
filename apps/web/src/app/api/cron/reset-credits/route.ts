import { NextRequest, NextResponse } from 'next/server'
import { getDb, subscriptions } from '@chartkit/db'
import { sql } from 'drizzle-orm'

export async function GET(request: NextRequest) {
  const cronSecret = request.headers.get('authorization')?.replace('Bearer ', '')
  const expected = process.env['CRON_SECRET']

  if (!expected || cronSecret !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()

  // Reset all workspaces' monthly chart usage
  const result = await db
    .update(subscriptions)
    .set({
      monthlyChartsUsed: 0,
      monthlyResetAt: new Date(),
    })
    .returning({ id: subscriptions.id })

  return NextResponse.json({
    success: true,
    reset: result.length,
    timestamp: new Date().toISOString(),
  })
}
