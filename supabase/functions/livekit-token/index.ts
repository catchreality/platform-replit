import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { AccessToken } from "https://esm.sh/livekit-server-sdk@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper function to verify JWT and get user
async function getUserFromRequest(req: Request, supabaseUrl: string, supabaseAnonKey: string) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader) {
    throw new Error('No authorization header');
  }

  const token = authHeader.replace('Bearer ', '');
  
  // Create a client with the anon key to verify the user's JWT
  const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } }
  });
  
  const { data: { user }, error } = await supabaseClient.auth.getUser();
  
  if (error || !user) {
    console.error('Auth error:', error);
    throw new Error('Unauthorized');
  }
  
  return user;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LIVEKIT_API_KEY = Deno.env.get('LIVEKIT_API_KEY');
    const LIVEKIT_SECRET_KEY = Deno.env.get('LIVEKIT_SECRET_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!LIVEKIT_API_KEY || !LIVEKIT_SECRET_KEY) {
      throw new Error('LiveKit credentials not configured');
    }

    // Verify the user with their JWT
    const user = await getUserFromRequest(req, SUPABASE_URL!, SUPABASE_ANON_KEY!);
    
    // Initialize Supabase client with service role for database operations
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const { roomName, participantName, streamId } = await req.json();

    if (!roomName || !participantName) {
      throw new Error('Missing required parameters: roomName, participantName');
    }

    console.log('Creating LiveKit token for:', { roomName, participantName, userId: user.id });

    // Create LiveKit access token
    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_SECRET_KEY, {
      identity: user.id,
      name: participantName,
    });

    // Grant permissions for the room
    at.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token_jwt = await at.toJwt();
    console.log('Generated token length:', token_jwt.length);
    console.log('Token starts with:', token_jwt.substring(0, 20));

    // If streamId is provided, update the live stream status to 'live' (not 'active')
    if (streamId) {
      console.log('Updating stream status to live for streamId:', streamId);
      const { error: updateError } = await supabase
        .from('live_streams')
        .update({ 
          status: 'live',
          started_at: new Date().toISOString(),
          viewer_count: 0 
        })
        .eq('id', streamId)
        .eq('author_id', user.id);

      if (updateError) {
        console.error('Error updating stream status:', updateError);
        // Don't throw error - continue with token generation
      } else {
        console.log('Stream status updated successfully');
      }
    }

    console.log('LiveKit token created successfully');

    return new Response(JSON.stringify({ 
      token: token_jwt,
      wsUrl: `wss://ds-live-ywsiqg0v.livekit.cloud`,
      roomName,
      participantName
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error creating LiveKit token:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Internal server error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});