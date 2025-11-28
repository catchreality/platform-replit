import { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ZoomIn, ZoomOut, Move, Maximize2, RotateCw } from 'lucide-react';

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
  const [scaleX, setScaleX] = useState(1);
  const [scaleY, setScaleY] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [keepAspectRatio, setKeepAspectRatio] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (open && imageUrl) {
      // Reset all states when dialog opens
      setScale(1);
      setScaleX(1);
      setScaleY(1);
      setRotation(0);
      setKeepAspectRatio(false);
      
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

  const handleScaleXChange = (value: number) => {
    if (keepAspectRatio) {
      setScaleX(value);
      setScaleY(value);
    } else {
      setScaleX(value);
    }
  };

  const handleScaleYChange = (value: number) => {
    if (keepAspectRatio) {
      setScaleX(value);
      setScaleY(value);
    } else {
      setScaleY(value);
    }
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

    // Get container dimensions
    const containerRect = container.getBoundingClientRect();
    const containerWidth = containerRect.width;
    const containerHeight = containerRect.height;
    
    // Get the displayed size of the image element
    const displayedWidth = imageSize.width * scale * scaleX;
    const displayedHeight = imageSize.height * scale * scaleY;
    
    // For circular crops (avatars), use the 400px circle dimensions
    let cropSize = aspectRatio === 1 ? 400 : Math.min(containerWidth, containerHeight);
    
    // Calculate where the crop area is within the container
    const cropLeft = (containerWidth - cropSize) / 2;
    const cropTop = (containerHeight - cropSize) / 2;
    
    console.log('Container dimensions:', containerWidth, containerHeight);
    console.log('Crop area:', { cropSize, cropLeft, cropTop });
    console.log('Image position:', position);
    console.log('Image size (original):', imageSize);
    console.log('Image size (displayed):', { displayedWidth, displayedHeight });
    console.log('Scale factors:', { scale, scaleX, scaleY });
    
    // The image element's top-left corner is at position.x, position.y in the container
    // We need to find which part of the SOURCE image is visible within the crop area
    
    // Offset from the image's displayed position to the crop area
    const offsetX = cropLeft - position.x;  // pixels into the displayed image
    const offsetY = cropTop - position.y;
    
    console.log('Offset into displayed image:', { offsetX, offsetY });
    
    // Convert displayed image coordinates to source image coordinates
    const sourceX = (offsetX / displayedWidth) * imageSize.width;
    const sourceY = (offsetY / displayedHeight) * imageSize.height;
    const sourceWidth = (cropSize / displayedWidth) * imageSize.width;
    const sourceHeight = (cropSize / displayedHeight) * imageSize.height;
    
    console.log('Source crop coordinates:', { sourceX, sourceY, sourceWidth, sourceHeight });
    console.log('Output dimensions:', { outputWidth, outputHeight });

    // Save context state
    ctx.save();
    
    // Apply rotation if any
    if (rotation !== 0) {
      ctx.translate(outputWidth / 2, outputHeight / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-outputWidth / 2, -outputHeight / 2);
    }

    // Draw the cropped portion to fill the output canvas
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

    // Restore context state
    ctx.restore();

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
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Crop {aspectRatio === 1 ? 'Avatar' : 'Banner'} Image</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 overflow-y-auto flex-1 px-1">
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
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale * scaleX}, ${scale * scaleY}) rotate(${rotation}deg)`,
                transformOrigin: '0 0',
                pointerEvents: 'none'
              }}
              draggable={false}
            />
            
            {/* Guide overlay */}
            {aspectRatio === 1 ? (
              // Circular overlay for avatar cropping
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div 
                    className="rounded-full border-2 border-primary"
                    style={{
                      width: '400px',
                      height: '400px',
                      boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)'
                    }}
                  />
                </div>
              </div>
            ) : (
              // Rectangular guide for banner cropping
              <div className="absolute inset-0 pointer-events-none border-2 border-primary/50">
                <div className="absolute top-1/2 left-0 right-0 h-px bg-primary/30" />
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-primary/30" />
              </div>
            )}
          </div>

          <div className="space-y-4">
            {/* Zoom control */}
            <div className="space-y-2">
              <Label className="text-sm">Zoom</Label>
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
                <span className="text-sm text-muted-foreground w-12">{scale.toFixed(1)}x</span>
              </div>
            </div>

            {/* Keep aspect ratio toggle */}
            <div className="flex items-center justify-between">
              <Label htmlFor="aspect-ratio" className="text-sm">Keep Aspect Ratio</Label>
              <Switch
                id="aspect-ratio"
                checked={keepAspectRatio}
                onCheckedChange={setKeepAspectRatio}
              />
            </div>

            {/* Width scale control */}
            <div className="space-y-2">
              <Label className="text-sm flex items-center gap-2">
                <Maximize2 className="h-4 w-4" />
                Width Scale
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={[scaleX]}
                  onValueChange={(values) => handleScaleXChange(values[0])}
                  min={0.5}
                  max={2}
                  step={0.05}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground w-12">{scaleX.toFixed(2)}x</span>
              </div>
            </div>

            {/* Height scale control */}
            <div className="space-y-2">
              <Label className="text-sm flex items-center gap-2">
                <Maximize2 className="h-4 w-4 rotate-90" />
                Height Scale
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={[scaleY]}
                  onValueChange={(values) => handleScaleYChange(values[0])}
                  min={0.5}
                  max={2}
                  step={0.05}
                  className="flex-1"
                  disabled={keepAspectRatio}
                />
                <span className="text-sm text-muted-foreground w-12">{scaleY.toFixed(2)}x</span>
              </div>
            </div>

            {/* Rotation control */}
            <div className="space-y-2">
              <Label className="text-sm flex items-center gap-2">
                <RotateCw className="h-4 w-4" />
                Rotation
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={[rotation]}
                  onValueChange={(values) => setRotation(values[0])}
                  min={-180}
                  max={180}
                  step={5}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground w-12">{rotation}°</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground border-t pt-4">
            <Move className="h-4 w-4" />
            <span>Drag image to reposition • Adjust sliders to resize and distort</span>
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
