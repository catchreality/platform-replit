import React, { useRef, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface Video360ViewerProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  title: string;
}

const Video360Viewer: React.FC<Video360ViewerProps> = ({ isOpen, onClose, videoUrl, title }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [lastMouseX, setLastMouseX] = useState(0);
  const [lastMouseY, setLastMouseY] = useState(0);
  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(0);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    if (!isOpen || !canvasRef.current || !videoRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const video = videoRef.current;
    if (!ctx) return;

    const drawFrame = () => {
      if (video.paused || video.ended) {
        animationFrameRef.current = requestAnimationFrame(drawFrame);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Calculate view parameters
      const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight) * (1 + Math.abs(pitch) * 0.5);
      
      // Save context state
      ctx.save();
      
      // Apply transformations for 360 viewing
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(yaw * 0.1);
      ctx.scale(scale, scale);
      ctx.translate(-video.videoWidth / 2, -video.videoHeight / 2);
      
      // Draw the video frame
      ctx.drawImage(video, 0, 0);
      
      // Restore context state
      ctx.restore();
      
      animationFrameRef.current = requestAnimationFrame(drawFrame);
    };

    video.addEventListener('play', drawFrame);
    animationFrameRef.current = requestAnimationFrame(drawFrame);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      video.removeEventListener('play', drawFrame);
    };
  }, [isOpen, yaw, pitch]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setLastMouseX(e.clientX);
    setLastMouseY(e.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - lastMouseX;
    const deltaY = e.clientY - lastMouseY;
    
    setYaw(prev => prev - deltaX * 0.01);
    setPitch(prev => Math.max(-Math.PI/2, Math.min(Math.PI/2, prev - deltaY * 0.01)));
    
    setLastMouseX(e.clientX);
    setLastMouseY(e.clientY);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full h-[80vh] p-0 bg-black">
        <div className="relative w-full h-full">
          <div className="absolute top-4 left-4 z-10">
            <h3 className="text-white text-lg font-semibold">{title}</h3>
            <p className="text-white/70 text-sm">Drag to look around the 360° video</p>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
          
          <video
            ref={videoRef}
            src={videoUrl}
            className="hidden"
            controls={false}
            loop
            autoPlay
          />
          
          <canvas
            ref={canvasRef}
            width={800}
            height={600}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          />
          
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10 flex items-center gap-4">
            <div className="bg-black/50 text-white px-4 py-2 rounded-full text-sm backdrop-blur-sm">
              Use mouse to explore • Yaw: {(yaw * 180 / Math.PI).toFixed(0)}° • Pitch: {(pitch * 180 / Math.PI).toFixed(0)}°
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (videoRef.current) {
                  if (videoRef.current.paused) {
                    videoRef.current.play();
                  } else {
                    videoRef.current.pause();
                  }
                }
              }}
            >
              {videoRef.current?.paused ? 'Play' : 'Pause'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Video360Viewer;
