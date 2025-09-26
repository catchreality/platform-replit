import { useState } from 'react';

interface ProcessImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
}

export function useImageProcessor() {
  const [processing, setProcessing] = useState(false);

  const processImage = async (
    file: File | Blob, 
    options: ProcessImageOptions = {}
  ): Promise<Blob> => {
    const { 
      maxWidth = 1280, 
      maxHeight = 720, 
      quality = 0.85, 
      format = 'jpeg' 
    } = options;

    setProcessing(true);
    try {
      return new Promise((resolve, reject) => {
        const img = new Image();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        img.onload = () => {
          try {
            // Calculate new dimensions maintaining aspect ratio
            let { width, height } = img;
            
            if (width > maxWidth || height > maxHeight) {
              const aspectRatio = width / height;
              
              if (width > height) {
                width = Math.min(width, maxWidth);
                height = width / aspectRatio;
              } else {
                height = Math.min(height, maxHeight);
                width = height * aspectRatio;
              }
            }

            // Set canvas dimensions
            canvas.width = width;
            canvas.height = height;

            // Draw resized image
            ctx.drawImage(img, 0, 0, width, height);

            // Convert to blob
            canvas.toBlob(
              (blob) => {
                if (blob) {
                  resolve(blob);
                } else {
                  reject(new Error('Failed to create processed image'));
                }
              },
              `image/${format}`,
              quality
            );
          } catch (error) {
            reject(error);
          }
        };

        img.onerror = () => reject(new Error('Failed to load image'));
        
        // Create object URL from file/blob
        const url = URL.createObjectURL(file);
        img.src = url;
      });
    } finally {
      setProcessing(false);
    }
  };

  const createThumbnailFromBlob = async (blob: Blob): Promise<File> => {
    const processedBlob = await processImage(blob, {
      maxWidth: 1280,
      maxHeight: 720,
      quality: 0.9,
      format: 'jpeg'
    });

    return new File([processedBlob], 'thumbnail.jpg', {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  };

  return {
    processImage,
    createThumbnailFromBlob,
    processing
  };
}