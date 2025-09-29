import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export function useImageGeneration() {
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();

  const generateImage = async (prompt: string, type: 'banner' | 'thumbnail' | 'general' = 'general'): Promise<Blob> => {
    if (!prompt.trim()) {
      throw new Error('Please provide a description for the image');
    }

    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-image', {
        body: { prompt, type }
      });

      if (error) throw error;

      if (!data?.imageData) {
        throw new Error('No image data received from server');
      }

      // Convert base64 to blob
      const base64Data = data.imageData;
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/png' });

      toast({
        title: "Image generated!",
        description: `Your AI-generated ${type} is ready.`
      });

      return blob;
    } catch (error: any) {
      console.error('Image generation error:', error);
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate image",
        variant: "destructive"
      });
      throw error;
    } finally {
      setGenerating(false);
    }
  };

  // Legacy method for backward compatibility
  const generateThumbnail = async (prompt: string): Promise<Blob> => {
    return generateImage(prompt, 'thumbnail');
  };

  const generateBanner = async (prompt: string): Promise<Blob> => {
    return generateImage(prompt, 'banner');
  };

  return {
    generateImage,
    generateThumbnail,
    generateBanner,
    generating
  };
}