import React, { useRef, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface Image360ViewerProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  title: string;
}

const Image360Viewer: React.FC<Image360ViewerProps> = ({ isOpen, onClose, imageUrl, title }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [lastMouseX, setLastMouseX] = useState(0);
  const [lastMouseY, setLastMouseY] = useState(0);
  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(0);

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawPanorama(ctx, img, canvas.width, canvas.height, yaw, pitch);
    };
    img.onerror = () => {
      console.error('Failed to load 360 image:', imageUrl);
    };
    img.src = imageUrl;
  }, [isOpen, imageUrl, yaw, pitch]);

  const drawPanorama = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, width: number, height: number, yaw: number, pitch: number) => {
    ctx.clearRect(0, 0, width, height);
    
    // Calculate view parameters
    const scale = Math.max(width / img.width, height / img.height) * (1 + Math.abs(pitch) * 0.5);
    const offsetX = (width / 2) - (img.width * scale / 2) - (yaw * 100);
    const offsetY = (height / 2) - (img.height * scale / 2) + (pitch * 50);
    
    // Save context state
    ctx.save();
    
    // Apply transformations for 360 viewing
    ctx.translate(width / 2, height / 2);
    ctx.rotate(yaw * 0.1);
    ctx.scale(scale, scale);
    ctx.translate(-img.width / 2, -img.height / 2);
    
    // Draw the image
    ctx.drawImage(img, 0, 0);
    
    // Restore context state
    ctx.restore();
  };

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
            <p className="text-white/70 text-sm">Drag to look around the 360° image</p>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
          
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
          
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10">
            <div className="bg-black/50 text-white px-4 py-2 rounded-full text-sm backdrop-blur-sm">
              Use mouse to explore • Yaw: {(yaw * 180 / Math.PI).toFixed(0)}° • Pitch: {(pitch * 180 / Math.PI).toFixed(0)}°
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Image360Viewer;