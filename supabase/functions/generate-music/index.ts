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
    const { 
      prompt, 
      instrumental = false, 
      model = "chirp-v4",
      // Remix parameters
      uploadUrl = null,
      style = null,
      styleWeight = 0.65,
      weirdnessConstraint = 0.65,
      audioWeight = 0.65,
      vocalGender = null,
      negativeTags = null
    } = await req.json();

    if (!prompt?.trim()) {
      throw new Error('Prompt is required');
    }

    const sunoApiKey = Deno.env.get('SUNO_API_KEY');
    if (!sunoApiKey) {
      throw new Error('Suno API key not configured');
    }

    // Determine if this is a remix (cover) or new generation
    const isRemix = !!uploadUrl;
    const endpoint = isRemix 
      ? 'https://api.sunoapi.org/api/v1/generate/upload-cover'
      : 'https://api.sunoapi.org/api/v1/generate';

    console.log('Received request body:', { 
      prompt, 
      uploadUrl: uploadUrl ? `${uploadUrl.substring(0, 50)}...` : 'null',
      isRemix 
    });
    console.log(`${isRemix ? 'Remixing' : 'Generating'} music with prompt:`, prompt);
    if (isRemix) {
      console.log('Using original track:', uploadUrl);
      console.log('Remix parameters:', { styleWeight, weirdnessConstraint, audioWeight });
    }

    // Build request body based on whether it's a remix or new generation
    const requestBody: any = {
      prompt: prompt,
      instrumental: instrumental,
      model: model === "chirp-v4" ? "V4" : "V3_5",
      callBackUrl: "https://example.com/callback"
    };

    if (isRemix) {
      // Remix-specific parameters - always use custom mode for remixes
      requestBody.uploadUrl = uploadUrl;
      requestBody.customMode = true;
      
      // These parameters control how the remix relates to the original
      requestBody.styleWeight = Number(styleWeight);
      requestBody.weirdnessConstraint = Number(weirdnessConstraint);
      requestBody.audioWeight = Number(audioWeight);
      
      if (style) requestBody.style = style;
      if (vocalGender) requestBody.vocalGender = vocalGender;
      if (negativeTags) requestBody.negativeTags = negativeTags;
      
      console.log('Remix settings:', {
        styleWeight: requestBody.styleWeight,
        weirdnessConstraint: requestBody.weirdnessConstraint,
        audioWeight: requestBody.audioWeight,
        style: requestBody.style || 'none',
        vocalGender: requestBody.vocalGender || 'auto',
        negativeTags: requestBody.negativeTags || 'none'
      });
    } else {
      // Standard generation
      requestBody.customMode = false;
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sunoApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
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
