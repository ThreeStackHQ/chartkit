"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.webhookDeliveries = exports.webhookEndpoints = exports.subscriptions = exports.charts = exports.workspaceApiKeys = exports.workspaces = exports.users = exports.deliveryStatusEnum = exports.subscriptionStatusEnum = exports.tierEnum = exports.chartStatusEnum = exports.chartFormatEnum = exports.chartTypeEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
// Enums
exports.chartTypeEnum = (0, pg_core_1.pgEnum)('chart_type', [
    'bar',
    'line',
    'pie',
    'doughnut',
    'radar',
    'scatter',
    'horizontalBar',
]);
exports.chartFormatEnum = (0, pg_core_1.pgEnum)('chart_format', ['png', 'webp', 'svg']);
exports.chartStatusEnum = (0, pg_core_1.pgEnum)('chart_status', [
    'pending',
    'processing',
    'completed',
    'failed',
]);
exports.tierEnum = (0, pg_core_1.pgEnum)('tier', ['free', 'pro', 'business']);
exports.subscriptionStatusEnum = (0, pg_core_1.pgEnum)('subscription_status', [
    'active',
    'canceled',
    'past_due',
    'trialing',
    'incomplete',
]);
exports.deliveryStatusEnum = (0, pg_core_1.pgEnum)('delivery_status', [
    'pending',
    'delivered',
    'failed',
]);
// Users
exports.users = (0, pg_core_1.pgTable)('users', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    email: (0, pg_core_1.text)('email').notNull().unique(),
    name: (0, pg_core_1.text)('name').notNull(),
    passwordHash: (0, pg_core_1.text)('password_hash').notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
// Workspaces
exports.workspaces = (0, pg_core_1.pgTable)('workspaces', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    userId: (0, pg_core_1.uuid)('user_id')
        .notNull()
        .references(() => exports.users.id, { onDelete: 'cascade' }),
    name: (0, pg_core_1.text)('name').notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
// Workspace API Keys
exports.workspaceApiKeys = (0, pg_core_1.pgTable)('workspace_api_keys', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    workspaceId: (0, pg_core_1.uuid)('workspace_id')
        .notNull()
        .references(() => exports.workspaces.id, { onDelete: 'cascade' }),
    prefix: (0, pg_core_1.varchar)('prefix', { length: 16 }).notNull().default('ck_live_'),
    keyHash: (0, pg_core_1.text)('key_hash').notNull(),
    name: (0, pg_core_1.text)('name').notNull().default('Default'),
    isActive: (0, pg_core_1.boolean)('is_active').notNull().default(true),
    lastUsedAt: (0, pg_core_1.timestamp)('last_used_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
// Charts
exports.charts = (0, pg_core_1.pgTable)('charts', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    workspaceId: (0, pg_core_1.uuid)('workspace_id')
        .notNull()
        .references(() => exports.workspaces.id, { onDelete: 'cascade' }),
    type: (0, exports.chartTypeEnum)('type').notNull(),
    config: (0, pg_core_1.jsonb)('config').notNull(),
    imageUrl: (0, pg_core_1.text)('image_url'),
    format: (0, exports.chartFormatEnum)('format').notNull().default('png'),
    width: (0, pg_core_1.integer)('width').notNull().default(800),
    height: (0, pg_core_1.integer)('height').notNull().default(400),
    status: (0, exports.chartStatusEnum)('status').notNull().default('pending'),
    backgroundColor: (0, pg_core_1.varchar)('background_color', { length: 32 })
        .notNull()
        .default('#ffffff'),
    cachedAt: (0, pg_core_1.timestamp)('cached_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
// Subscriptions
exports.subscriptions = (0, pg_core_1.pgTable)('subscriptions', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    workspaceId: (0, pg_core_1.uuid)('workspace_id')
        .notNull()
        .references(() => exports.workspaces.id, { onDelete: 'cascade' })
        .unique(),
    tier: (0, exports.tierEnum)('tier').notNull().default('free'),
    status: (0, exports.subscriptionStatusEnum)('status').notNull().default('active'),
    stripeCustomerId: (0, pg_core_1.text)('stripe_customer_id'),
    stripeSubscriptionId: (0, pg_core_1.text)('stripe_subscription_id'),
    currentPeriodEnd: (0, pg_core_1.timestamp)('current_period_end'),
    monthlyChartsUsed: (0, pg_core_1.integer)('monthly_charts_used').notNull().default(0),
    monthlyResetAt: (0, pg_core_1.timestamp)('monthly_reset_at').notNull().defaultNow(),
});
// Webhook Endpoints
exports.webhookEndpoints = (0, pg_core_1.pgTable)('webhook_endpoints', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    workspaceId: (0, pg_core_1.uuid)('workspace_id')
        .notNull()
        .references(() => exports.workspaces.id, { onDelete: 'cascade' }),
    url: (0, pg_core_1.text)('url').notNull(),
    events: (0, pg_core_1.text)('events').array().notNull().default(['chart.completed', 'chart.failed']),
    secret: (0, pg_core_1.text)('secret').notNull(),
    isActive: (0, pg_core_1.boolean)('is_active').notNull().default(true),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
// Webhook Deliveries
exports.webhookDeliveries = (0, pg_core_1.pgTable)('webhook_deliveries', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    endpointId: (0, pg_core_1.uuid)('endpoint_id')
        .notNull()
        .references(() => exports.webhookEndpoints.id, { onDelete: 'cascade' }),
    chartId: (0, pg_core_1.uuid)('chart_id').references(() => exports.charts.id, { onDelete: 'set null' }),
    event: (0, pg_core_1.text)('event').notNull(),
    status: (0, exports.deliveryStatusEnum)('status').notNull().default('pending'),
    response: (0, pg_core_1.text)('response'),
    attempts: (0, pg_core_1.integer)('attempts').notNull().default(0),
    nextRetryAt: (0, pg_core_1.timestamp)('next_retry_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
