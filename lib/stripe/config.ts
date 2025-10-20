import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-02-24.acacia',
  typescript: true,
});

export const STRIPE_PLANS = {
  free: {
    name: 'Free',
    price: 0,
    priceId: null,
    features: [
      'Up to 5 users',
      '3 alerts per day',
      'Basic friction detection',
      'Email notifications',
    ],
    maxUsers: 5,
    maxAlertsPerDay: 3,
  },
  starter: {
    name: 'Starter',
    price: 29,
    priceId: process.env.STRIPE_STARTER_PRICE_ID,
    features: [
      'Up to 15 users',
      '20 alerts per day',
      'Advanced AI analysis',
      'Slack & email notifications',
      'Priority support',
    ],
    maxUsers: 15,
    maxAlertsPerDay: 20,
  },
  pro: {
    name: 'Pro',
    price: 99,
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    features: [
      'Up to 50 users',
      'Unlimited alerts',
      'Full AI insights',
      'Custom integrations',
      'Dedicated support',
      'Advanced analytics',
    ],
    maxUsers: 50,
    maxAlertsPerDay: 999999,
  },
  enterprise: {
    name: 'Enterprise',
    price: 299,
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    features: [
      'Unlimited users',
      'Unlimited alerts',
      'White-label options',
      'Custom AI models',
      '24/7 premium support',
      'SLA guarantees',
    ],
    maxUsers: 999999,
    maxAlertsPerDay: 999999,
  },
};
