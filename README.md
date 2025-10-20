# Friction Detector MVP

A Slack-first AI-powered tool that detects communication friction and workflow blockers in hybrid team environments.

## Overview

Friction Detector monitors your Slack workspace to identify stalled conversations, delayed responses, and blocker keywords that indicate team friction. Using AI analysis, it provides actionable insights and sends proactive notifications to keep your team unblocked.

## Features

- **Slack Integration**: OAuth-based workspace connection with secure token storage
- **AI Friction Detection**: Analyzes message patterns, delays, and blocker keywords using GPT-3.5
- **Real-time Dashboard**: Visual friction summary with severity scoring and detailed drill-down
- **Slack Bot Notifications**: Automatic DM alerts for high-priority friction points
- **Subscription Management**: Three-tier pricing with usage limits (Free, Starter, Pro)
- **Secure Authentication**: Supabase Auth with email/password and profile management

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Edge Functions)
- **Integrations**: Slack API, OpenAI API, Stripe
- **Icons**: Lucide React
- **Deployment**: Ready for production hosting

## Project Structure

```
/src
  /contexts
    AuthContext.tsx          # Authentication state management
  /lib
    supabase.ts             # Supabase client and TypeScript types
  /pages
    LoginPage.tsx           # User login interface
    SignupPage.tsx          # User registration
    DashboardPage.tsx       # Main friction dashboard
    OnboardingPage.tsx      # Slack workspace connection wizard
    SettingsPage.tsx        # Subscription and notification settings
  App.tsx                   # Main routing logic
  main.tsx                  # Application entry point

/supabase/functions
  slack-oauth-callback      # Handles Slack OAuth token exchange
  fetch-slack-messages      # Polls Slack channels for message data
  detect-friction           # AI-powered friction analysis engine
  send-friction-notifications # Sends Slack DM alerts

/supabase/migrations
  create_initial_schema.sql # Database tables and RLS policies
```

## Database Schema

### Core Tables

- **profiles**: User accounts with notification preferences
- **workspaces**: Connected Slack workspaces with OAuth tokens
- **monitored_channels**: Channels selected for friction monitoring
- **message_snapshots**: Captured Slack message metadata
- **friction_signals**: Detected friction points with AI analysis
- **notifications**: Sent alert history
- **subscriptions**: Stripe subscription and plan limits

## Setup Instructions

### 1. Clone and Install

```bash
git clone <repository-url>
cd friction-detector-mvp
npm install
```

### 2. Configure Environment Variables

Create a `.env` file with the following:

```env
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Slack OAuth
VITE_SLACK_CLIENT_ID=your_slack_client_id
VITE_SLACK_CLIENT_SECRET=your_slack_client_secret
VITE_SLACK_SIGNING_SECRET=your_slack_signing_secret
VITE_SLACK_REDIRECT_URI=http://localhost:5173/auth/slack/callback

# OpenAI
VITE_OPENAI_API_KEY=your_openai_api_key

# Stripe (Optional)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_key
VITE_STRIPE_SECRET_KEY=sk_test_your_key
VITE_STRIPE_WEBHOOK_SECRET=whsec_your_secret
```

### 3. Set Up Slack App

Follow the detailed guide in `SLACK_SETUP.md`:

1. Create a Slack App at [api.slack.com/apps](https://api.slack.com/apps)
2. Configure OAuth scopes for reading messages and sending DMs
3. Set redirect URLs for OAuth flow
4. Install app to your development workspace
5. Copy credentials to `.env` file

### 4. Deploy Supabase Edge Functions

The following edge functions have been deployed:

- `slack-oauth-callback`: Handles OAuth token exchange
- `fetch-slack-messages`: Retrieves message data from Slack
- `detect-friction`: Runs AI analysis on messages
- `send-friction-notifications`: Sends Slack DM alerts

### 5. Configure Stripe (Optional)

Follow the guide in `STRIPE_SETUP.md` to:

1. Create Stripe account and get API keys
2. Set up subscription products and pricing
3. Configure webhooks for subscription events
4. Add Stripe credentials to environment variables

### 6. Run Development Server

```bash
npm run dev
```

Navigate to `http://localhost:5173`

## User Flow

1. **Sign Up**: Create account with email and password
2. **Connect Slack**: Authorize Slack workspace via OAuth
3. **Select Channels**: Choose which channels to monitor
4. **View Dashboard**: See friction points with severity scores
5. **Receive Alerts**: Get Slack DM notifications for high-priority friction
6. **Manage Settings**: Configure notifications and upgrade subscription

## API Endpoints

### Edge Functions

- `POST /functions/v1/slack-oauth-callback`: Exchange OAuth code for tokens
- `POST /functions/v1/fetch-slack-messages`: Retrieve channel messages
- `POST /functions/v1/detect-friction`: Analyze messages for friction
- `POST /functions/v1/send-friction-notifications`: Send alerts to users

All endpoints require authentication except the OAuth callback.

## Friction Detection Logic

### Detection Criteria

1. **Stalled Thread**: No replies for 12+ hours
2. **Delayed Response**: Long gaps between thread messages
3. **Blocker Keywords**: Presence of terms like "blocked", "waiting", "stuck"

### Severity Scoring (1-10)

- Base score: 1
- +1-4 based on delay duration (12h, 24h, 48h, 72h+)
- +2 if thread has no replies
- +3 if blocker keywords detected

### AI Analysis

Uses OpenAI GPT-3.5 to generate one-sentence insights about each friction point, providing context for why the delay matters and suggesting potential actions.

## Subscription Tiers

| Plan | Price | Max Users | Max Alerts/Day |
|------|-------|-----------|----------------|
| Free | $0 | 5 | 3 |
| Starter | $25/month | 20 | Unlimited |
| Pro | $75/month | 100 | Unlimited |

## Security

- Row Level Security (RLS) enabled on all tables
- OAuth tokens stored encrypted in Supabase
- Environment variables for all sensitive credentials
- HTTPS required for production
- Webhook signature verification for Stripe events

## Development Commands

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run typecheck    # Run TypeScript type checking
npm run lint         # Run ESLint
```

## Deployment

### Frontend

Deploy to:
- Vercel (recommended)
- Netlify
- Cloudflare Pages
- Any static hosting service

### Backend

- Supabase Edge Functions are already deployed
- Configure production environment variables
- Update Slack OAuth redirect URLs for production domain
- Enable Stripe webhook endpoint for production

## Next Steps

- Add Notion integration for project tracking friction
- Implement team analytics and historical trends
- Build exportable reports (PDF/CSV)
- Add custom friction detection rules
- Implement multi-workspace support
- Create admin dashboard for team management

## Support

For issues or questions:
- Check `SLACK_SETUP.md` for Slack configuration
- Check `STRIPE_SETUP.md` for payment integration
- Review Supabase logs for edge function errors
- Test with Slack test workspace before production

## License

MIT
