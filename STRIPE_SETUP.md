# Stripe Integration Setup Guide

This guide walks you through integrating Stripe for subscription management in the Friction Detection MVP.

## Step 1: Create a Stripe Account

1. Go to [https://stripe.com](https://stripe.com)
2. Sign up for a Stripe account
3. Complete the account verification process
4. Access your Stripe Dashboard

## Step 2: Get API Keys

1. In the Stripe Dashboard, click "Developers" in the left sidebar
2. Click "API keys"
3. Copy the following keys:
   - **Publishable key** (starts with `pk_test_` for test mode)
   - **Secret key** (starts with `sk_test_` for test mode)

## Step 3: Create Products and Prices

### Free Plan (Default)
- No Stripe product needed
- Managed directly in application database
- 5 users, 3 alerts/day

### Starter Plan ($25/month)
1. In Stripe Dashboard, go to "Products"
2. Click "Add product"
3. Product name: "Friction Detector Starter"
4. Description: "For small teams monitoring up to 20 users"
5. Pricing: $25.00 USD per month (recurring)
6. Click "Save product"
7. Copy the **Price ID** (starts with `price_`)

### Pro Plan ($75/month)
1. Create another product: "Friction Detector Pro"
2. Description: "For growing teams monitoring up to 100 users"
3. Pricing: $75.00 USD per month (recurring)
4. Click "Save product"
5. Copy the **Price ID** (starts with `price_`)

## Step 4: Configure Webhooks

1. In Stripe Dashboard, go to "Developers" > "Webhooks"
2. Click "Add endpoint"
3. Endpoint URL: `https://your-supabase-project.supabase.co/functions/v1/stripe-webhook`
4. Description: "Friction Detector Subscription Events"
5. Select events to listen to:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
6. Click "Add endpoint"
7. Copy the **Webhook signing secret** (starts with `whsec_`)

## Step 5: Add Environment Variables

Add these to your `.env` file:

```env
# Stripe Configuration
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here
VITE_STRIPE_SECRET_KEY=sk_test_your_key_here
VITE_STRIPE_WEBHOOK_SECRET=whsec_your_secret_here

# Stripe Price IDs
VITE_STRIPE_STARTER_PRICE_ID=price_starter_id_here
VITE_STRIPE_PRO_PRICE_ID=price_pro_id_here
```

## Step 6: Implement Checkout Flow

The application uses Stripe Checkout for a hosted payment page:

1. User clicks "Upgrade Plan" in settings
2. Backend creates a Stripe Checkout Session
3. User is redirected to Stripe's hosted checkout
4. After payment, user is redirected back to the app
5. Webhook updates subscription in database

## Step 7: Test with Stripe Test Cards

Use these test card numbers in test mode:

- **Successful payment**: `4242 4242 4242 4242`
- **Requires authentication**: `4000 0025 0000 3155`
- **Payment declined**: `4000 0000 0000 9995`

Use any future expiration date, any 3-digit CVC, and any postal code.

## Pricing Tiers Summary

| Plan | Price | Max Users | Max Alerts/Day | Features |
|------|-------|-----------|----------------|----------|
| Free | $0 | 5 | 3 | Basic friction detection |
| Starter | $25/month | 20 | Unlimited | Full reports, Slack + Notion |
| Pro | $75/month | 100 | Unlimited | Priority support, custom integrations |

## Webhook Event Handling

The application handles these Stripe events:

### customer.subscription.created
- Creates new subscription record
- Activates premium features
- Sends welcome email

### customer.subscription.updated
- Updates subscription tier
- Adjusts usage limits
- Handles plan changes

### customer.subscription.deleted
- Downgrades to free tier
- Disables premium features
- Preserves user data

### invoice.payment_succeeded
- Extends subscription period
- Sends payment receipt
- Updates billing status

### invoice.payment_failed
- Sends payment failure notification
- Marks subscription as past_due
- Initiates dunning process

## Customer Portal

Stripe Customer Portal allows users to:
- Update payment methods
- View billing history
- Download invoices
- Cancel subscriptions

Configure at: Stripe Dashboard > Settings > Billing > Customer portal

## Going Live

Before going live:

1. Complete Stripe account activation
2. Switch from test to live API keys
3. Create live products and prices
4. Update webhook endpoint to production URL
5. Test checkout flow with real payment
6. Enable production mode in Stripe Dashboard

## Security Best Practices

- Never expose secret keys in frontend code
- Use environment variables for all credentials
- Validate webhook signatures
- Implement proper error handling
- Log all payment events
- Use HTTPS for all endpoints
- Store customer IDs securely in database

## Support Resources

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Checkout Guide](https://stripe.com/docs/payments/checkout)
- [Webhook Testing](https://stripe.com/docs/webhooks/test)
- [Subscription Lifecycle](https://stripe.com/docs/billing/subscriptions/overview)
