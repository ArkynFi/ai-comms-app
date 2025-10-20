import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface MessageSnapshot {
  id: string;
  channel_id: string;
  slack_message_id: string;
  slack_thread_ts: string;
  message_text: string;
  sender_id: string;
  timestamp: string;
  has_replies: boolean;
  reply_count: number;
  last_reply_at: string | null;
}

interface Channel {
  id: string;
  workspace_id: string;
}

function detectBlockerKeywords(text: string): string[] {
  const keywords = [
    'blocked',
    'blocker',
    'waiting',
    'pending',
    'stuck',
    'help needed',
    'need approval',
    'needs review',
    'bottleneck',
    'delayed',
    'on hold',
  ];

  const found: string[] = [];
  const lowerText = text.toLowerCase();

  for (const keyword of keywords) {
    if (lowerText.includes(keyword)) {
      found.push(keyword);
    }
  }

  return found;
}

function calculateDelayHours(timestamp: string, lastReplyAt: string | null): number {
  const messageTime = new Date(timestamp).getTime();
  const compareTime = lastReplyAt ? new Date(lastReplyAt).getTime() : Date.now();
  return Math.floor((compareTime - messageTime) / (1000 * 60 * 60));
}

function calculateSeverity(
  delayHours: number,
  hasReplies: boolean,
  blockerKeywords: string[]
): number {
  let score = 1;

  if (delayHours > 72) score += 4;
  else if (delayHours > 48) score += 3;
  else if (delayHours > 24) score += 2;
  else if (delayHours > 12) score += 1;

  if (!hasReplies) score += 2;

  if (blockerKeywords.length > 0) score += 3;

  return Math.min(score, 10);
}

async function analyzeWithAI(message: MessageSnapshot, delayHours: number): Promise<string> {
  const openaiKey = Deno.env.get('VITE_OPENAI_API_KEY');

  if (!openaiKey) {
    return `Thread inactive for ${delayHours} hours. Manual review recommended.`;
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content:
              'You are an AI assistant analyzing team communication friction. Provide brief, actionable insights about delayed or blocked work.',
          },
          {
            role: 'user',
            content: `Analyze this message that has been inactive for ${delayHours} hours: "${message.message_text}". Provide a one-sentence insight about the potential friction point.`,
          },
        ],
        max_tokens: 100,
        temperature: 0.7,
      }),
    });

    const data = await response.json();

    if (data.choices && data.choices[0]?.message?.content) {
      return data.choices[0].message.content.trim();
    }

    return `Thread inactive for ${delayHours} hours. May require attention.`;
  } catch (err) {
    console.error('AI analysis error:', err);
    return `Thread inactive for ${delayHours} hours. Manual review recommended.`;
  }
}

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

    const { data: channels } = await supabase
      .from('monitored_channels')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('is_active', true);

    if (!channels || channels.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No channels to analyze' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const frictionDetected = [];
    const cutoffTime = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();

    for (const channel of channels) {
      const { data: messages } = await supabase
        .from('message_snapshots')
        .select('*')
        .eq('channel_id', channel.id)
        .lt('timestamp', cutoffTime)
        .order('timestamp', { ascending: false })
        .limit(20);

      if (!messages) continue;

      for (const message of messages as MessageSnapshot[]) {
        const delayHours = calculateDelayHours(message.timestamp, message.last_reply_at);

        if (delayHours < 12) continue;

        const blockerKeywords = detectBlockerKeywords(message.message_text);
        const severityScore = calculateSeverity(delayHours, message.has_replies, blockerKeywords);

        if (severityScore < 4) continue;

        const aiAnalysis = await analyzeWithAI(message, delayHours);

        const frictionType =
          blockerKeywords.length > 0
            ? 'blocker_keyword'
            : !message.has_replies
            ? 'stalled_thread'
            : 'delayed_response';

        const { data: existingFriction } = await supabase
          .from('friction_signals')
          .select('id')
          .eq('message_snapshot_id', message.id)
          .eq('is_resolved', false)
          .maybeSingle();

        if (!existingFriction) {
          const { error: insertError } = await supabase.from('friction_signals').insert({
            workspace_id: workspaceId,
            channel_id: channel.id,
            message_snapshot_id: message.id,
            friction_type: frictionType,
            severity_score: severityScore,
            delay_hours: delayHours,
            blocker_keywords: blockerKeywords.length > 0 ? blockerKeywords : null,
            ai_analysis: aiAnalysis,
            is_resolved: false,
          });

          if (!insertError) {
            frictionDetected.push({
              message_id: message.slack_message_id,
              severity: severityScore,
              type: frictionType,
            });
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        frictionDetected: frictionDetected.length,
        details: frictionDetected,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Error detecting friction:', err);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: err.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});