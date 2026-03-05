import { NextRequest, NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { getDb, subscriptions } from '@chartkit/db'
import { eq } from 'drizzle-orm'
import Stripe from 'stripe'

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET']
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 })
  }

  let event: Stripe.Event
  try {
    const stripe = getStripe()
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: `Webhook error: ${message}` }, { status: 400 })
  }

  const db = getDb()

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      const workspaceId = session.metadata?.workspaceId
      const tier = session.metadata?.tier as 'pro' | 'business' | undefined

      if (!workspaceId || !tier) break

      await db
        .update(subscriptions)
        .set({
          tier,
          status: 'active',
          stripeCustomerId: session.customer as string,
          stripeSubscriptionId: session.subscription as string,
        })
        .where(eq(subscriptions.workspaceId, workspaceId))

      break
    }

    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription
      const workspaceId = sub.metadata?.workspaceId

      if (!workspaceId) {
        // Try to find by stripeSubscriptionId
        const [existing] = await db
          .select()
          .from(subscriptions)
          .where(eq(subscriptions.stripeSubscriptionId, sub.id))
          .limit(1)

        if (existing) {
          await db
            .update(subscriptions)
            .set({
              status: sub.status as 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete',
              currentPeriodEnd: new Date(sub.current_period_end * 1000),
            })
            .where(eq(subscriptions.stripeSubscriptionId, sub.id))
        }
      } else {
        await db
          .update(subscriptions)
          .set({
            status: sub.status as 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete',
            currentPeriodEnd: new Date(sub.current_period_end * 1000),
          })
          .where(eq(subscriptions.workspaceId, workspaceId))
      }
      break
    }

    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription

      await db
        .update(subscriptions)
        .set({
          tier: 'free',
          status: 'canceled',
          stripeSubscriptionId: null,
        })
        .where(eq(subscriptions.stripeSubscriptionId, sub.id))

      break
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice
      const subscriptionId = invoice.subscription as string

      if (!subscriptionId) break

      // Reset monthly charts used on successful payment (new billing cycle)
      await db
        .update(subscriptions)
        .set({
          monthlyChartsUsed: 0,
          monthlyResetAt: new Date(),
        })
        .where(eq(subscriptions.stripeSubscriptionId, subscriptionId))

      break
    }
  }

  return NextResponse.json({ received: true })
}
