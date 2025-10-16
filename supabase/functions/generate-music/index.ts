import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { prompt, instrumental = false, model = "chirp-v4" } = await req.json();

    if (!prompt?.trim()) {
      throw new Error('Prompt is required');
    }

    const sunoApiKey = Deno.env.get('SUNO_API_KEY');
    if (!sunoApiKey) {
      throw new Error('Suno API key not configured');
    }

    console.log('Generating music with prompt:', prompt);

    // Create music generation request using sunoapi.org
    // Note: callBackUrl is required by the API but we'll poll for status instead
    const response = await fetch('https://api.sunoapi.org/api/v1/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sunoApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customMode: false,
        instrumental: instrumental,
        model: model === "chirp-v4" ? "V4" : "V3_5",
        prompt: prompt,
        callBackUrl: "https://example.com/callback" // Placeholder since we're polling
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Suno API error:', response.status, errorData);
      throw new Error(errorData.msg || errorData.error || `API request failed: ${response.status}`);
    }

    const data = await response.json();
    console.log('Suno API response received:', data);

    // Check for API response format
    if (data.code !== 200) {
      throw new Error(data.msg || 'Invalid response from Suno API');
    }

    if (!data.data?.taskId) {
      throw new Error('Invalid response from Suno API - no taskId');
    }

    // Return the taskId so the client can poll for completion
    return new Response(JSON.stringify({ 
      success: true,
      taskId: data.data.taskId
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in generate-music function:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Music generation failed' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
