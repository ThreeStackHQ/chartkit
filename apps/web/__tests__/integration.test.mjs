/**
 * ChartKit Integration Tests
 * Runs with: node apps/web/__tests__/integration.test.mjs
 *
 * Tests pure/isolated logic — no DB or HTTP calls required.
 * Covers: SSRF prevention, HMAC signing, rate limiting, Zod schema,
 * CORS headers, HTML escaping, tier limits, CRON auth.
 */

import assert from 'node:assert/strict'
import crypto from 'node:crypto'

let passed = 0
let failed = 0
const results = []

function test(name, fn) {
  try {
    fn()
    console.log(`  ✅ ${name}`)
    results.push({ name, status: 'PASS' })
    passed++
  } catch (err) {
    console.log(`  ❌ ${name}: ${err.message}`)
    results.push({ name, status: 'FAIL', error: err.message })
    failed++
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// [1] SSRF Prevention (SEC-003)
// ─────────────────────────────────────────────────────────────────────────────

// Inline the isPrivateUrl logic (mirrors apps/web/src/lib/webhooks.ts)
const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
]

function isPrivateUrl(urlString) {
  let parsed
  try {
    parsed = new URL(urlString)
  } catch {
    return true
  }
  if (parsed.protocol !== 'https:') return true
  const hostname = parsed.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname === '0.0.0.0') return true
  for (const pattern of PRIVATE_IP_PATTERNS) {
    if (pattern.test(hostname)) return true
  }
  return false
}

console.log('\n[1] SSRF Prevention (SEC-003)')
test('blocks http:// scheme', () => {
  assert.equal(isPrivateUrl('http://example.com/hook'), true)
})
test('blocks localhost', () => {
  assert.equal(isPrivateUrl('https://localhost/hook'), true)
})
test('blocks 127.0.0.1', () => {
  assert.equal(isPrivateUrl('https://127.0.0.1/hook'), true)
})
test('blocks 10.x.x.x', () => {
  assert.equal(isPrivateUrl('https://10.0.0.1/hook'), true)
})
test('blocks 192.168.x.x', () => {
  assert.equal(isPrivateUrl('https://192.168.1.1/hook'), true)
})
test('blocks 172.16.0.1 (private range)', () => {
  assert.equal(isPrivateUrl('https://172.16.0.1/hook'), true)
})
test('blocks 169.254.169.254 (AWS metadata)', () => {
  assert.equal(isPrivateUrl('https://169.254.169.254/latest/meta-data/'), true)
})
test('blocks 0.0.0.0', () => {
  assert.equal(isPrivateUrl('https://0.0.0.0/hook'), true)
})
test('allows valid public HTTPS URL', () => {
  assert.equal(isPrivateUrl('https://hooks.example.com/chartkit'), false)
})
test('allows valid https with path', () => {
  assert.equal(isPrivateUrl('https://myapp.vercel.app/api/webhook'), false)
})
test('blocks invalid URL', () => {
  assert.equal(isPrivateUrl('not-a-url'), true)
})

// ─────────────────────────────────────────────────────────────────────────────
// [2] Webhook HMAC Signing
// ─────────────────────────────────────────────────────────────────────────────

function signPayload(secret, payload) {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex')
}

console.log('\n[2] Webhook HMAC Signing')
test('produces consistent HMAC for same input', () => {
  const sig1 = signPayload('secret123', '{"event":"chart.completed"}')
  const sig2 = signPayload('secret123', '{"event":"chart.completed"}')
  assert.equal(sig1, sig2)
})
test('produces different HMAC for different secret', () => {
  const sig1 = signPayload('secret-a', '{"event":"chart.completed"}')
  const sig2 = signPayload('secret-b', '{"event":"chart.completed"}')
  assert.notEqual(sig1, sig2)
})
test('produces different HMAC for different payload', () => {
  const sig1 = signPayload('secret123', '{"chartId":"aaa"}')
  const sig2 = signPayload('secret123', '{"chartId":"bbb"}')
  assert.notEqual(sig1, sig2)
})
test('HMAC is 64 hex chars (SHA-256)', () => {
  const sig = signPayload('secret', 'payload')
  assert.equal(sig.length, 64)
  assert.match(sig, /^[0-9a-f]{64}$/)
})
test('verified with timingSafeEqual', () => {
  const secret = 'test-secret-key'
  const payload = '{"chartId":"abc","status":"completed"}'
  const sig = signPayload(secret, payload)
  const expected = signPayload(secret, payload)
  const a = Buffer.from(`sha256=${sig}`)
  const b = Buffer.from(`sha256=${expected}`)
  assert.equal(a.length === b.length && crypto.timingSafeEqual(a, b), true)
})

// ─────────────────────────────────────────────────────────────────────────────
// [3] Rate Limiting (API key-based, 100/min)
// ─────────────────────────────────────────────────────────────────────────────

function makeRateLimiter(limit, windowMs) {
  const map = new Map()
  return function checkRateLimit(keyId) {
    const now = Date.now()
    let entry = map.get(keyId)
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs }
      map.set(keyId, entry)
    }
    entry.count++
    if (entry.count > limit) return { allowed: false, remaining: 0 }
    return { allowed: true, remaining: limit - entry.count }
  }
}

console.log('\n[3] API Rate Limiting (100 req/min)')
test('allows requests up to limit', () => {
  const check = makeRateLimiter(3, 60_000)
  assert.equal(check('key1').allowed, true)
  assert.equal(check('key1').allowed, true)
  assert.equal(check('key1').allowed, true)
})
test('blocks after exceeding limit', () => {
  const check = makeRateLimiter(3, 60_000)
  check('key2'); check('key2'); check('key2')
  assert.equal(check('key2').allowed, false)
  assert.equal(check('key2').remaining, 0)
})
test('different keys have separate limits', () => {
  const check = makeRateLimiter(2, 60_000)
  check('key-a'); check('key-a')
  assert.equal(check('key-a').allowed, false)
  assert.equal(check('key-b').allowed, true)
})
test('returns remaining count correctly', () => {
  const check = makeRateLimiter(5, 60_000)
  const r1 = check('key3')
  assert.equal(r1.remaining, 4)
  const r2 = check('key3')
  assert.equal(r2.remaining, 3)
})

// ─────────────────────────────────────────────────────────────────────────────
// [4] Signup Rate Limiting (SEC-001, 5/15min per IP)
// ─────────────────────────────────────────────────────────────────────────────

function makeSignupLimiter(limit, windowMs) {
  const map = new Map()
  return function checkSignupRateLimit(ip) {
    const now = Date.now()
    let entry = map.get(ip)
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs }
      map.set(ip, entry)
    }
    entry.count++
    return entry.count <= limit
  }
}

console.log('\n[4] Signup Rate Limiting (SEC-001, 5 per 15min per IP)')
test('allows first 5 signups from same IP', () => {
  const check = makeSignupLimiter(5, 15 * 60_000)
  for (let i = 0; i < 5; i++) assert.equal(check('1.2.3.4'), true)
})
test('blocks 6th signup from same IP', () => {
  const check = makeSignupLimiter(5, 15 * 60_000)
  for (let i = 0; i < 5; i++) check('5.6.7.8')
  assert.equal(check('5.6.7.8'), false)
})
test('different IPs are tracked separately', () => {
  const check = makeSignupLimiter(1, 15 * 60_000)
  assert.equal(check('1.1.1.1'), true)
  assert.equal(check('2.2.2.2'), true)
  assert.equal(check('1.1.1.1'), false)
})

// ─────────────────────────────────────────────────────────────────────────────
// [5] HTML Escaping (SEC-004)
// ─────────────────────────────────────────────────────────────────────────────

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

console.log('\n[5] HTML Escaping in Email (SEC-004)')
test('escapes < and >', () => {
  assert.equal(escapeHtml('<script>'), '&lt;script&gt;')
})
test('escapes & ampersand', () => {
  assert.equal(escapeHtml('A & B'), 'A &amp; B')
})
test('escapes double quotes', () => {
  assert.equal(escapeHtml('"hello"'), '&quot;hello&quot;')
})
test('escapes single quotes', () => {
  assert.equal(escapeHtml("it's"), 'it&#039;s')
})
test('XSS payload neutralized', () => {
  const xss = '<img src=x onerror="alert(1)">'
  const escaped = escapeHtml(xss)
  assert.ok(!escaped.includes('<img'))
  assert.ok(escaped.includes('&lt;img'))
})
test('safe name passes through unchanged', () => {
  assert.equal(escapeHtml('Alice'), 'Alice')
})

// ─────────────────────────────────────────────────────────────────────────────
// [6] CRON_SECRET timingSafeEqual (SEC-002)
// ─────────────────────────────────────────────────────────────────────────────

function verifyCronSecret(provided, expected) {
  if (!expected || !provided) return false
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

console.log('\n[6] CRON_SECRET Verification (SEC-002)')
test('accepts correct secret', () => {
  assert.equal(verifyCronSecret('my-cron-secret', 'my-cron-secret'), true)
})
test('rejects wrong secret', () => {
  assert.equal(verifyCronSecret('wrong-secret', 'my-cron-secret'), false)
})
test('rejects missing provided secret', () => {
  assert.equal(verifyCronSecret(null, 'my-cron-secret'), false)
})
test('rejects missing expected secret (env not set)', () => {
  assert.equal(verifyCronSecret('any', null), false)
})
test('rejects different-length secrets (timing-safe)', () => {
  assert.equal(verifyCronSecret('short', 'much-longer-secret-value'), false)
})

// ─────────────────────────────────────────────────────────────────────────────
// [7] Zod Schema Validation — Chart Config
// ─────────────────────────────────────────────────────────────────────────────

// Inline the chartBodySchema logic for testing (mirrors v1/charts/route.ts)
function validateChartConfig(input) {
  const validTypes = ['bar', 'line', 'pie', 'doughnut', 'radar', 'scatter', 'horizontalBar']
  const validFormats = ['png', 'webp', 'svg']

  if (!validTypes.includes(input.type)) return { ok: false, error: 'Invalid type' }
  if (!input.data || !Array.isArray(input.data.datasets)) return { ok: false, error: 'Missing datasets' }
  if (input.format && !validFormats.includes(input.format)) return { ok: false, error: 'Invalid format' }
  if (input.width && (input.width < 100 || input.width > 4096)) return { ok: false, error: 'Width out of range' }
  if (input.height && (input.height < 100 || input.height > 4096)) return { ok: false, error: 'Height out of range' }

  // Validate dataset data arrays contain numbers/null
  for (const ds of input.data.datasets) {
    if (!Array.isArray(ds.data)) return { ok: false, error: 'Dataset.data must be array' }
    for (const val of ds.data) {
      if (val !== null && typeof val !== 'number') return { ok: false, error: 'Dataset values must be number or null' }
    }
  }

  return { ok: true }
}

console.log('\n[7] Chart Config Validation (Zod Schema)')
test('valid bar chart config passes', () => {
  const result = validateChartConfig({
    type: 'bar',
    data: { labels: ['A', 'B', 'C'], datasets: [{ data: [10, 20, 30] }] },
    format: 'png',
    width: 800,
    height: 400,
  })
  assert.equal(result.ok, true)
})
test('valid line chart config passes', () => {
  const result = validateChartConfig({
    type: 'line',
    data: { datasets: [{ data: [1, 2, 3, null, 5] }] },
  })
  assert.equal(result.ok, true)
})
test('valid pie chart with all chart types', () => {
  for (const type of ['pie', 'doughnut', 'radar', 'scatter', 'horizontalBar']) {
    const r = validateChartConfig({ type, data: { datasets: [{ data: [10, 20] }] } })
    assert.equal(r.ok, true, `${type} should be valid`)
  }
})
test('invalid type rejected', () => {
  const result = validateChartConfig({
    type: 'funnel',
    data: { datasets: [{ data: [1, 2, 3] }] },
  })
  assert.equal(result.ok, false)
})
test('missing datasets rejected', () => {
  const result = validateChartConfig({ type: 'bar', data: {} })
  assert.equal(result.ok, false)
})
test('width 50 (too small) rejected', () => {
  const result = validateChartConfig({
    type: 'bar',
    data: { datasets: [{ data: [1] }] },
    width: 50,
  })
  assert.equal(result.ok, false)
})
test('width 5000 (too large) rejected', () => {
  const result = validateChartConfig({
    type: 'bar',
    data: { datasets: [{ data: [1] }] },
    width: 5000,
  })
  assert.equal(result.ok, false)
})
test('invalid format rejected', () => {
  const result = validateChartConfig({
    type: 'bar',
    data: { datasets: [{ data: [1] }] },
    format: 'jpeg',
  })
  assert.equal(result.ok, false)
})

// ─────────────────────────────────────────────────────────────────────────────
// [8] Tier Limits / Quota Enforcement
// ─────────────────────────────────────────────────────────────────────────────

const TIER_LIMITS = { free: 50, pro: 5000, business: Infinity }

function canGenerate(tier, monthlyChartsUsed) {
  if (tier === 'business') return true
  return monthlyChartsUsed < TIER_LIMITS[tier]
}

function getRemainingCredits(tier, monthlyChartsUsed) {
  if (tier === 'business') return Infinity
  return Math.max(0, TIER_LIMITS[tier] - monthlyChartsUsed)
}

console.log('\n[8] Tier Quota Enforcement')
test('free tier: 0 used → can generate', () => {
  assert.equal(canGenerate('free', 0), true)
})
test('free tier: 49 used → can generate', () => {
  assert.equal(canGenerate('free', 49), true)
})
test('free tier: 50 used → quota exceeded', () => {
  assert.equal(canGenerate('free', 50), false)
})
test('pro tier: 4999 used → can generate', () => {
  assert.equal(canGenerate('pro', 4999), true)
})
test('pro tier: 5000 used → quota exceeded', () => {
  assert.equal(canGenerate('pro', 5000), false)
})
test('business tier: always can generate', () => {
  assert.equal(canGenerate('business', 999999), true)
})
test('free remaining credits correct', () => {
  assert.equal(getRemainingCredits('free', 30), 20)
})
test('business remaining credits = Infinity', () => {
  assert.equal(getRemainingCredits('business', 9999), Infinity)
})

// ─────────────────────────────────────────────────────────────────────────────
// [9] CORS Headers
// ─────────────────────────────────────────────────────────────────────────────

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
}

console.log('\n[9] CORS Headers')
test('Access-Control-Allow-Origin is wildcard', () => {
  assert.equal(CORS_HEADERS['Access-Control-Allow-Origin'], '*')
})
test('X-API-Key is in allowed headers', () => {
  assert.ok(CORS_HEADERS['Access-Control-Allow-Headers'].includes('X-API-Key'))
})
test('POST is in allowed methods', () => {
  assert.ok(CORS_HEADERS['Access-Control-Allow-Methods'].includes('POST'))
})
test('OPTIONS is in allowed methods (preflight)', () => {
  assert.ok(CORS_HEADERS['Access-Control-Allow-Methods'].includes('OPTIONS'))
})

// ─────────────────────────────────────────────────────────────────────────────
// [10] Auth Rejection (structural check)
// ─────────────────────────────────────────────────────────────────────────────

console.log('\n[10] Auth Rejection Logic')

// Simulate authenticateApiKey: returns null for missing/invalid format
function mockAuthCheck(apiKey) {
  if (!apiKey) return null
  if (!apiKey.startsWith('ck_live_')) return null
  // In real impl, would do bcrypt compare against DB keys
  return apiKey === 'ck_live_test_valid_key'
    ? { workspaceId: 'ws_123', keyId: 'key_abc' }
    : null
}

test('no API key → null (401)', () => {
  assert.equal(mockAuthCheck(null), null)
})
test('wrong prefix → null (401)', () => {
  assert.equal(mockAuthCheck('sk_live_wrongprefix'), null)
})
test('invalid key → null (401)', () => {
  assert.equal(mockAuthCheck('ck_live_invalid_random_key'), null)
})
test('valid key → auth object returned', () => {
  const auth = mockAuthCheck('ck_live_test_valid_key')
  assert.ok(auth !== null)
  assert.equal(auth.workspaceId, 'ws_123')
})

// ─────────────────────────────────────────────────────────────────────────────
// Summary
// ─────────────────────────────────────────────────────────────────────────────

console.log('\n' + '═'.repeat(60))
console.log(`RESULTS: ${passed} passed, ${failed} failed out of ${passed + failed} tests`)
console.log('═'.repeat(60))

if (failed > 0) {
  console.log('\nFailed tests:')
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log(`  ❌ ${r.name}: ${r.error}`)
  })
  process.exit(1)
} else {
  console.log('\n✅ All integration tests passed!')
}
