import { getDb, subscriptions } from '@chartkit/db'
import { eq } from 'drizzle-orm'

export const TIER_LIMITS = {
  free: 50,
  pro: 5000,
  business: Infinity,
} as const

export type Tier = 'free' | 'pro' | 'business'

export async function getUserTier(workspaceId: string): Promise<{
  tier: Tier
  monthlyChartsUsed: number
  limit: number
}> {
  const db = getDb()

  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1)

  const tier = (sub?.tier ?? 'free') as Tier
  const monthlyChartsUsed = sub?.monthlyChartsUsed ?? 0
  const limit = TIER_LIMITS[tier]

  return { tier, monthlyChartsUsed, limit }
}

export async function canGenerate(workspaceId: string): Promise<boolean> {
  const { tier, monthlyChartsUsed, limit } = await getUserTier(workspaceId)
  if (tier === 'business') return true
  return monthlyChartsUsed < limit
}

export async function getRemainingCredits(workspaceId: string): Promise<number> {
  const { tier, monthlyChartsUsed, limit } = await getUserTier(workspaceId)
  if (tier === 'business') return Infinity
  return Math.max(0, limit - monthlyChartsUsed)
}

export async function incrementChartsUsed(workspaceId: string): Promise<void> {
  const db = getDb()

  const [sub] = await db
    .select({ id: subscriptions.id, monthlyChartsUsed: subscriptions.monthlyChartsUsed })
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1)

  if (!sub) return

  await db
    .update(subscriptions)
    .set({ monthlyChartsUsed: (sub.monthlyChartsUsed ?? 0) + 1 })
    .where(eq(subscriptions.workspaceId, workspaceId))
}
