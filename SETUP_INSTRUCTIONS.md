# Setup Instructions

This guide will help you configure Google OAuth and Stripe payments for your application.

## Prerequisites

- A Supabase project (already configured)
- A Google Cloud Platform account
- A Stripe account

## 1. Google OAuth Setup

### Step 1: Create Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to **APIs & Services** > **Credentials**
4. Click **Create Credentials** > **OAuth 2.0 Client ID**
5. Configure the OAuth consent screen if prompted
6. Select **Web application** as the application type
7. Add the following to **Authorized redirect URIs**:
   - For local development: `http://localhost:3000/auth/callback`
   - For production: `https://yourdomain.com/auth/callback`
8. Click **Create** and save your **Client ID**

### Step 2: Configure Supabase for Google OAuth

1. Go to your [Supabase Dashboard](https://app.supabase.com/)
2. Select your project
3. Navigate to **Authentication** > **Providers**
4. Find **Google** in the list and enable it
5. Enter your Google OAuth **Client ID** and **Client Secret**
6. Save the configuration

### Step 3: Update Environment Variables

Your `.env` file doesn't need the Google credentials as they're configured in Supabase.

## 2. Stripe Setup

### Step 1: Create Stripe Account

1. Sign up at [Stripe](https://stripe.com/)
2. Complete your account setup

### Step 2: Get Your API Keys

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/)
2. Navigate to **Developers** > **API keys**
3. Copy your **Publishable key** and **Secret key**
4. Keep test mode enabled for development

### Step 3: Create Products and Prices

1. In Stripe Dashboard, go to **Products**
2. Click **Add product** for each plan tier:

   **Starter Plan:**
   - Name: Starter
   - Price: $29/month
   - Recurring billing

   **Pro Plan:**
   - Name: Pro
   - Price: $99/month
   - Recurring billing

   **Enterprise Plan:**
   - Name: Enterprise
   - Price: $299/month
   - Recurring billing

3. After creating each product, copy the **Price ID** (starts with `price_`)

### Step 4: Set Up Webhook

1. In Stripe Dashboard, go to **Developers** > **Webhooks**
2. Click **Add endpoint**
3. Enter your webhook URL:
   - Local: Use [Stripe CLI](https://stripe.com/docs/stripe-cli) for testing
   - Production: `https://yourdomain.com/api/stripe/webhook`
4. Select events to listen to:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
5. Click **Add endpoint**
6. Copy the **Signing secret** (starts with `whsec_`)

### Step 5: Update Environment Variables

Update your `.env` file with:

```env
SUPABASE_SERVICE_ROLE_KEY=your_actual_service_role_key
STRIPE_SECRET_KEY=sk_test_your_actual_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_actual_webhook_secret

STRIPE_STARTER_PRICE_ID=price_your_actual_starter_price_id
STRIPE_PRO_PRICE_ID=price_your_actual_pro_price_id
STRIPE_ENTERPRISE_PRICE_ID=price_your_actual_enterprise_price_id
```

## 3. Get Supabase Service Role Key

1. Go to your [Supabase Dashboard](https://app.supabase.com/)
2. Select your project
3. Navigate to **Settings** > **API**
4. Copy the **service_role key** (keep this secret!)
5. Update `SUPABASE_SERVICE_ROLE_KEY` in your `.env` file

## 4. Testing Locally

### Test Google OAuth

1. Run `npm run dev`
2. Navigate to `http://localhost:3000/login`
3. Click "Continue with Google"
4. Complete the OAuth flow
5. You should be redirected to the dashboard

### Test Stripe Payments

1. Install Stripe CLI: `brew install stripe/stripe-cli/stripe`
2. Login to Stripe CLI: `stripe login`
3. Forward webhooks to local server:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
4. Use test credit card: 4242 4242 4242 4242
5. Navigate to pricing page and test checkout flow

## 5. Production Deployment

Before deploying to production:

1. Update all environment variables with production values
2. Change Stripe to live mode
3. Update OAuth redirect URLs to production domain
4. Configure Stripe webhook with production URL
5. Test all flows in production environment

## Troubleshooting

### Google OAuth Issues

- Verify redirect URIs match exactly (including protocol and trailing slashes)
- Check that OAuth consent screen is published
- Ensure Supabase is configured with correct credentials

### Stripe Issues

- Verify webhook secret matches
- Check that price IDs are correct
- Ensure service role key has proper permissions
- Test webhook locally with Stripe CLI first

## Security Notes

- Never commit `.env` file to version control
- Keep service role key and API keys secure
- Use environment variables for all sensitive data
- Enable RLS (Row Level Security) on all Supabase tables
- Regularly rotate API keys and secrets
