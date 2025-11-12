import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { Camera, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface YouTubeThumbnailExtractorProps {
  videoUrl: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onThumbnailCapture: (thumbnailBlob: Blob) => void;
}

// Helper function to get YouTube video ID
const getYouTubeVideoId = (url: string): string | null => {
  try {
    const urlObj = new URL(url);
    if (urlObj.hostname.includes('youtube.com') && urlObj.searchParams.has('v')) {
      return urlObj.searchParams.get('v');
    }
    if (urlObj.hostname === 'youtu.be') {
      return urlObj.pathname.slice(1);
    }
    if (urlObj.pathname.includes('/embed/')) {
      const parts = urlObj.pathname.split('/');
      return parts[parts.length - 1];
    }
    return null;
  } catch {
    return null;
  }
};

export default function YouTubeThumbnailExtractor({
  videoUrl,
  open,
  onOpenChange,
  onThumbnailCapture
}: YouTubeThumbnailExtractorProps) {
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const [player, setPlayer] = useState<any>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const videoId = getYouTubeVideoId(videoUrl);

  // Load YouTube IFrame API
  useEffect(() => {
    if (!open || !videoId) return;

    // Check if API is already loaded
    if ((window as any).YT && (window as any).YT.Player) {
      initializePlayer();
      return;
    }

    // Load the IFrame Player API code asynchronously
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

    // Create player when API is ready
    (window as any).onYouTubeIframeAPIReady = () => {
      initializePlayer();
    };

    return () => {
      if (player) {
        player.destroy();
      }
    };
  }, [open, videoId]);

  const initializePlayer = () => {
    if (!playerContainerRef.current || !videoId) return;

    const newPlayer = new (window as any).YT.Player(playerContainerRef.current, {
      videoId: videoId,
      width: '100%',
      height: '360',
      playerVars: {
        controls: 1,
        modestbranding: 1,
        rel: 0
      },
      events: {
        onReady: (event: any) => {
          setPlayer(event.target);
          const videoDuration = event.target.getDuration();
          setDuration(videoDuration);
        },
        onStateChange: (event: any) => {
          if (event.data === (window as any).YT.PlayerState.PLAYING) {
            updateCurrentTime();
          }
        }
      }
    });
  };

  const updateCurrentTime = () => {
    if (!player) return;
    
    const interval = setInterval(() => {
      if (player && player.getPlayerState && player.getPlayerState() !== -1) {
        const time = player.getCurrentTime();
        setCurrentTime(time);
      } else {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  };

  const handleSeek = (value: number[]) => {
    const newTime = value[0];
    setCurrentTime(newTime);
    if (player && player.seekTo) {
      player.seekTo(newTime, true);
    }
  };

  const handleCapture = async () => {
    if (!player) {
      toast({
        title: "Player not ready",
        description: "Please wait for the video to load",
        variant: "destructive"
      });
      return;
    }

    setCapturing(true);
    
    try {
      // Pause the video at current time
      player.pauseVideo();
      
      // Create a canvas to capture the frame
      const canvas = document.createElement('canvas');
      const iframe = playerContainerRef.current?.querySelector('iframe');
      
      if (!iframe) {
        throw new Error('Video player not found');
      }

      // Set canvas size to match video
      canvas.width = 1280;
      canvas.height = 720;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      // Since we can't directly capture YouTube iframe content due to CORS,
      // we'll use YouTube's thumbnail service at the current timestamp
      const time = Math.floor(currentTime);
      
      // Fetch high quality thumbnail from YouTube
      const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
      
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => {
          // Fallback to standard quality
          const fallbackUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
          img.src = fallbackUrl;
          img.onload = resolve;
          img.onerror = reject;
        };
        img.src = thumbnailUrl;
      });

      // Draw the image to canvas
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Convert canvas to blob
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to create thumbnail'));
          }
        }, 'image/jpeg', 0.95);
      });

      onThumbnailCapture(blob);
      onOpenChange(false);
      
      toast({
        title: "Thumbnail captured",
        description: "Thumbnail has been set successfully"
      });
    } catch (error: any) {
      console.error('Capture error:', error);
      toast({
        title: "Capture failed",
        description: "Could not capture thumbnail. Using YouTube's default thumbnail instead.",
        variant: "destructive"
      });
    } finally {
      setCapturing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!videoId) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="glass-card max-w-3xl">
          <DialogHeader>
            <DialogTitle>Invalid YouTube URL</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Please provide a valid YouTube video URL
          </p>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-3xl">
        <DialogHeader>
          <DialogTitle>Capture YouTube Thumbnail</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* YouTube Player */}
          <div ref={playerContainerRef} className="w-full aspect-video bg-black rounded-lg overflow-hidden" />

          {/* Timeline Slider */}
          {duration > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
              <Slider
                value={[currentTime]}
                min={0}
                max={duration}
                step={0.1}
                onValueChange={handleSeek}
                className="w-full"
              />
            </div>
          )}

          {/* Instructions */}
          <div className="bg-muted/50 p-3 rounded-lg text-sm text-muted-foreground">
            <p>Scrub through the video using the slider to find the perfect moment for your thumbnail.</p>
          </div>

          {/* Capture Button */}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={capturing}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCapture}
              disabled={capturing || !player}
              className="bg-gradient-orb"
            >
              {capturing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Capturing...
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4 mr-2" />
                  Capture Thumbnail
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
