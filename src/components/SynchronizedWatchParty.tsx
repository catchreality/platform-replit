import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Users, Play, Pause, SkipForward, SkipBack, UserPlus, Volume2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

// Daily.co WebRTC types
declare global {
  interface Window {
    DailyIframe: any;
  }
}

interface SynchronizedWatchPartyProps {
  partyId: string;
  videoUrl: string;
  isHost: boolean;
  participants: any[];
  roomUrl: string;
  onInvite: () => void;
}

interface PlaybackEvent {
  type: 'play' | 'pause' | 'seek' | 'ended';
  currentTime: number;
  timestamp: number;
  hostId: string;
}

const SynchronizedWatchParty: React.FC<SynchronizedWatchPartyProps> = ({
  partyId,
  videoUrl,
  isHost,
  participants,
  roomUrl,
  onInvite
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(50);
  const [isConnecting, setIsConnecting] = useState(true);
  const [dailyCallObject, setDailyCallObject] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

  // Get current user
  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
    };
    getUser();
  }, []);

  // Initialize Daily.co connection
  useEffect(() => {
    const initializeDaily = async () => {
      try {
        // Load Daily.co SDK dynamically
        if (!window.DailyIframe) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/@daily-co/daily-js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }

        // Create Daily call object
        const callObject = window.DailyIframe.createCallObject({
          url: roomUrl,
        });

        // Set up event listeners
        callObject
          .on('joined-meeting', () => {
            console.log('Joined Daily meeting');
            setIsConnecting(false);
            
            // Request initial sync for late joiners
            if (!isHost) {
              callObject.sendAppMessage({ type: 'request-sync' }, '*');
            }
          })
          .on('left-meeting', () => {
            console.log('Left Daily meeting');
            setIsConnecting(true);
          })
          .on('app-message', handleDailyMessage)
          .on('error', (error: any) => {
            console.error('Daily error:', error);
            toast({
              title: "Connection Error",
              description: "Failed to connect to video chat",
              variant: "destructive"
            });
          });

        // Join the meeting
        await callObject.join();
        setDailyCallObject(callObject);

      } catch (error) {
        console.error('Failed to initialize Daily:', error);
        setIsConnecting(false);
        toast({
          title: "Connection Failed",
          description: "Could not connect to the watch party room",
          variant: "destructive"
        });
      }
    };

    if (roomUrl && user) {
      initializeDaily();
    }

    return () => {
      if (dailyCallObject) {
        dailyCallObject.leave();
        dailyCallObject.destroy();
      }
    };
  }, [roomUrl, user, isHost]);

  // Handle Daily.co app messages
  const handleDailyMessage = useCallback((event: any) => {
    const { data, fromId } = event;
    
    if (!data || fromId === user?.id) return; // Ignore own messages

    switch (data.type) {
      case 'play':
        handleRemotePlay(data);
        break;
      case 'pause':
        handleRemotePause(data);
        break;
      case 'seek':
        handleRemoteSeek(data);
        break;
      case 'sync-state':
        if (!isHost) {
          handleSyncState(data);
        }
        break;
      case 'request-sync':
        if (isHost && videoRef.current) {
          // Send current state to requesting participant
          sendPlaybackEvent({
            type: 'sync-state',
            currentTime: videoRef.current.currentTime,
            isPlaying,
            timestamp: Date.now(),
            hostId: user?.id
          });
        }
        break;
    }
  }, [isHost, user, isPlaying]);

  // Send playback events to all participants
  const sendPlaybackEvent = useCallback((event: any) => {
    if (dailyCallObject && user) {
      dailyCallObject.sendAppMessage({
        ...event,
        hostId: user.id
      }, '*');
    }
  }, [dailyCallObject, user]);

  // Remote event handlers for participants
  const handleRemotePlay = useCallback(async (data: PlaybackEvent) => {
    if (isHost || !videoRef.current) return;
    
    try {
      // Sync time if there's a significant difference
      const timeDiff = Math.abs(videoRef.current.currentTime - data.currentTime);
      if (timeDiff > 1) {
        videoRef.current.currentTime = data.currentTime;
      }
      
      if (videoRef.current.paused) {
        await videoRef.current.play();
      }
      setIsPlaying(true);
      setCurrentTime(data.currentTime);
    } catch (error) {
      console.error('Error playing video:', error);
    }
  }, [isHost]);

  const handleRemotePause = useCallback((data: PlaybackEvent) => {
    if (isHost || !videoRef.current) return;
    
    videoRef.current.pause();
    videoRef.current.currentTime = data.currentTime;
    setIsPlaying(false);
    setCurrentTime(data.currentTime);
  }, [isHost]);

  const handleRemoteSeek = useCallback((data: PlaybackEvent) => {
    if (isHost || !videoRef.current) return;
    
    videoRef.current.currentTime = data.currentTime;
    setCurrentTime(data.currentTime);
    
    // Maintain play state
    if (data.type === 'seek' && isPlaying && videoRef.current.paused) {
      videoRef.current.play();
    }
  }, [isHost, isPlaying]);

  const handleSyncState = useCallback(async (data: any) => {
    if (isHost || !videoRef.current) return;
    
    try {
      videoRef.current.currentTime = data.currentTime;
      setCurrentTime(data.currentTime);
      
      if (data.isPlaying && videoRef.current.paused) {
        await videoRef.current.play();
      } else if (!data.isPlaying && !videoRef.current.paused) {
        videoRef.current.pause();
      }
      
      setIsPlaying(data.isPlaying);
    } catch (error) {
      console.error('Error syncing state:', error);
    }
  }, [isHost]);

  // Host control handlers
  const handlePlay = useCallback(async () => {
    if (!isHost || !videoRef.current) return;
    
    try {
      await videoRef.current.play();
      const time = videoRef.current.currentTime;
      setIsPlaying(true);
      
      sendPlaybackEvent({
        type: 'play',
        currentTime: time,
        timestamp: Date.now()
      });
    } catch (error) {
      console.error('Error playing video:', error);
    }
  }, [isHost, sendPlaybackEvent]);

  const handlePause = useCallback(() => {
    if (!isHost || !videoRef.current) return;
    
    videoRef.current.pause();
    const time = videoRef.current.currentTime;
    setIsPlaying(false);
    
    sendPlaybackEvent({
      type: 'pause',
      currentTime: time,
      timestamp: Date.now()
    });
  }, [isHost, sendPlaybackEvent]);

  const handleSeek = useCallback((newTime: number) => {
    if (!isHost || !videoRef.current) return;
    
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
    
    sendPlaybackEvent({
      type: 'seek',
      currentTime: newTime,
      timestamp: Date.now()
    });
  }, [isHost, sendPlaybackEvent]);

  const skip = useCallback((seconds: number) => {
    if (!isHost || !videoRef.current) return;
    
    const newTime = Math.max(0, Math.min(duration, currentTime + seconds));
    handleSeek(newTime);
  }, [isHost, currentTime, duration, handleSeek]);

  // Video event handlers
  const handleVideoPlay = useCallback(() => {
    if (isHost) {
      handlePlay();
    }
  }, [isHost, handlePlay]);

  const handleVideoPause = useCallback(() => {
    if (isHost) {
      handlePause();
    }
  }, [isHost, handlePause]);

  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current) {
      const time = videoRef.current.currentTime;
      setCurrentTime(time);
      
      // Host periodically syncs state (every 5 seconds)
      if (isHost && Math.floor(time) % 5 === 0) {
        sendPlaybackEvent({
          type: 'sync-state',
          currentTime: time,
          isPlaying: !videoRef.current.paused,
          timestamp: Date.now()
        });
      }
    }
  }, [isHost, sendPlaybackEvent]);

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (isConnecting) {
    return (
      <Card className="glass-card border-primary/20 p-8 text-center">
        <div className="space-y-4">
          <Loader2 className="h-8 w-8 mx-auto animate-spin text-primary" />
          <div>
            <h3 className="font-semibold">Connecting to Watch Party</h3>
            <p className="text-sm text-muted-foreground">
              Setting up synchronized video playback...
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="glass-card border-primary/20 p-4 space-y-4">
      {/* Connection Status */}
      <div className="flex items-center justify-between">
        <Badge variant="secondary" className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span>Synchronized</span>
        </Badge>
        
        <Badge variant="outline" className="flex items-center space-x-1">
          <Users className="h-3 w-3" />
          <span>{participants.length} viewers</span>
        </Badge>
      </div>

      {/* Video Player */}
      <div className="relative rounded-lg overflow-hidden bg-black">
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full aspect-video"
          onLoadedMetadata={() => {
            if (videoRef.current) {
              setDuration(videoRef.current.duration);
            }
          }}
          onTimeUpdate={handleTimeUpdate}
          onPlay={handleVideoPlay}
          onPause={handleVideoPause}
          controls={isHost}
        />
        
        {!isHost && (
          <div className="absolute inset-0 bg-transparent cursor-not-allowed" />
        )}
      </div>

      {/* Controls */}
      <div className="space-y-3">
        {/* Progress Bar */}
        <div className="space-y-2">
          <Slider
            value={[currentTime]}
            max={duration}
            step={1}
            className="w-full"
            onValueChange={([value]) => isHost && handleSeek(value)}
            disabled={!isHost}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {isHost && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => skip(-10)}
                >
                  <SkipBack className="h-4 w-4" />
                </Button>
                
                <Button
                  size="sm"
                  onClick={() => {
                    if (videoRef.current) {
                      if (isPlaying) {
                        handlePause();
                      } else {
                        handlePlay();
                      }
                    }
                  }}
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => skip(10)}
                >
                  <SkipForward className="h-4 w-4" />
                </Button>
              </>
            )}
            
            <div className="flex items-center space-x-2">
              <Volume2 className="h-4 w-4" />
              <Slider
                value={[volume]}
                max={100}
                step={1}
                className="w-20"
                onValueChange={([value]) => {
                  setVolume(value);
                  if (videoRef.current) {
                    videoRef.current.volume = value / 100;
                  }
                }}
              />
            </div>
          </div>

          {/* Invite Button */}
          {isHost && (
            <Button
              size="sm"
              variant="outline"
              onClick={onInvite}
            >
              <UserPlus className="h-4 w-4 mr-1" />
              Invite
            </Button>
          )}
        </div>

        {/* Status Messages */}
        <div className="text-center text-sm">
          {isHost ? (
            <div className="text-primary font-medium">
              🎬 You're hosting this watch party
            </div>
          ) : (
            <div className="text-muted-foreground">
              🎬 Host is controlling the video • Stay synchronized with other viewers
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default SynchronizedWatchParty;