import React, { useState, useRef, useEffect } from 'react';
import { X, Move, Minimize2, Maximize2, Users, ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import WatchPartyManager from './WatchPartyManager';
import { useIsMobile } from '@/hooks/use-mobile';
import { useWatchParty } from '@/contexts/WatchPartyContext';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface DraggableVideoChatProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPost?: any;
}

const DraggableVideoChat: React.FC<DraggableVideoChatProps> = ({ isOpen, onClose, selectedPost }) => {
  const isMobile = useIsMobile();
  const { isMinimized, setIsMinimized } = useWatchParty();
  const [position, setPosition] = useState({ x: 50, y: 50 });
  const [size, setSize] = useState({ width: 400, height: 300 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isControlsCollapsed, setIsControlsCollapsed] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  // Initialize position and control state based on device
  useEffect(() => {
    if (isMobile) {
      // Start smaller on mobile to allow viewing video content below
      setPosition({ x: 10, y: 10 });
      setSize({ width: window.innerWidth - 20, height: 250 });
    }
  }, [isMobile]);

  // Always start with controls collapsed on mobile
  useEffect(() => {
    if (isMobile && isOpen) {
      setIsControlsCollapsed(true);
    }
  }, [isMobile, isOpen]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      
      const newX = e.clientX - dragOffset.x;
      const newY = e.clientY - dragOffset.y;
      
      // Keep within viewport bounds
      const maxX = window.innerWidth - size.width;
      const maxY = window.innerHeight - size.height;
      
      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length === 0) return;
      
      const touch = e.touches[0];
      const newX = touch.clientX - dragOffset.x;
      const newY = touch.clientY - dragOffset.y;
      
      // Keep within viewport bounds
      const maxX = window.innerWidth - size.width;
      const maxY = window.innerHeight - size.height;
      
      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    const handleTouchEnd = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
      document.addEventListener('touchend', handleTouchEnd);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, dragOffset, size]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!chatRef.current) return;
    
    const rect = chatRef.current.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    setIsDragging(true);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!chatRef.current || e.touches.length === 0) return;
    
    const touch = e.touches[0];
    const rect = chatRef.current.getBoundingClientRect();
    setDragOffset({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    });
    setIsDragging(true);
  };

  if (!isOpen) return null;

  return (
    <div
      ref={chatRef}
      className={`fixed select-none transition-all duration-300 pointer-events-auto ${
        isMinimized 
          ? 'z-[10005]' 
          : 'z-[10010]'
      }`}
      style={{
        left: !isMinimized ? `${position.x}px` : (isMobile ? '0' : 'auto'),
        top: !isMinimized ? `${position.y}px` : 'auto',
        bottom: isMinimized ? (isMobile ? '0px' : '20px') : 'auto',
        right: !isMobile && isMinimized ? '20px' : 'auto',
        width: isMinimized ? (isMobile ? '100%' : '280px') : `${size.width}px`,
        height: isMinimized ? '56px' : `${size.height}px`,
        maxHeight: isMobile && !isMinimized ? '80vh' : 'none',
      }}
    >
      <Card className={`glass-card border-primary/20 shadow-2xl h-full flex flex-col ${
        isMinimized ? 'rounded-full' : ''
      }`}>
        {/* Header - Collapsible on Mobile */}
        {!isMinimized && isMobile && (
          <Collapsible open={!isControlsCollapsed} onOpenChange={(open) => setIsControlsCollapsed(!open)}>
            <div className="relative">
              <CollapsibleContent>
                <div
                  className="flex items-center justify-between cursor-move bg-gradient-to-r from-primary/10 to-secondary/10 touch-none p-3 border-b border-border/50"
                  onMouseDown={handleMouseDown}
                  onTouchStart={handleTouchStart}
                >
                  <div className="flex items-center space-x-2 flex-1 min-w-0">
                    <Users className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-sm font-semibold truncate">Watch Party</span>
                    <Badge variant="secondary" className="bg-green-500/90 text-white text-[10px] px-1.5 py-0 h-4 shrink-0">
                      Live
                    </Badge>
                  </div>
                  
                  <div className="flex items-center space-x-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 hover:bg-background/20"
                      onClick={() => setIsMinimized(true)}
                      title="Minimize"
                    >
                      <Minimize2 className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 hover:bg-destructive/20 text-destructive"
                      onClick={onClose}
                      title="Close Watch Party"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CollapsibleContent>
              
              {/* Collapse/Expand Toggle Button */}
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-1 right-1 h-7 w-7 z-10 bg-primary/20 hover:bg-primary/30 backdrop-blur-sm border border-primary/30 shadow-lg"
                  title={isControlsCollapsed ? "Show controls" : "Hide controls"}
                >
                  {isControlsCollapsed ? (
                    <ChevronDown className="h-4 w-4 text-primary" />
                  ) : (
                    <ChevronUp className="h-4 w-4 text-primary" />
                  )}
                </Button>
              </CollapsibleTrigger>
            </div>
          </Collapsible>
        )}
        
        {/* Header - Non-collapsible on Desktop or when Minimized */}
        {(!isMobile || isMinimized) && (
          <div
            className={`flex items-center justify-between cursor-move bg-gradient-to-r from-primary/10 to-secondary/10 touch-none ${
              isMinimized 
                ? 'p-2 rounded-full' 
                : 'p-3 border-b border-border/50'
            }`}
            onMouseDown={!isMinimized ? handleMouseDown : undefined}
            onTouchStart={!isMinimized ? handleTouchStart : undefined}
          >
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              <Users className="h-4 w-4 text-primary shrink-0" />
              <span className="text-sm font-semibold truncate">Watch Party</span>
              <Badge variant="secondary" className="bg-green-500/90 text-white text-[10px] px-1.5 py-0 h-4 shrink-0">
                Live
              </Badge>
            </div>
            
            <div className="flex items-center space-x-1 shrink-0">
              {isMinimized && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 hover:bg-primary/20"
                  onClick={() => setIsMinimized(false)}
                  title="Restore Watch Party"
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
              )}
              {!isMinimized && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 hover:bg-background/20"
                  onClick={() => setIsMinimized(true)}
                  title="Minimize"
                >
                  <Minimize2 className="h-3 w-3" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 hover:bg-destructive/20 text-destructive"
                onClick={onClose}
                title="Close Watch Party"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}

        {/* Content */}
        {!isMinimized && (
          <div className="flex-1 relative overflow-hidden rounded-b-2xl">
            {selectedPost ? (
              <WatchPartyManager selectedPost={selectedPost} onClose={onClose} />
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
                onTouchStart={(e) => {
                  e.preventDefault();
                  if (e.touches.length === 0) return;
                  
                  const touch = e.touches[0];
                  const startX = touch.clientX;
                  const startY = touch.clientY;
                  const startWidth = size.width;
                  const startHeight = size.height;
                  
                  const handleResize = (e: TouchEvent) => {
                    if (e.touches.length === 0) return;
                    const touch = e.touches[0];
                    const newWidth = Math.max(300, startWidth + (touch.clientX - startX));
                    const newHeight = Math.max(200, startHeight + (touch.clientY - startY));
                    setSize({ width: newWidth, height: newHeight });
                  };
                  
                  const handleTouchEnd = () => {
                    document.removeEventListener('touchmove', handleResize);
                    document.removeEventListener('touchend', handleTouchEnd);
                  };
                  
                  document.addEventListener('touchmove', handleResize);
                  document.addEventListener('touchend', handleTouchEnd);
                }}
              >
                <div className="w-full h-full flex items-end justify-end">
                  <div className="w-2 h-2 border-r border-b border-border opacity-50" />
                </div>
              </div>
          </div>
        )}
        
      </Card>
    </div>
  );
};

export default DraggableVideoChat;