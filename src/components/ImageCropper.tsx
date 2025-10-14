import { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { ZoomIn, ZoomOut, Move } from 'lucide-react';

interface ImageCropperProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string;
  aspectRatio?: number; // width / height (e.g., 3 for 3:1 banner)
  onCropComplete: (croppedBlob: Blob) => void;
}

export default function ImageCropper({
  open,
  onOpenChange,
  imageUrl,
  aspectRatio = 3,
  onCropComplete
}: ImageCropperProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (open && imageUrl) {
      const img = new Image();
      img.src = imageUrl;
      img.onload = () => {
        setImageSize({ width: img.width, height: img.height });
        // Center the image initially
        if (containerRef.current) {
          const containerWidth = containerRef.current.clientWidth;
          const containerHeight = containerRef.current.clientHeight;
          const scaledWidth = img.width;
          const scaledHeight = img.height;
          
          setPosition({
            x: (containerWidth - scaledWidth) / 2,
            y: (containerHeight - scaledHeight) / 2
          });
        }
      };
    }
  }, [open, imageUrl]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleCrop = async () => {
    if (!containerRef.current || !imageRef.current) return;

    const container = containerRef.current;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;

    // Set canvas dimensions based on aspect ratio
    const outputWidth = aspectRatio === 1 ? 512 : 1280;
    const outputHeight = Math.round(outputWidth / aspectRatio);
    
    canvas.width = outputWidth;
    canvas.height = outputHeight;

    // Calculate the source rectangle from the positioned/scaled image
    const containerRect = container.getBoundingClientRect();
    const scaleRatio = imageSize.width / (imageRef.current.width * scale);
    
    const sourceX = -position.x * scaleRatio;
    const sourceY = -position.y * scaleRatio;
    const sourceWidth = containerRect.width * scaleRatio;
    const sourceHeight = containerRect.height * scaleRatio;

    // Draw the cropped portion
    ctx.drawImage(
      imageRef.current,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      outputWidth,
      outputHeight
    );

    // Convert to blob
    canvas.toBlob(
      (blob) => {
        if (blob) {
          onCropComplete(blob);
          onOpenChange(false);
        }
      },
      'image/jpeg',
      0.9
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Crop {aspectRatio === 1 ? 'Avatar' : 'Banner'} Image</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div
            ref={containerRef}
            className="relative w-full bg-muted rounded-lg overflow-hidden cursor-move"
            style={{ 
              height: '400px',
              aspectRatio: aspectRatio.toString()
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <img
              ref={imageRef}
              src={imageUrl}
              alt="Crop preview"
              className="absolute select-none"
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                transformOrigin: '0 0',
                pointerEvents: 'none'
              }}
              draggable={false}
            />
            
            {/* Guide overlay */}
            <div className="absolute inset-0 pointer-events-none border-2 border-primary/50">
              <div className="absolute top-1/2 left-0 right-0 h-px bg-primary/30" />
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-primary/30" />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <ZoomOut className="h-4 w-4 text-muted-foreground" />
            <Slider
              value={[scale]}
              onValueChange={(values) => setScale(values[0])}
              min={0.5}
              max={3}
              step={0.1}
              className="flex-1"
            />
            <ZoomIn className="h-4 w-4 text-muted-foreground" />
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Move className="h-4 w-4" />
            <span>Drag to reposition • Use slider to zoom</span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCrop}>
            Apply Crop
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
