import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const { prompt, type = 'banner' } = await req.json();

    if (!prompt?.trim()) {
      throw new Error('Prompt is required');
    }

    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    let enhancedPrompt = prompt;
    
    // Enhance prompt based on type
    if (type === 'banner') {
      enhancedPrompt = `Create a stunning banner image for: ${prompt}. Wide landscape format, visually appealing, professional, high quality, suitable for profile banners or stream covers. Ultra high resolution.`;
    } else if (type === 'thumbnail') {
      enhancedPrompt = `Create a compelling thumbnail image for: ${prompt}. Eye-catching, vibrant colors, high contrast, suitable for video/content thumbnails. Ultra high resolution.`;
    } else {
      enhancedPrompt = `Create a high-quality image for: ${prompt}. Professional, visually appealing. Ultra high resolution.`;
    }

    console.log('Generating image with prompt:', enhancedPrompt);

    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-image-1',
        prompt: enhancedPrompt,
        n: 1,
        size: '1024x1024',
        quality: 'high',
        output_format: 'png'
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('OpenAI API error:', errorData);
      throw new Error(errorData.error?.message || `API request failed: ${response.status}`);
    }

    const data = await response.json();
    console.log('OpenAI response received');
    
    if (!data.data?.[0]?.b64_json) {
      throw new Error('No image data received from API');
    }

    return new Response(JSON.stringify({ 
      imageData: data.data[0].b64_json,
      prompt: enhancedPrompt
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in generate-image function:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Image generation failed' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});