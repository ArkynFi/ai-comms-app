# Slack App Setup Guide

This guide walks you through creating and configuring a Slack App for the Friction Detection MVP.

## Step 1: Create a Slack App

1. Go to [https://api.slack.com/apps](https://api.slack.com/apps)
2. Click "Create New App"
3. Select "From scratch"
4. Enter App Name: "Friction Detector"
5. Select your development workspace
6. Click "Create App"

## Step 2: Configure OAuth & Permissions

1. In the left sidebar, click "OAuth & Permissions"
2. Scroll to "Scopes" section
3. Add the following **Bot Token Scopes**:
   - `channels:history` - View messages in public channels
   - `channels:read` - View basic channel information
   - `chat:write` - Send messages as the bot
   - `groups:history` - View messages in private channels (if needed)
   - `groups:read` - View basic private channel information
   - `im:write` - Send direct messages to users
   - `users:read` - View user information
   - `users:read.email` - View user email addresses

4. Add the following **User Token Scopes**:
   - `channels:read` - View basic channel information
   - `identify` - View user identity

5. Scroll to "Redirect URLs" and add:
   - Development: `http://localhost:5173/auth/slack/callback`
   - Production: `https://yourdomain.com/auth/slack/callback`

## Step 3: Enable Event Subscriptions (Optional for MVP)

1. In the left sidebar, click "Event Subscriptions"
2. Toggle "Enable Events" to ON
3. Enter Request URL: `https://your-api-domain.com/api/slack/events`
4. Subscribe to bot events:
   - `message.channels` - Message posted to public channel
   - `message.groups` - Message posted to private channel

## Step 4: Install App to Workspace

1. In the left sidebar, click "Install App"
2. Click "Install to Workspace"
3. Review permissions and click "Allow"
4. Copy the "Bot User OAuth Token" (starts with `xoxb-`)
5. Copy the "User OAuth Token" (starts with `xoxp-`)

## Step 5: Get App Credentials

1. In the left sidebar, click "Basic Information"
2. Copy the following credentials:
   - **Client ID**
   - **Client Secret**
   - **Signing Secret**

## Step 6: Add Credentials to .env File

Add these values to your `.env` file:

```env
VITE_SLACK_CLIENT_ID=your_client_id_here
VITE_SLACK_CLIENT_SECRET=your_client_secret_here
VITE_SLACK_SIGNING_SECRET=your_signing_secret_here
VITE_SLACK_REDIRECT_URI=http://localhost:5173/auth/slack/callback
```

## Step 7: Enable Socket Mode (Alternative to Events)

If you don't want to expose a public webhook URL during development:

1. In the left sidebar, click "Socket Mode"
2. Toggle "Enable Socket Mode" to ON
3. Create an App-Level Token with `connections:write` scope
4. Copy the token (starts with `xapp-`)

## OAuth Flow Overview

The OAuth flow works as follows:

1. User clicks "Connect Slack Workspace" button
2. User is redirected to Slack authorization page
3. User authorizes the app
4. Slack redirects back to your callback URL with a code
5. Your backend exchanges the code for access tokens
6. Tokens are securely stored in Supabase

## Required Environment Variables Summary

```env
# Supabase (already configured)
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Slack OAuth
VITE_SLACK_CLIENT_ID=your_slack_client_id
VITE_SLACK_CLIENT_SECRET=your_slack_client_secret
VITE_SLACK_SIGNING_SECRET=your_slack_signing_secret
VITE_SLACK_REDIRECT_URI=http://localhost:5173/auth/slack/callback

# AI Model (OpenAI or similar)
VITE_OPENAI_API_KEY=your_openai_api_key
```

## Next Steps

After completing this setup:
1. The authentication flow can be implemented
2. Slack OAuth integration can connect workspaces
3. Message data can be fetched from authorized channels
4. Bot can send friction notifications to users

## Important Security Notes

- NEVER commit `.env` file to version control
- Store OAuth tokens encrypted in Supabase
- Use environment variables for all sensitive credentials
- Implement proper token refresh logic for expired tokens
- Follow Slack's rate limiting guidelines
