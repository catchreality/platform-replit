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

    // Create music generation request
    const response = await fetch('https://api.sunoapi.com/api/v1/suno/create', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sunoApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        custom_mode: true,
        gpt_description_prompt: prompt,
        make_instrumental: instrumental,
        mv: model
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Suno API error:', response.status, errorData);
      throw new Error(errorData.error || `API request failed: ${response.status}`);
    }

    const data = await response.json();
    console.log('Suno API response received:', data);

    // The response contains job IDs that we need to poll for completion
    if (!data.data || !Array.isArray(data.data)) {
      throw new Error('Invalid response from Suno API');
    }

    // Return the job IDs so the client can poll for completion
    return new Response(JSON.stringify({ 
      success: true,
      jobs: data.data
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
