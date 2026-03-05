import Stripe from 'stripe'

let _stripe: Stripe | null = null

export function getStripe(): Stripe {
  if (!_stripe) {
    const key = process.env['STRIPE_SECRET_KEY']
    if (!key) throw new Error('STRIPE_SECRET_KEY is not set')
    _stripe = new Stripe(key, {
      apiVersion: '2024-04-10',
    })
  }
  return _stripe
}

export const PLAN_PRICES: Record<string, string> = {
  pro: process.env['STRIPE_PRO_PRICE_ID'] ?? '',
  business: process.env['STRIPE_BUSINESS_PRICE_ID'] ?? '',
}
