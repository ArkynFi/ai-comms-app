import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { workspaceId } = await req.json();

    if (!workspaceId) {
      return new Response(
        JSON.stringify({ error: 'Missing workspace ID' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: workspace } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', workspaceId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!workspace) {
      return new Response(
        JSON.stringify({ error: 'Workspace not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!subscription) {
      return new Response(
        JSON.stringify({ error: 'Subscription not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const today = new Date().toISOString().split('T')[0];
    const { data: todaysNotifications, error: countError } = await supabase
      .from('notifications')
      .select('id')
      .eq('workspace_id', workspaceId)
      .gte('sent_at', `${today}T00:00:00Z`);

    if (countError) {
      return new Response(
        JSON.stringify({ error: 'Failed to check notification limit' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (todaysNotifications && todaysNotifications.length >= subscription.max_alerts_per_day) {
      return new Response(
        JSON.stringify({
          message: 'Daily notification limit reached',
          limit: subscription.max_alerts_per_day,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: frictionSignals } = await supabase
      .from('friction_signals')
      .select('*, message_snapshots(*), monitored_channels(*)')
      .eq('workspace_id', workspaceId)
      .eq('is_resolved', false)
      .order('severity_score', { ascending: false })
      .limit(5);

    if (!frictionSignals || frictionSignals.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No friction to notify about' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const notificationsSent = [];

    const summaryText = `*Friction Alert* 🚨\n\nDetected ${frictionSignals.length} friction points in your workspace:\n\n${frictionSignals
      .map(
        (signal: any, idx: number) =>
          `${idx + 1}. *${signal.monitored_channels?.slack_channel_name || 'Unknown'}* - Severity ${signal.severity_score}/10\n   ${signal.ai_analysis || 'Thread delayed for ' + signal.delay_hours + ' hours'}\n`
      )
      .join('\n')}`;

    const slackUserId = user.email;

    const dmResponse = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${workspace.slack_bot_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        channel: slackUserId,
        text: summaryText,
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🚨 Friction Alert',
            },
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `Detected *${frictionSignals.length} friction points* in your workspace`,
            },
          },
          {
            type: 'divider',
          },
          ...frictionSignals.slice(0, 3).map((signal: any) => ({
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*${signal.monitored_channels?.slack_channel_name || 'Unknown Channel'}*\nSeverity: ${signal.severity_score}/10\n${signal.ai_analysis || 'Thread delayed for ' + signal.delay_hours + ' hours'}`,
            },
          })),
        ],
      }),
    });

    const dmData = await dmResponse.json();

    if (dmData.ok) {
      for (const signal of frictionSignals) {
        await supabase.from('notifications').insert({
          workspace_id: workspaceId,
          friction_signal_id: signal.id,
          notification_type: 'slack_dm',
          recipient_slack_id: slackUserId,
        });
      }

      notificationsSent.push('slack_dm');
    }

    return new Response(
      JSON.stringify({
        success: true,
        notificationsSent: notificationsSent.length,
        frictionCount: frictionSignals.length,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Error sending notifications:', err);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: err.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});