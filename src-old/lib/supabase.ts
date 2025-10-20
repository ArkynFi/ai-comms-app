import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  notification_preferences: {
    slack_dm: boolean;
    email: boolean;
    digest_time: string;
  };
  created_at: string;
  updated_at: string;
};

export type Workspace = {
  id: string;
  user_id: string;
  slack_team_id: string;
  slack_team_name: string;
  slack_bot_token: string | null;
  slack_user_token: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type MonitoredChannel = {
  id: string;
  workspace_id: string;
  slack_channel_id: string;
  slack_channel_name: string;
  is_active: boolean;
  created_at: string;
};

export type FrictionSignal = {
  id: string;
  workspace_id: string;
  channel_id: string;
  message_snapshot_id: string | null;
  friction_type: string;
  severity_score: number;
  delay_hours: number;
  blocker_keywords: string[] | null;
  ai_analysis: string | null;
  is_resolved: boolean;
  detected_at: string;
  resolved_at: string | null;
};

export type Subscription = {
  id: string;
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan_tier: 'free' | 'starter' | 'pro' | 'enterprise';
  max_users: number;
  max_alerts_per_day: number;
  status: 'active' | 'cancelled' | 'past_due' | 'incomplete';
  current_period_start: string;
  current_period_end: string;
  created_at: string;
  updated_at: string;
};
