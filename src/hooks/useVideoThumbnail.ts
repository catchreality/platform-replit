import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export function useVideoThumbnail() {
  const [extracting, setExtracting] = useState(false);
  const { toast } = useToast();

  const extractThumbnailFromVideo = async (videoFile: File, timeInSeconds: number = 1): Promise<File> => {
    return new Promise((resolve, reject) => {
      setExtracting(true);
      
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        setExtracting(false);
        reject(new Error('Canvas context not available'));
        return;
      }

      video.onloadedmetadata = () => {
        // Set canvas dimensions to video dimensions
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Seek to the specified time
        video.currentTime = Math.min(timeInSeconds, video.duration);
      };

      video.onseeked = () => {
        try {
          // Draw the current frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          // Convert canvas to blob then to file
          canvas.toBlob((blob) => {
            if (blob) {
              const thumbnailFile = new File([blob], `thumbnail-${Date.now()}.jpg`, {
                type: 'image/jpeg'
              });
              setExtracting(false);
              resolve(thumbnailFile);
            } else {
              setExtracting(false);
              reject(new Error('Failed to create thumbnail'));
            }
          }, 'image/jpeg', 0.8);
        } catch (error) {
          setExtracting(false);
          reject(error);
        }
      };

      video.onerror = () => {
        setExtracting(false);
        reject(new Error('Error loading video'));
      };

      // Load the video file
      video.src = URL.createObjectURL(videoFile);
      video.load();
    });
  };

  const extractMultipleThumbnails = async (videoFile: File, count: number = 3): Promise<File[]> => {
    return new Promise((resolve, reject) => {
      setExtracting(true);
      
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        setExtracting(false);
        reject(new Error('Canvas context not available'));
        return;
      }

      const thumbnails: File[] = [];
      let currentIndex = 0;

      video.onloadedmetadata = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Start with the first timestamp
        const interval = video.duration / (count + 1);
        video.currentTime = interval * (currentIndex + 1);
      };

      video.onseeked = () => {
        try {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          canvas.toBlob((blob) => {
            if (blob) {
              const thumbnailFile = new File([blob], `thumbnail-${currentIndex + 1}-${Date.now()}.jpg`, {
                type: 'image/jpeg'
              });
              thumbnails.push(thumbnailFile);
              
              currentIndex++;
              if (currentIndex < count) {
                const interval = video.duration / (count + 1);
                video.currentTime = interval * (currentIndex + 1);
              } else {
                setExtracting(false);
                resolve(thumbnails);
              }
            } else {
              setExtracting(false);
              reject(new Error('Failed to create thumbnail'));
            }
          }, 'image/jpeg', 0.8);
        } catch (error) {
          setExtracting(false);
          reject(error);
        }
      };

      video.onerror = () => {
        setExtracting(false);
        reject(new Error('Error loading video'));
      };

      video.src = URL.createObjectURL(videoFile);
      video.load();
    });
  };

  return {
    extractThumbnailFromVideo,
    extractMultipleThumbnails,
    extracting
  };
}