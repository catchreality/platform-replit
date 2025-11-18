import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ThreeJSRoom } from './ThreeJSRoom';
import { Button } from './ui/button';
import { useState } from 'react';
import { Eye, Maximize2 } from 'lucide-react';

interface Model3DViewerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  modelUrl: string;
  title: string;
}

export default function Model3DViewerDialog({
  isOpen,
  onClose,
  modelUrl,
  title,
}: Model3DViewerDialogProps) {
  const [firstPersonMode, setFirstPersonMode] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>{title || '3D Model Viewer'}</DialogTitle>
            <div className="flex gap-2">
              <Button
                variant={firstPersonMode ? "default" : "outline"}
                size="sm"
                onClick={() => setFirstPersonMode(!firstPersonMode)}
              >
                {firstPersonMode ? (
                  <>
                    <Eye className="w-4 h-4 mr-2" />
                    First-Person
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4 mr-2" />
                    Orbit View
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogHeader>
        {modelUrl ? (
          <div className="h-[600px]">
            <ThreeJSRoom modelUrls={[modelUrl]} firstPersonMode={firstPersonMode} />
          </div>
        ) : (
          <div className="h-[600px] flex items-center justify-center bg-muted rounded-lg">
            <p className="text-muted-foreground">No 3D model available</p>
          </div>
        )}
        <p className="text-sm text-muted-foreground text-center">
          {firstPersonMode 
            ? "Click to enter • WASD/Arrows to move • Space/Shift for up/down • ESC to exit"
            : "Click and drag to rotate • Scroll to zoom • Right-click to pan"
          }
        </p>
      </DialogContent>
    </Dialog>
  );
}