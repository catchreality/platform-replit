import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { WebhookReceiver } from "https://esm.sh/livekit-server-sdk@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LIVEKIT_API_KEY = Deno.env.get('LIVEKIT_API_KEY');
    const LIVEKIT_SECRET_KEY = Deno.env.get('LIVEKIT_SECRET_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!LIVEKIT_API_KEY || !LIVEKIT_SECRET_KEY) {
      throw new Error('LiveKit credentials not configured');
    }

    // Initialize Supabase client
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Initialize webhook receiver
    const receiver = new WebhookReceiver(LIVEKIT_API_KEY, LIVEKIT_SECRET_KEY);

    const body = await req.text();
    const event = await receiver.receive(body, req.headers.get('authorization') || '');

    console.log('Received LiveKit webhook:', event.event, event.room);

    switch (event.event) {
      case 'room_started':
        // Update stream status when room starts
        if (event.room?.name) {
          const { error } = await supabase
            .from('live_streams')
            .update({ 
              status: 'active',
              started_at: new Date().toISOString() 
            })
            .eq('stream_key', event.room.name);

          if (error) {
            console.error('Error updating stream start:', error);
          }
        }
        break;

      case 'room_finished':
        // Update stream status when room ends
        if (event.room?.name) {
          const { error } = await supabase
            .from('live_streams')
            .update({ 
              status: 'inactive',
              ended_at: new Date().toISOString() 
            })
            .eq('stream_key', event.room.name);

          if (error) {
            console.error('Error updating stream end:', error);
          }
        }
        break;

      case 'participant_joined':
        // Update viewer count when participant joins
        if (event.room?.name && event.participant?.identity !== event.room.name) {
          const { data: stream } = await supabase
            .from('live_streams')
            .select('viewer_count')
            .eq('stream_key', event.room.name)
            .single();

          if (stream) {
            await supabase
              .from('live_streams')
              .update({ viewer_count: (stream.viewer_count || 0) + 1 })
              .eq('stream_key', event.room.name);
          }
        }
        break;

      case 'participant_left':
        // Update viewer count when participant leaves
        if (event.room?.name && event.participant?.identity !== event.room.name) {
          const { data: stream } = await supabase
            .from('live_streams')
            .select('viewer_count')
            .eq('stream_key', event.room.name)
            .single();

          if (stream) {
            await supabase
              .from('live_streams')
              .update({ viewer_count: Math.max(0, (stream.viewer_count || 0) - 1) })
              .eq('stream_key', event.room.name);
          }
        }
        break;

      default:
        console.log('Unhandled webhook event:', event.event);
    }

    return new Response('OK', {
      headers: { ...corsHeaders, 'Content-Type': 'text/plain' },
    });

  } catch (error) {
    console.error('Error processing LiveKit webhook:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Internal server error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});