import bcryptjs from 'bcryptjs'
import { getDb, workspaceApiKeys } from '@chartkit/db'
import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

// In-memory sliding window rate limiter: 100 req/min per API key
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()

function checkRateLimit(keyId: string): { allowed: boolean; remaining: number } {
  const now = Date.now()
  const windowMs = 60_000
  const limit = 100

  let entry = rateLimitMap.get(keyId)
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs }
    rateLimitMap.set(keyId, entry)
  }

  entry.count++

  if (entry.count > limit) {
    return { allowed: false, remaining: 0 }
  }

  return { allowed: true, remaining: limit - entry.count }
}

export async function authenticateApiKey(
  request: NextRequest
): Promise<{ workspaceId: string; keyId: string } | null> {
  const apiKey = request.headers.get('X-API-Key')
  if (!apiKey) return null

  // Keys start with ck_live_
  if (!apiKey.startsWith('ck_live_')) return null

  const db = getDb()

  // Fetch all active keys
  const keys = await db
    .select({
      id: workspaceApiKeys.id,
      keyHash: workspaceApiKeys.keyHash,
      workspaceId: workspaceApiKeys.workspaceId,
      isActive: workspaceApiKeys.isActive,
    })
    .from(workspaceApiKeys)
    .where(eq(workspaceApiKeys.isActive, true))

  // Timing-safe compare
  for (const key of keys) {
    const match = await bcryptjs.compare(apiKey, key.keyHash)
    if (match) {
      // Update lastUsedAt (non-blocking)
      db.update(workspaceApiKeys)
        .set({ lastUsedAt: new Date() })
        .where(eq(workspaceApiKeys.id, key.id))
        .catch(() => {})

      return { workspaceId: key.workspaceId, keyId: key.id }
    }
  }

  return null
}

type AuthSuccess = { ok: true; workspaceId: string; keyId: string }
type AuthFailure = { ok: false; response: NextResponse }

export async function authenticateWithRateLimit(
  request: NextRequest
): Promise<AuthSuccess | AuthFailure> {
  const auth = await authenticateApiKey(request)
  if (!auth) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Unauthorized: Invalid or missing X-API-Key header' },
        { status: 401, headers: CORS_HEADERS }
      ),
    }
  }

  const { allowed } = checkRateLimit(auth.keyId)
  if (!allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Rate limit exceeded: 100 req/min per API key' },
        { status: 429, headers: CORS_HEADERS }
      ),
    }
  }

  return { ok: true, workspaceId: auth.workspaceId, keyId: auth.keyId }
}

// CORS headers for /api/v1/*
export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
}
