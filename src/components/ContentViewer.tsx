import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogPortal } from '@/components/ui/dialog';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import Image360Viewer from '@/components/Image360Viewer';
import Video360Viewer from '@/components/Video360Viewer';

// Helper function to convert YouTube URLs to embed format
const getYouTubeEmbedUrl = (url: string): string | null => {
  try {
    const urlObj = new URL(url);
    
    // Handle youtube.com/watch?v=VIDEO_ID
    if (urlObj.hostname.includes('youtube.com') && urlObj.searchParams.has('v')) {
      const videoId = urlObj.searchParams.get('v');
      return `https://www.youtube.com/embed/${videoId}`;
    }
    
    // Handle youtu.be/VIDEO_ID
    if (urlObj.hostname === 'youtu.be') {
      const videoId = urlObj.pathname.slice(1);
      return `https://www.youtube.com/embed/${videoId}`;
    }
    
    // Already in embed format
    if (urlObj.pathname.includes('/embed/')) {
      return url;
    }
    
    return null;
  } catch {
    return null;
  }
};

// Helper function to check if URL is an embed URL (YouTube, Vimeo, etc.)
const isEmbedUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.includes('youtube.com') || 
           urlObj.hostname.includes('youtu.be') ||
           urlObj.hostname.includes('vimeo.com') ||
           urlObj.pathname.includes('/embed/');
  } catch {
    return false;
  }
};

interface ContentViewerProps {
  isOpen: boolean;
  onClose: () => void;
  contentUrl: string;
  contentType: string;
  title: string;
  description?: string;
  is360?: boolean;
}

const ContentViewer: React.FC<ContentViewerProps> = ({ 
  isOpen, 
  onClose, 
  contentUrl, 
  contentType, 
  title, 
  description,
  is360 = false
}) => {
  const [show360Image, setShow360Image] = useState(false);
  const [show360Video, setShow360Video] = useState(false);

  // If 360 content, show dedicated 360 viewers
  if (is360 && contentType === 'image') {
    return (
      <Image360Viewer
        isOpen={isOpen}
        onClose={onClose}
        imageUrl={contentUrl}
        title={title}
      />
    );
  }

  if (is360 && contentType === 'video') {
    return (
      <Video360Viewer
        isOpen={isOpen}
        onClose={onClose}
        videoUrl={contentUrl}
        title={title}
      />
    );
  }

  const renderContent = () => {
    switch (contentType) {
      case 'image':
        return (
          <img 
            src={contentUrl} 
            alt={title}
            className="max-w-full max-h-full object-contain"
          />
        );
      case 'music':
      case 'audio':
        return (
          <div className="flex flex-col items-center justify-center h-full w-full text-white px-4">
            <div className="mb-6">
              <div className="w-32 h-32 bg-gradient-to-br from-purple-500/30 via-blue-500/30 to-teal-500/30 rounded-full flex items-center justify-center mb-4">
                <div className="w-12 h-12 bg-primary rounded-full animate-pulse"></div>
              </div>
            </div>
            <audio 
              src={contentUrl} 
              controls 
              className="w-full max-w-2xl"
              autoPlay
            >
              Your browser does not support the audio tag.
            </audio>
          </div>
        );
      case 'video':
        // Check if it's a YouTube or embed URL
        const embedUrl = getYouTubeEmbedUrl(contentUrl);
        const shouldUseIframe = embedUrl || isEmbedUrl(contentUrl);
        
        if (shouldUseIframe) {
          return (
            <iframe
              src={embedUrl || contentUrl}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title={title}
            />
          );
        }
        
        return (
          <video 
            src={contentUrl} 
            controls 
            className="max-w-full max-h-full"
            autoPlay
          >
            Your browser does not support the video tag.
          </video>
        );
      case 'text':
        return (
          <div className="text-white p-6 max-w-full overflow-auto">
            <div className="prose prose-invert max-w-none">
              <p className="whitespace-pre-wrap">{contentUrl}</p>
            </div>
          </div>
        );
      case 'url':
        return (
          <iframe
            src={contentUrl}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={title}
          />
        );
      default:
        return (
          <div className="flex items-center justify-center h-full text-white">
            <div className="text-center">
              <p className="text-lg mb-2">Content Preview</p>
              <p className="text-sm opacity-70">Content type: {contentType}</p>
              <a 
                href={contentUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-primary hover:underline mt-4 inline-block"
              >
                Open Content
              </a>
            </div>
          </div>
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogPortal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[9980] bg-black/80 pointer-events-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-[9990] grid w-full max-w-full h-screen translate-x-[-50%] translate-y-[-50%] gap-0 border-0 bg-black p-0 shadow-lg duration-200 pointer-events-auto data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:max-w-4xl sm:h-[80vh] sm:rounded-lg">
          <div className="relative w-full h-full flex flex-col pointer-events-auto">
            <div className="absolute top-4 left-4 z-10">
              <h3 className="text-white text-lg font-semibold">{title}</h3>
              {description && (
                <p className="text-white/70 text-sm mt-1">{description}</p>
              )}
            </div>
            
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
            
            <div className="flex-1 flex items-center justify-center p-4 sm:p-16">
              {renderContent()}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
};

export default ContentViewer;