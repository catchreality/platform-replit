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
    img.src = imageUrl;
  }, [isOpen, imageUrl, yaw, pitch]);

  const drawPanorama = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, width: number, height: number, yaw: number, pitch: number) => {
    ctx.clearRect(0, 0, width, height);
    
    // Simple panoramic projection - map spherical coordinates to rectangular view
    const fov = Math.PI / 3; // 60 degrees field of view
    const aspect = width / height;
    
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        // Convert screen coordinates to spherical coordinates
        const screenX = (x / width - 0.5) * 2;
        const screenY = (y / height - 0.5) * 2;
        
        const sphereYaw = yaw + screenX * fov * aspect;
        const spherePitch = pitch + screenY * fov;
        
        // Map to texture coordinates
        const u = (sphereYaw / (2 * Math.PI) + 0.5) % 1;
        const v = (spherePitch / Math.PI + 0.5);
        
        if (v >= 0 && v <= 1) {
          const srcX = Math.floor(u * img.width);
          const srcY = Math.floor(v * img.height);
          
          // Sample pixel from source image
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          if (tempCtx) {
            tempCanvas.width = img.width;
            tempCanvas.height = img.height;
            tempCtx.drawImage(img, 0, 0);
            
            const imageData = tempCtx.getImageData(srcX, srcY, 1, 1);
            const [r, g, b, a] = imageData.data;
            
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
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