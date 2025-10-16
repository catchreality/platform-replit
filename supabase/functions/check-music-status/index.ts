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
    const { taskId } = await req.json();

    if (!taskId) {
      throw new Error('Task ID is required');
    }

    const sunoApiKey = Deno.env.get('SUNO_API_KEY');
    if (!sunoApiKey) {
      throw new Error('Suno API key not configured');
    }

    console.log('Checking music generation status for task:', taskId);

    // Check status for the task using sunoapi.org
    const response = await fetch(`https://api.sunoapi.org/api/v1/generate/record-info?taskId=${taskId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${sunoApiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Suno API error:', response.status, errorData);
      throw new Error(errorData.msg || errorData.error || `API request failed: ${response.status}`);
    }

    const data = await response.json();
    console.log('Suno API status response:', data);

    // Transform the response to match expected format
    if (data.code === 200 && data.data) {
      const taskData = data.data;
      const transformedData = {
        status: taskData.status,
        task_id: taskData.taskId,
        data: taskData.response?.sunoData || [],
        error_message: taskData.errorMessage || null,
        error_code: taskData.errorCode || null
      };
      
      return new Response(JSON.stringify(transformedData), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in check-music-status function:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to check music status' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
