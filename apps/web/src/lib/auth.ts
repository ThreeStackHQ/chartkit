import NextAuth, { type NextAuthConfig } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcryptjs from 'bcryptjs'
import { z } from 'zod'
import { getDb, users, workspaces, workspaceApiKeys, subscriptions } from '@chartkit/db'
import { eq } from 'drizzle-orm'
import crypto from 'crypto'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const authConfig: NextAuthConfig = {
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const { email, password } = parsed.data
        const db = getDb()

        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, email.toLowerCase()))
          .limit(1)

        if (!user) return null

        const isValid = await bcryptjs.compare(password, user.passwordHash)
        if (!isValid) return null

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token['userId'] = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (token['userId']) {
        session.user.id = token['userId'] as string
      }
      return session
    },
  },
  pages: {
    signIn: '/auth/login',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
}

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig)

// Signup helper — creates user + workspace + API key + subscription
export async function createUser(params: {
  email: string
  name: string
  password: string
}) {
  const db = getDb()

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, params.email.toLowerCase()))
    .limit(1)

  if (existing.length > 0) {
    throw new Error('Email already in use')
  }

  const passwordHash = await bcryptjs.hash(params.password, 12)

  const [user] = await db
    .insert(users)
    .values({
      email: params.email.toLowerCase(),
      name: params.name,
      passwordHash,
    })
    .returning()

  if (!user) throw new Error('Failed to create user')

  // Create workspace
  const [workspace] = await db
    .insert(workspaces)
    .values({
      userId: user.id,
      name: `${params.name}'s Workspace`,
    })
    .returning()

  if (!workspace) throw new Error('Failed to create workspace')

  // Generate API key: ck_live_ + 64 hex chars
  const rawKey = 'ck_live_' + crypto.randomBytes(32).toString('hex')
  const keyHash = await bcryptjs.hash(rawKey, 10)

  await db.insert(workspaceApiKeys).values({
    workspaceId: workspace.id,
    prefix: 'ck_live_',
    keyHash,
    name: 'Default Key',
    isActive: true,
  })

  // Create free subscription
  await db.insert(subscriptions).values({
    workspaceId: workspace.id,
    tier: 'free',
    status: 'active',
    monthlyChartsUsed: 0,
  })

  return { user, workspace, apiKey: rawKey }
}
