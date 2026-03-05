import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema'

// Lazy proxy pattern — connection is established on first query
let _db: ReturnType<typeof drizzle> | null = null

export function getDb() {
  if (!_db) {
    const url = process.env['DATABASE_URL']
    if (!url) throw new Error('DATABASE_URL is not set')
    const sql = neon(url)
    _db = drizzle(sql, { schema })
  }
  return _db
}

export { schema }
export type Db = ReturnType<typeof getDb>
