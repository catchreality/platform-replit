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
          
          // For circular crops, calculate to fit the image nicely in the crop area
          const cropSize = aspectRatio === 1 ? 400 : Math.min(containerWidth, containerHeight);
          
          // Calculate initial scale to fit image in crop area (with some margin)
          const scaleToFit = Math.min(cropSize / img.width, cropSize / img.height) * 0.9;
          const initialScale = Math.max(0.5, Math.min(1, scaleToFit));
          
          setScale(initialScale);
          
          // Center the scaled image in the crop circle
          const scaledWidth = img.width * initialScale;
          const scaledHeight = img.height * initialScale;
          const cropCenterX = containerWidth / 2;
          const cropCenterY = containerHeight / 2;
          
          setPosition({
            x: cropCenterX - scaledWidth / 2,
            y: cropCenterY - scaledHeight / 2
          });
        }
      };
    }
  }, [open, imageUrl, aspectRatio]);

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

    // Get the actual rendered dimensions and positions
    const containerRect = container.getBoundingClientRect();
    const imageElement = imageRef.current;
    
    // The image is positioned and scaled using CSS transforms
    // We need to determine what part of the SOURCE image is visible in the crop circle
    
    // For circular crops (avatars), the crop circle is 400x400 centered in the container
    const cropSize = aspectRatio === 1 ? 400 : Math.min(containerRect.width, containerRect.height);
    const cropLeft = (containerRect.width - cropSize) / 2;
    const cropTop = (containerRect.height - cropSize) / 2;
    
    // Calculate the transform that's applied to the image
    // transform: translate(x, y) scale(sx, sy) with transform-origin: 0 0
    const totalScale = scale * scaleX;
    const totalScaleY = scale * scaleY;
    
    console.log('Transform applied:', { position, scale, scaleX, scaleY, rotation });
    console.log('Crop circle:', { cropSize, cropLeft, cropTop });
    console.log('Container dimensions:', { 
      width: containerRect.width, 
      height: containerRect.height,
      top: containerRect.top,
      left: containerRect.left
    });
    console.log('Original image size:', imageSize);
    console.log('Image element natural size:', {
      naturalWidth: imageElement.naturalWidth,
      naturalHeight: imageElement.naturalHeight,
      clientWidth: imageElement.clientWidth,
      clientHeight: imageElement.clientHeight
    });
    
    // The displayed size of the image after CSS transform
    const displayedWidth = imageElement.naturalWidth * totalScale;
    const displayedHeight = imageElement.naturalHeight * totalScaleY;
    console.log('Displayed image size:', { displayedWidth, displayedHeight });
    
    // Find source coordinates for the crop area
    // The crop circle is at (cropLeft, cropTop) in container coordinates
    // The image's top-left is at (position.x, position.y) in container coordinates
    // So the crop starts at (cropLeft - position.x, cropTop - position.y) pixels into the displayed image
    const displayOffsetX = cropLeft - position.x;
    const displayOffsetY = cropTop - position.y;
    console.log('Display offset into image:', { displayOffsetX, displayOffsetY });
    
    // Convert from displayed pixels to source pixels
    const sourceX = displayOffsetX / totalScale;
    const sourceY = displayOffsetY / totalScaleY;
    const sourceWidth = cropSize / totalScale;
    const sourceHeight = cropSize / totalScaleY;
    
    console.log('Calculated source region:', { sourceX, sourceY, sourceWidth, sourceHeight });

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
      imageElement,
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
            className="relative bg-muted rounded-lg overflow-hidden cursor-move mx-auto"
            style={{ 
              width: aspectRatio === 1 ? '600px' : '100%',
              height: '600px',
              maxWidth: '100%'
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
              // Circular overlay for avatar cropping - 400px circle in 600px container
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
