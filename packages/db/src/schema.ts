import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  boolean,
  integer,
  jsonb,
  timestamp,
} from 'drizzle-orm/pg-core'

// Enums
export const chartTypeEnum = pgEnum('chart_type', [
  'bar',
  'line',
  'pie',
  'doughnut',
  'radar',
  'scatter',
  'horizontalBar',
])

export const chartFormatEnum = pgEnum('chart_format', ['png', 'webp', 'svg'])

export const chartStatusEnum = pgEnum('chart_status', [
  'pending',
  'processing',
  'completed',
  'failed',
])

export const tierEnum = pgEnum('tier', ['free', 'pro', 'business'])

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'active',
  'canceled',
  'past_due',
  'trialing',
  'incomplete',
])

export const deliveryStatusEnum = pgEnum('delivery_status', [
  'pending',
  'delivered',
  'failed',
])

// Users
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Workspaces
export const workspaces = pgTable('workspaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Workspace API Keys
export const workspaceApiKeys = pgTable('workspace_api_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  prefix: varchar('prefix', { length: 16 }).notNull().default('ck_live_'),
  keyHash: text('key_hash').notNull(),
  name: text('name').notNull().default('Default'),
  isActive: boolean('is_active').notNull().default(true),
  lastUsedAt: timestamp('last_used_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Charts
export const charts = pgTable('charts', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  type: chartTypeEnum('type').notNull(),
  config: jsonb('config').notNull(),
  imageUrl: text('image_url'),
  format: chartFormatEnum('format').notNull().default('png'),
  width: integer('width').notNull().default(800),
  height: integer('height').notNull().default(400),
  status: chartStatusEnum('status').notNull().default('pending'),
  backgroundColor: varchar('background_color', { length: 32 })
    .notNull()
    .default('#ffffff'),
  cachedAt: timestamp('cached_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Subscriptions
export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .unique(),
  tier: tierEnum('tier').notNull().default('free'),
  status: subscriptionStatusEnum('status').notNull().default('active'),
  stripeCustomerId: text('stripe_customer_id'),
  stripeSubscriptionId: text('stripe_subscription_id'),
  currentPeriodEnd: timestamp('current_period_end'),
  monthlyChartsUsed: integer('monthly_charts_used').notNull().default(0),
  monthlyResetAt: timestamp('monthly_reset_at').notNull().defaultNow(),
})

// Webhook Endpoints
export const webhookEndpoints = pgTable('webhook_endpoints', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  events: text('events').array().notNull().default(['chart.completed', 'chart.failed']),
  secret: text('secret').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Webhook Deliveries
export const webhookDeliveries = pgTable('webhook_deliveries', {
  id: uuid('id').primaryKey().defaultRandom(),
  endpointId: uuid('endpoint_id')
    .notNull()
    .references(() => webhookEndpoints.id, { onDelete: 'cascade' }),
  chartId: uuid('chart_id').references(() => charts.id, { onDelete: 'set null' }),
  event: text('event').notNull(),
  status: deliveryStatusEnum('status').notNull().default('pending'),
  response: text('response'),
  attempts: integer('attempts').notNull().default(0),
  nextRetryAt: timestamp('next_retry_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
