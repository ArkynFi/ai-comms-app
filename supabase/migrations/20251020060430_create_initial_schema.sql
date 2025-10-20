/*
  # Initial Schema for Friction Detection MVP

  1. New Tables
    - `profiles`
      - `id` (uuid, primary key, references auth.users)
      - `email` (text)
      - `full_name` (text)
      - `notification_preferences` (jsonb) - stores Slack DM, email, digest timing settings
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `workspaces`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `slack_team_id` (text, unique) - Slack workspace team ID
      - `slack_team_name` (text)
      - `slack_bot_token` (text, encrypted) - Bot token for API calls
      - `slack_user_token` (text, encrypted) - User token for OAuth
      - `is_active` (boolean)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `monitored_channels`
      - `id` (uuid, primary key)
      - `workspace_id` (uuid, references workspaces)
      - `slack_channel_id` (text)
      - `slack_channel_name` (text)
      - `is_active` (boolean)
      - `created_at` (timestamptz)
    
    - `message_snapshots`
      - `id` (uuid, primary key)
      - `channel_id` (uuid, references monitored_channels)
      - `slack_message_id` (text)
      - `slack_thread_ts` (text) - Thread timestamp identifier
      - `message_text` (text)
      - `sender_id` (text) - Slack user ID
      - `timestamp` (timestamptz)
      - `has_replies` (boolean)
      - `reply_count` (integer)
      - `last_reply_at` (timestamptz)
      - `created_at` (timestamptz)
    
    - `friction_signals`
      - `id` (uuid, primary key)
      - `workspace_id` (uuid, references workspaces)
      - `channel_id` (uuid, references monitored_channels)
      - `message_snapshot_id` (uuid, references message_snapshots)
      - `friction_type` (text) - 'stalled_thread', 'delayed_response', 'blocker_keyword'
      - `severity_score` (integer) - 1-10 scale
      - `delay_hours` (integer)
      - `blocker_keywords` (text[])
      - `ai_analysis` (text) - AI-generated insight
      - `is_resolved` (boolean)
      - `detected_at` (timestamptz)
      - `resolved_at` (timestamptz)
    
    - `notifications`
      - `id` (uuid, primary key)
      - `workspace_id` (uuid, references workspaces)
      - `friction_signal_id` (uuid, references friction_signals)
      - `notification_type` (text) - 'slack_dm', 'email', 'daily_digest'
      - `recipient_slack_id` (text)
      - `sent_at` (timestamptz)
      - `was_acknowledged` (boolean)
      - `acknowledged_at` (timestamptz)
    
    - `subscriptions`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `stripe_customer_id` (text, unique)
      - `stripe_subscription_id` (text, unique)
      - `plan_tier` (text) - 'free', 'starter', 'pro'
      - `max_users` (integer)
      - `max_alerts_per_day` (integer)
      - `status` (text) - 'active', 'cancelled', 'past_due'
      - `current_period_start` (timestamptz)
      - `current_period_end` (timestamptz)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to access their own data
    - Restrict workspace access to owners only
    - Allow users to view only their workspace friction signals and notifications

  3. Important Notes
    - OAuth tokens are stored encrypted in workspaces table
    - Notification preferences stored as JSONB for flexibility
    - Friction severity scored 1-10 for prioritization
    - Subscriptions track Stripe customer and plan limits
    - All timestamps use timestamptz for timezone awareness
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  notification_preferences jsonb DEFAULT '{"slack_dm": true, "email": false, "digest_time": "09:00"}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create workspaces table
CREATE TABLE IF NOT EXISTS workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  slack_team_id text UNIQUE NOT NULL,
  slack_team_name text NOT NULL,
  slack_bot_token text,
  slack_user_token text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own workspaces"
  ON workspaces FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own workspaces"
  ON workspaces FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own workspaces"
  ON workspaces FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own workspaces"
  ON workspaces FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create monitored_channels table
CREATE TABLE IF NOT EXISTS monitored_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  slack_channel_id text NOT NULL,
  slack_channel_name text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(workspace_id, slack_channel_id)
);

ALTER TABLE monitored_channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view channels in their workspaces"
  ON monitored_channels FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = monitored_channels.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert channels in their workspaces"
  ON monitored_channels FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = monitored_channels.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update channels in their workspaces"
  ON monitored_channels FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = monitored_channels.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = monitored_channels.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete channels in their workspaces"
  ON monitored_channels FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = monitored_channels.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

-- Create message_snapshots table
CREATE TABLE IF NOT EXISTS message_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES monitored_channels(id) ON DELETE CASCADE,
  slack_message_id text NOT NULL,
  slack_thread_ts text,
  message_text text,
  sender_id text NOT NULL,
  timestamp timestamptz NOT NULL,
  has_replies boolean DEFAULT false,
  reply_count integer DEFAULT 0,
  last_reply_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(channel_id, slack_message_id)
);

ALTER TABLE message_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their workspaces"
  ON message_snapshots FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM monitored_channels mc
      JOIN workspaces w ON w.id = mc.workspace_id
      WHERE mc.id = message_snapshots.channel_id
      AND w.user_id = auth.uid()
    )
  );

-- Create friction_signals table
CREATE TABLE IF NOT EXISTS friction_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  channel_id uuid NOT NULL REFERENCES monitored_channels(id) ON DELETE CASCADE,
  message_snapshot_id uuid REFERENCES message_snapshots(id) ON DELETE CASCADE,
  friction_type text NOT NULL,
  severity_score integer DEFAULT 5 CHECK (severity_score >= 1 AND severity_score <= 10),
  delay_hours integer DEFAULT 0,
  blocker_keywords text[],
  ai_analysis text,
  is_resolved boolean DEFAULT false,
  detected_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

ALTER TABLE friction_signals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view friction in their workspaces"
  ON friction_signals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = friction_signals.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update friction in their workspaces"
  ON friction_signals FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = friction_signals.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = friction_signals.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  friction_signal_id uuid REFERENCES friction_signals(id) ON DELETE CASCADE,
  notification_type text NOT NULL,
  recipient_slack_id text,
  sent_at timestamptz DEFAULT now(),
  was_acknowledged boolean DEFAULT false,
  acknowledged_at timestamptz
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view notifications in their workspaces"
  ON notifications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = notifications.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stripe_customer_id text UNIQUE,
  stripe_subscription_id text UNIQUE,
  plan_tier text DEFAULT 'free' CHECK (plan_tier IN ('free', 'starter', 'pro', 'enterprise')),
  max_users integer DEFAULT 5,
  max_alerts_per_day integer DEFAULT 3,
  status text DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'past_due', 'incomplete')),
  current_period_start timestamptz DEFAULT now(),
  current_period_end timestamptz DEFAULT now() + interval '30 days',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscription"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own subscription"
  ON subscriptions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_workspaces_user_id ON workspaces(user_id);
CREATE INDEX IF NOT EXISTS idx_workspaces_slack_team_id ON workspaces(slack_team_id);
CREATE INDEX IF NOT EXISTS idx_monitored_channels_workspace_id ON monitored_channels(workspace_id);
CREATE INDEX IF NOT EXISTS idx_message_snapshots_channel_id ON message_snapshots(channel_id);
CREATE INDEX IF NOT EXISTS idx_message_snapshots_timestamp ON message_snapshots(timestamp);
CREATE INDEX IF NOT EXISTS idx_friction_signals_workspace_id ON friction_signals(workspace_id);
CREATE INDEX IF NOT EXISTS idx_friction_signals_detected_at ON friction_signals(detected_at);
CREATE INDEX IF NOT EXISTS idx_friction_signals_is_resolved ON friction_signals(is_resolved);
CREATE INDEX IF NOT EXISTS idx_notifications_workspace_id ON notifications(workspace_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
