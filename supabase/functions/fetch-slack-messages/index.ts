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

    const { data: workspace, error: workspaceError } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', workspaceId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (workspaceError || !workspace) {
      return new Response(
        JSON.stringify({ error: 'Workspace not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: channels } = await supabase
      .from('monitored_channels')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('is_active', true);

    if (!channels || channels.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No channels to monitor' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const messagesFetched = [];

    for (const channel of channels) {
      const channelsResponse = await fetch(
        `https://slack.com/api/conversations.history?channel=${channel.slack_channel_id}&limit=50`,
        {
          headers: {
            'Authorization': `Bearer ${workspace.slack_bot_token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const channelData = await channelsResponse.json();

      if (channelData.ok && channelData.messages) {
        for (const message of channelData.messages) {
          if (message.type === 'message' && !message.subtype) {
            const messageTimestamp = new Date(parseFloat(message.ts) * 1000).toISOString();
            
            let replyCount = 0;
            let lastReplyAt = null;

            if (message.reply_count && message.reply_count > 0) {
              const repliesResponse = await fetch(
                `https://slack.com/api/conversations.replies?channel=${channel.slack_channel_id}&ts=${message.ts}`,
                {
                  headers: {
                    'Authorization': `Bearer ${workspace.slack_bot_token}`,
                    'Content-Type': 'application/json',
                  },
                }
              );

              const repliesData = await repliesResponse.json();
              
              if (repliesData.ok && repliesData.messages) {
                replyCount = repliesData.messages.length - 1;
                if (replyCount > 0) {
                  const lastReply = repliesData.messages[repliesData.messages.length - 1];
                  lastReplyAt = new Date(parseFloat(lastReply.ts) * 1000).toISOString();
                }
              }
            }

            const { error: insertError } = await supabase
              .from('message_snapshots')
              .upsert(
                {
                  channel_id: channel.id,
                  slack_message_id: message.ts,
                  slack_thread_ts: message.thread_ts || message.ts,
                  message_text: message.text || '',
                  sender_id: message.user || 'unknown',
                  timestamp: messageTimestamp,
                  has_replies: replyCount > 0,
                  reply_count: replyCount,
                  last_reply_at: lastReplyAt,
                },
                {
                  onConflict: 'channel_id,slack_message_id',
                }
              );

            if (!insertError) {
              messagesFetched.push(message.ts);
            }
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        messagesFetched: messagesFetched.length,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Error fetching messages:', err);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: err.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});