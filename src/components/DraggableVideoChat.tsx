import React, { useState, useRef, useEffect } from 'react';
import { X, Move, Minimize2, Maximize2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import WatchPartyManager from './WatchPartyManager';
import SynchronizedWatchParty from './SynchronizedWatchParty';

interface DraggableVideoChatProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPost?: any;
}

const DraggableVideoChat: React.FC<DraggableVideoChatProps> = ({ isOpen, onClose, selectedPost }) => {
  const [position, setPosition] = useState({ x: 50, y: 50 });
  const [size, setSize] = useState({ width: 400, height: 300 });
  const [isDragging, setIsDragging] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      
      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y,
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!chatRef.current) return;
    
    const rect = chatRef.current.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    setIsDragging(true);
  };

  if (!isOpen) return null;

  return (
    <div
      ref={chatRef}
      className="fixed z-50 select-none"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: isMinimized ? '200px' : `${size.width}px`,
        height: isMinimized ? '50px' : `${size.height}px`,
      }}
    >
      <Card className="glass-card border-primary/20 shadow-2xl h-full flex flex-col">
        {/* Header */}
        <div
          className="flex items-center justify-between p-3 border-b border-border/50 cursor-move bg-gradient-to-r from-primary/10 to-secondary/10"
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center space-x-2">
            <Users className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold">Watch Party</span>
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          </div>
          
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 hover:bg-background/20"
              onClick={() => setIsMinimized(!isMinimized)}
            >
              {isMinimized ? (
                <Maximize2 className="h-3 w-3" />
              ) : (
                <Minimize2 className="h-3 w-3" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 hover:bg-destructive/20 text-destructive"
              onClick={onClose}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Content */}
        {!isMinimized && (
          <div className="flex-1 relative overflow-hidden rounded-b-2xl">
            {selectedPost ? (
              <WatchPartyManager 
                selectedPost={selectedPost} 
                onClose={onClose}
                roomUrl="https://ds100.daily.co/wc"
              />
            ) : (
              <>
                <iframe
                  src="https://ds100.daily.co/wc"
                  className="w-full h-full border-0"
                  allow="camera; microphone; fullscreen; speaker; display-capture"
                  title="Watch Party Video Chat"
                />
                
                {/* Overlay with chat info */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent p-3">
                  <div className="flex items-center justify-between text-white text-xs">
                    <span>Video Chat Active</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-1 h-1 bg-green-400 rounded-full animate-pulse" />
                      <span>Connected</span>
                    </div>
                  </div>
                </div>
              </>
            )}
            
            {/* Resize handle */}
            <div
              className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize opacity-50 hover:opacity-100 transition-opacity"
              onMouseDown={(e) => {
                e.preventDefault();
                const startX = e.clientX;
                const startY = e.clientY;
                const startWidth = size.width;
                const startHeight = size.height;
                
                const handleResize = (e: MouseEvent) => {
                  const newWidth = Math.max(300, startWidth + (e.clientX - startX));
                  const newHeight = Math.max(200, startHeight + (e.clientY - startY));
                  setSize({ width: newWidth, height: newHeight });
                };
                
                const handleMouseUp = () => {
                  document.removeEventListener('mousemove', handleResize);
                  document.removeEventListener('mouseup', handleMouseUp);
                };
                
                document.addEventListener('mousemove', handleResize);
                document.addEventListener('mouseup', handleMouseUp);
              }}
            >
              <div className="w-full h-full flex items-end justify-end">
                <div className="w-2 h-2 border-r border-b border-border opacity-50" />
              </div>
            </div>
          </div>
        )}
        
        {isMinimized && (
          <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>Chat minimized</span>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default DraggableVideoChat;