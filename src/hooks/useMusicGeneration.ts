import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MusicJob {
  id: string;
  status: string;
  audio_url?: string;
}

export interface RemixOptions {
  uploadUrl?: string;
  style?: string;
  styleWeight?: number;
  weirdnessConstraint?: number;
  audioWeight?: number;
  vocalGender?: 'm' | 'f';
  negativeTags?: string;
}

export const useMusicGeneration = () => {
  const [generating, setGenerating] = useState(false);
  const [polling, setPolling] = useState(false);

  const generateMusic = async (
    prompt: string, 
    instrumental: boolean = false, 
    remixOptions?: RemixOptions
  ): Promise<string | null> => {
    try {
      setGenerating(true);
      console.log('Starting music generation with prompt:', prompt);

      // Call the generate-music edge function
      const { data, error } = await supabase.functions.invoke('generate-music', {
        body: { 
          prompt, 
          instrumental,
          ...remixOptions
        }
      });

      if (error) {
        console.error('Error generating music:', error);
        toast.error('Failed to generate music: ' + error.message);
        return null;
      }

      if (!data.success || !data.taskId) {
        toast.error('No task ID received from music generation');
        return null;
      }

      console.log('Music generation task created:', data.taskId);

      toast.success('Music generation started! Checking status...');

      // Poll for completion
      const audioUrl = await pollMusicStatus(data.taskId);
      return audioUrl;

    } catch (error: any) {
      console.error('Error in music generation:', error);
      toast.error('Failed to generate music: ' + error.message);
      return null;
    } finally {
      setGenerating(false);
    }
  };

  const pollMusicStatus = async (taskId: string): Promise<string | null> => {
    setPolling(true);
    const maxAttempts = 60; // 5 minutes max (5 seconds * 60)
    let attempts = 0;

    try {
      while (attempts < maxAttempts) {
        attempts++;
        
        // Wait 5 seconds between checks
        await new Promise(resolve => setTimeout(resolve, 5000));

        console.log(`Checking music status (attempt ${attempts}/${maxAttempts})`);

        const { data, error } = await supabase.functions.invoke('check-music-status', {
          body: { taskId }
        });

        if (error) {
          console.error('Error checking music status:', error);
          continue;
        }

        // Handle sunoapi.org response format
        if (data && data.status) {
          console.log('Task status:', data.status);

          if (data.status === 'SUCCESS' && data.data && Array.isArray(data.data) && data.data.length > 0) {
            const track = data.data[0];
            console.log('Track data:', track);
            
            // sunoapi.org uses audioUrl instead of audio_url
            const audioUrl = track.audioUrl || track.audio_url;
            if (audioUrl) {
              console.log('Music generation complete!', track);
              toast.success('Music generated successfully!');
              setPolling(false);
              return audioUrl;
            }
          }

          // Check if generation failed
          if (data.status === 'FAILED' || data.status === 'ERROR' || data.status === 'GENERATE_AUDIO_FAILED') {
            const errorMsg = data.error_message || 'Music generation failed';
            console.error('Music generation failed:', errorMsg, 'Error code:', data.error_code);
            toast.error(errorMsg);
            setPolling(false);
            throw new Error(errorMsg);
          }

          // Still processing
          if (attempts % 6 === 0) { // Update every 30 seconds
            toast.info(`Still generating music... (${attempts * 5}s elapsed)`);
          }
        }
      }

      // Timeout
      toast.error('Music generation timed out. Please try again.');
      return null;

    } catch (error: any) {
      console.error('Error polling music status:', error);
      toast.error('Failed to check music status: ' + error.message);
      return null;
    } finally {
      setPolling(false);
    }
  };

  return {
    generateMusic,
    generating,
    polling
  };
};
