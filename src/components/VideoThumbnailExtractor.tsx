import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageIcon, Play, Pause, Camera, X } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

interface VideoThumbnailExtractorProps {
  videoFile: File;
  onThumbnailSelect: (file: File) => void;
  selectedThumbnail?: File;
  onRemoveThumbnail?: () => void;
}

export default function VideoThumbnailExtractor({ 
  videoFile, 
  onThumbnailSelect, 
  selectedThumbnail,
  onRemoveThumbnail 
}: VideoThumbnailExtractorProps) {
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(videoFile);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (value: number[]) => {
    if (videoRef.current) {
      videoRef.current.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  const captureThumbnail = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setCapturing(true);
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Draw current frame to canvas
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert canvas to blob
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], `thumbnail-${Date.now()}.jpg`, { type: 'image/jpeg' });
            onThumbnailSelect(file);
          }
          setCapturing(false);
        }, 'image/jpeg', 0.95);
      }
    } catch (error) {
      console.error('Error capturing thumbnail:', error);
      setCapturing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-lg flex items-center space-x-2">
          <ImageIcon className="h-5 w-5 text-accent" />
          <span>Capture Thumbnail from Video</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {selectedThumbnail ? (
          <div className="relative">
            <img 
              src={URL.createObjectURL(selectedThumbnail)} 
              alt="Selected thumbnail"
              className="w-full max-h-48 object-cover rounded-lg mb-4" 
            />
            <div className="flex items-center justify-between bg-muted rounded-lg p-3">
              <span className="text-sm font-medium">Captured thumbnail</span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={onRemoveThumbnail}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative bg-black rounded-lg overflow-hidden">
              <video
                ref={videoRef}
                src={videoUrl}
                className="w-full max-h-64 object-contain"
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
              />
              <canvas ref={canvasRef} className="hidden" />
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handlePlayPause}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </Button>
                
                <div className="flex-1">
                  <Slider
                    value={[currentTime]}
                    max={duration || 100}
                    step={0.1}
                    onValueChange={handleSeek}
                    className="cursor-pointer"
                  />
                </div>
                
                <span className="text-sm text-muted-foreground min-w-[80px] text-right">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>
              
              <Button
                type="button"
                onClick={captureThumbnail}
                disabled={capturing}
                className="w-full"
                variant="secondary"
              >
                <Camera className="h-4 w-4 mr-2" />
                {capturing ? 'Capturing...' : 'Capture Current Frame'}
              </Button>
              
              <p className="text-xs text-muted-foreground text-center">
                Play the video and pause at the frame you want to use as thumbnail
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}