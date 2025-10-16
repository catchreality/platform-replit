import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MusicJob {
  id: string;
  status: string;
  audio_url?: string;
}

export const useMusicGeneration = () => {
  const [generating, setGenerating] = useState(false);
  const [polling, setPolling] = useState(false);

  const generateMusic = async (prompt: string, instrumental: boolean = false): Promise<string | null> => {
    try {
      setGenerating(true);
      console.log('Starting music generation with prompt:', prompt);

      // Call the generate-music edge function
      const { data, error } = await supabase.functions.invoke('generate-music', {
        body: { prompt, instrumental }
      });

      if (error) {
        console.error('Error generating music:', error);
        toast.error('Failed to generate music: ' + error.message);
        return null;
      }

      if (!data.success || !data.jobs || data.jobs.length === 0) {
        toast.error('No music jobs created');
        return null;
      }

      const jobIds = data.jobs.map((job: any) => job.id);
      console.log('Music generation jobs created:', jobIds);

      toast.success('Music generation started! Checking status...');

      // Poll for completion
      const audioUrl = await pollMusicStatus(jobIds);
      return audioUrl;

    } catch (error: any) {
      console.error('Error in music generation:', error);
      toast.error('Failed to generate music: ' + error.message);
      return null;
    } finally {
      setGenerating(false);
    }
  };

  const pollMusicStatus = async (jobIds: string[]): Promise<string | null> => {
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
          body: { jobIds }
        });

        if (error) {
          console.error('Error checking music status:', error);
          continue;
        }

        if (data && data.data && Array.isArray(data.data)) {
          // Check if any job is complete
          const completedJob = data.data.find((job: MusicJob) => 
            job.status === 'complete' && job.audio_url
          );

          if (completedJob) {
            console.log('Music generation complete!', completedJob);
            toast.success('Music generated successfully!');
            setPolling(false);
            return completedJob.audio_url;
          }

          // Check if any job failed
          const failedJob = data.data.find((job: MusicJob) => 
            job.status === 'error' || job.status === 'failed'
          );

          if (failedJob) {
            toast.error('Music generation failed');
            setPolling(false);
            return null;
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
