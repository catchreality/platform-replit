import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface UploadOptions {
  bucket: string;
  folder?: string;
  allowedTypes?: string[];
  maxSize?: number;
}

export function useFileUpload() {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const uploadFile = async (file: File, options: UploadOptions) => {
    if (!file) throw new Error('No file provided');

    // Validate file type
    if (options.allowedTypes && !options.allowedTypes.some(type => file.type.startsWith(type))) {
      throw new Error(`File type not allowed. Allowed types: ${options.allowedTypes.join(', ')}`);
    }

    // Validate file size (in MB)
    if (options.maxSize && file.size > options.maxSize * 1024 * 1024) {
      throw new Error(`File size too large. Maximum size: ${options.maxSize}MB`);
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      // Try to get authenticated user first
      const { data: { user: authUser } } = await supabase.auth.getUser();
      let userId = authUser?.id;
      
      // If no authenticated user, try to get demo profile
      if (!userId) {
        const { data: demoProfile } = await supabase
          .from('profiles')
          .select('user_id')
          .limit(1)
          .maybeSingle();
        
        if (demoProfile) {
          userId = demoProfile.user_id;
        } else {
          throw new Error('No profile found. Please create a profile first.');
        }
      }

      const fileExt = file.name.split('.').pop();
      const folder = options.folder || 'uploads';
      const fileName = `${userId}/${folder}-${Date.now()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from(options.bucket)
        .upload(fileName, file);
      
      if (error) throw error;
      
      const { data: urlData } = supabase.storage
        .from(options.bucket)
        .getPublicUrl(fileName);
      
      return {
        url: urlData.publicUrl,
        path: fileName,
        file: data
      };
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive"
      });
      throw error;
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return {
    uploadFile,
    uploading,
    uploadProgress
  };
}