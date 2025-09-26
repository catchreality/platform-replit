import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { action, streamKey, streamId } = await req.json();

    if (action === 'start') {
      // Start a live stream
      const { data, error } = await supabase
        .from('live_streams')
        .update({
          status: 'live',
          started_at: new Date().toISOString(),
          viewer_count: 0
        })
        .eq('stream_key', streamKey)
        .select()
        .single();

      if (error) {
        console.error('Error starting stream:', error);
        return new Response(JSON.stringify({ error: 'Failed to start stream' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ success: true, stream: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'stop') {
      // Stop a live stream
      const { data, error } = await supabase
        .from('live_streams')
        .update({
          status: 'ended',
          ended_at: new Date().toISOString()
        })
        .eq('stream_key', streamKey)
        .select()
        .single();

      if (error) {
        console.error('Error stopping stream:', error);
        return new Response(JSON.stringify({ error: 'Failed to stop stream' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ success: true, stream: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'create') {
      // Create a new live stream
      const { title, description, category, tags, visibility, subscriptionRequired, authorId, scheduledAt } = await req.json();

      const { data, error } = await supabase
        .from('live_streams')
        .insert({
          author_id: authorId,
          title,
          description,
          category,
          tags: tags || [],
          visibility: visibility || 'public',
          subscription_required: subscriptionRequired || false,
          scheduled_at: scheduledAt || null
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating stream:', error);
        return new Response(JSON.stringify({ error: 'Failed to create stream' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ success: true, stream: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'viewer_join') {
      // Get current viewer count and increment
      const { data: streamData } = await supabase
        .from('live_streams')
        .select('viewer_count')
        .eq('id', streamId)
        .single();

      const newViewerCount = (streamData?.viewer_count || 0) + 1;

      const { data, error } = await supabase
        .from('live_streams')
        .update({
          viewer_count: newViewerCount
        })
        .eq('id', streamId)
        .select()
        .single();

      if (error) {
        console.error('Error updating viewer count:', error);
        return new Response(JSON.stringify({ error: 'Failed to update viewer count' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ success: true, viewer_count: data.viewer_count }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'viewer_leave') {
      // Get current viewer count and decrement
      const { data: streamData } = await supabase
        .from('live_streams')
        .select('viewer_count')
        .eq('id', streamId)
        .single();

      const newViewerCount = Math.max((streamData?.viewer_count || 0) - 1, 0);

      const { data, error } = await supabase
        .from('live_streams')
        .update({
          viewer_count: newViewerCount
        })
        .eq('id', streamId)
        .select()
        .single();

      if (error) {
        console.error('Error updating viewer count:', error);
        return new Response(JSON.stringify({ error: 'Failed to update viewer count' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ success: true, viewer_count: data.viewer_count }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in stream-rtmp function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});