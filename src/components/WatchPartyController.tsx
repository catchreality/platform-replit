import React, { useState, useEffect, useRef } from 'react';
import { Users, Play, Pause, SkipForward, SkipBack, UserPlus, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

interface WatchPartyControllerProps {
  partyId: string;
  videoUrl: string;
  isHost: boolean;
  participants: any[];
  onInvite: () => void;
}

const WatchPartyController: React.FC<WatchPartyControllerProps> = ({
  partyId,
  videoUrl,
  isHost,
  participants,
  onInvite
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(50);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

  // Subscribe to real-time updates from party state
  useEffect(() => {
    if (!partyId) return;

    const channel = supabase
      .channel(`watch-party-${partyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'watch_party_state',
          filter: `party_id=eq.${partyId}`
        },
        async (payload) => {
          if (payload.new && !isHost) {
            const newData = payload.new as any;
            const { playback_time, is_playing } = newData;
            
            if (videoRef.current) {
              const timeDifference = Math.abs(videoRef.current.currentTime - playback_time);
              
              // Only sync if there's a significant difference (>1 second)
              if (timeDifference > 1) {
                videoRef.current.currentTime = playback_time;
              }
              
              if (is_playing && videoRef.current.paused) {
                await videoRef.current.play();
              } else if (!is_playing && !videoRef.current.paused) {
                videoRef.current.pause();
              }
              
              setIsPlaying(is_playing);
              setCurrentTime(playback_time);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [partyId, isHost]);

  // Update party state (host only)
  const updatePartyState = async (newTime: number, playing: boolean) => {
    if (!isHost) return;

    try {
      const { error } = await supabase
        .from('watch_party_state')
        .upsert({
          party_id: partyId,
          playback_time: newTime,
          is_playing: playing,
          updated_by: (await supabase.auth.getUser()).data.user?.id
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error updating party state:', error);
    }
  };

  // Video event handlers
  const handlePlay = async () => {
    if (!isHost) return;
    
    const time = videoRef.current?.currentTime || 0;
    setIsPlaying(true);
    await updatePartyState(time, true);
  };

  const handlePause = async () => {
    if (!isHost) return;
    
    const time = videoRef.current?.currentTime || 0;
    setIsPlaying(false);
    await updatePartyState(time, false);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && isHost) {
      const time = videoRef.current.currentTime;
      setCurrentTime(time);
      
      // Update party state every 2 seconds to avoid too many updates
      const shouldUpdate = Math.floor(time) % 2 === 0;
      if (shouldUpdate) {
        updatePartyState(time, !videoRef.current.paused);
      }
    }
  };

  const handleSeek = async (newTime: number) => {
    if (!isHost || !videoRef.current) return;
    
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
    await updatePartyState(newTime, !videoRef.current.paused);
  };

  const skip = async (seconds: number) => {
    if (!isHost || !videoRef.current) return;
    
    const newTime = Math.max(0, Math.min(duration, currentTime + seconds));
    await handleSeek(newTime);
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="glass-card border-primary/20 p-4 space-y-4">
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
          onPlay={handlePlay}
          onPause={handlePause}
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
                        videoRef.current.pause();
                      } else {
                        videoRef.current.play();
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

          {/* Participants and Invite */}
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="flex items-center space-x-1">
              <Users className="h-3 w-3" />
              <span>{participants.length}</span>
            </Badge>
            
            {isHost && (
              <Button
                size="sm"
                variant="outline"
                onClick={onInvite}
              >
                <UserPlus className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Host Indicator */}
        {!isHost && (
          <div className="text-center text-sm text-muted-foreground">
            🎬 Host is controlling the video
          </div>
        )}
      </div>
    </Card>
  );
};

export default WatchPartyController;