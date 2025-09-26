import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export function useImageGeneration() {
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();

  const generateThumbnail = async (prompt: string): Promise<Blob> => {
    if (!prompt.trim()) {
      throw new Error('Please provide a description for the thumbnail');
    }

    setGenerating(true);
    try {
      // Create a temporary API key input for now since there's no Supabase edge function
      const apiKey = window.prompt('Please enter your OpenAI API key (this is temporary - in production this would be handled securely):');
      
      if (!apiKey) {
        throw new Error('API key is required');
      }

      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt: `Create a compelling thumbnail image for: ${prompt}. High quality, eye-catching, suitable for video/music content thumbnails.`,
          n: 1,
          size: '1024x1024',
          quality: 'high',
          output_format: 'png'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API request failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.data?.[0]?.b64_json) {
        throw new Error('No image data received from API');
      }

      // Convert base64 to blob
      const base64Data = data.data[0].b64_json;
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/png' });

      toast({
        title: "Thumbnail generated!",
        description: "Your AI-generated thumbnail is ready."
      });

      return blob;
    } catch (error: any) {
      console.error('Image generation error:', error);
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate thumbnail",
        variant: "destructive"
      });
      throw error;
    } finally {
      setGenerating(false);
    }
  };

  return {
    generateThumbnail,
    generating
  };
}