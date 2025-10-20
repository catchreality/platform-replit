import { useEffect, useRef, useState } from 'react';
import { Room, LocalTrack, Track, createLocalVideoTrack, createLocalAudioTrack } from 'livekit-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Video, VideoOff, Mic, MicOff, Users, Square } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface LiveStreamBroadcasterProps {
  roomName: string;
  token: string;
  wsUrl: string;
  onStreamEnd?: () => void;
}

export default function LiveStreamBroadcaster({ 
  roomName, 
  token, 
  wsUrl, 
  onStreamEnd 
}: LiveStreamBroadcasterProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [viewerCount, setViewerCount] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    let localRoom: Room | null = null;

    const startBroadcast = async () => {
      try {
        const newRoom = new Room();
        localRoom = newRoom;
        
        // Get user media first
        const videoTrack = await createLocalVideoTrack({
          resolution: { width: 1280, height: 720 },
          facingMode: 'user',
        });

        const audioTrack = await createLocalAudioTrack({
          echoCancellation: true,
          noiseSuppression: true,
        });

        // Attach video to local preview immediately
        if (videoRef.current && mounted) {
          videoTrack.attach(videoRef.current);
        }

        // Set up event listeners
        newRoom.on('connected', async () => {
          console.log('Connected to room as broadcaster');
          if (!mounted) return;
          
          setIsConnected(true);
          setIsStreaming(true);
          
          try {
            // Publish tracks after connection is established
            await newRoom.localParticipant.publishTrack(videoTrack);
            await newRoom.localParticipant.publishTrack(audioTrack);
            
            console.log('Tracks published successfully');
            
            toast({
              title: "Live stream started",
              description: `Broadcasting to room: ${roomName}`,
            });
          } catch (publishError) {
            console.error('Failed to publish tracks:', publishError);
            toast({
              title: "Failed to publish stream",
              description: "Could not start broadcasting",
              variant: "destructive"
            });
          }
        });

        newRoom.on('participantConnected', (participant) => {
          console.log('Viewer joined:', participant.identity);
          if (mounted) {
            setViewerCount(prev => prev + 1);
          }
        });

        newRoom.on('participantDisconnected', (participant) => {
          console.log('Viewer left:', participant.identity);
          if (mounted) {
            setViewerCount(prev => Math.max(0, prev - 1));
          }
        });

        newRoom.on('disconnected', () => {
          console.log('Disconnected from room');
          if (mounted) {
            setIsConnected(false);
            setIsStreaming(false);
            onStreamEnd?.();
          }
        });

        // Connect to the room
        await newRoom.connect(wsUrl, token);
        
        if (mounted) {
          setRoom(newRoom);
          // Set initial viewer count
          setViewerCount(newRoom.remoteParticipants.size);
        }

      } catch (error) {
        console.error('Failed to start broadcast:', error);
        if (mounted) {
          toast({
            title: "Broadcast failed",
            description: "Failed to start the live stream",
            variant: "destructive"
          });
        }
      }
    };

    startBroadcast();

    return () => {
      mounted = false;
      if (localRoom) {
        console.log('Cleaning up room connection');
        localRoom.disconnect();
      }
    };
  }, [roomName, token, wsUrl]);

  const toggleVideo = async () => {
    if (!room) return;

    const videoTrack = room.localParticipant.getTrackPublication(Track.Source.Camera)?.track;
    if (videoTrack) {
      if (isVideoEnabled) {
        await videoTrack.mute();
      } else {
        await videoTrack.unmute();
      }
      setIsVideoEnabled(!isVideoEnabled);
    }
  };

  const toggleAudio = async () => {
    if (!room) return;

    const audioTrack = room.localParticipant.getTrackPublication(Track.Source.Microphone)?.track;
    if (audioTrack) {
      if (isAudioEnabled) {
        await audioTrack.mute();
      } else {
        await audioTrack.unmute();
      }
      setIsAudioEnabled(!isAudioEnabled);
    }
  };

  const endStream = () => {
    if (room) {
      room.disconnect();
    }
    onStreamEnd?.();
  };

  return (
    <Card className="w-full max-w-4xl mx-auto glass-card">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Live Stream Broadcasting</span>
          <div className="flex items-center space-x-2">
            <Badge variant={isStreaming ? "default" : "secondary"} className="bg-red-500/90 text-white">
              {isStreaming ? "LIVE" : "OFFLINE"}
            </Badge>
            <Badge variant="secondary" className="bg-secondary/50">
              <Users className="h-3 w-3 mr-1" />
              {viewerCount} viewers
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Video Preview */}
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full aspect-video bg-black rounded-lg"
            style={{ maxHeight: '60vh' }}
          />
          
          {!isVideoEnabled && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center rounded-lg">
              <VideoOff className="h-12 w-12 text-white/60" />
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center space-x-4">
          <Button
            variant={isVideoEnabled ? "default" : "secondary"}
            size="lg"
            onClick={toggleVideo}
            className={isVideoEnabled ? "bg-primary" : "bg-red-500"}
          >
            {isVideoEnabled ? <Video className="h-5 w-5 mr-2" /> : <VideoOff className="h-5 w-5 mr-2" />}
            {isVideoEnabled ? 'Video On' : 'Video Off'}
          </Button>

          <Button
            variant={isAudioEnabled ? "default" : "secondary"}
            size="lg"
            onClick={toggleAudio}
            className={isAudioEnabled ? "bg-primary" : "bg-red-500"}
          >
            {isAudioEnabled ? <Mic className="h-5 w-5 mr-2" /> : <MicOff className="h-5 w-5 mr-2" />}
            {isAudioEnabled ? 'Audio On' : 'Audio Off'}
          </Button>

          <Button
            variant="destructive"
            size="lg"
            onClick={endStream}
            className="bg-red-600 hover:bg-red-700"
          >
            <Square className="h-5 w-5 mr-2" />
            End Stream
          </Button>
        </div>

        {/* Stream Info */}
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Room: <span className="font-mono">{roomName}</span>
          </p>
          {isStreaming && (
            <p className="text-sm text-green-500 font-medium mt-1">
              ● Broadcasting live to {viewerCount} {viewerCount === 1 ? 'viewer' : 'viewers'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}