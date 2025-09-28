import { useEffect, useRef, useState } from 'react';
import { Room, RemoteParticipant, RemoteTrack, Track } from 'livekit-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Volume2, VolumeX } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface LiveStreamPlayerProps {
  roomName: string;
  token: string;
  wsUrl: string;
  onDisconnect?: () => void;
}

export default function LiveStreamPlayer({ roomName, token, wsUrl, onDisconnect }: LiveStreamPlayerProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<RemoteParticipant[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    const connectToRoom = async () => {
      try {
        const newRoom = new Room();
        
        // Set up event listeners
        newRoom.on('participantConnected', (participant: RemoteParticipant) => {
          console.log('Participant connected:', participant.identity);
          setParticipants(prev => [...prev, participant]);
          
          // Subscribe to participant's tracks
          participant.trackPublications.forEach((publication) => {
            if (publication.track) {
              handleTrackSubscribed(publication.track, participant);
            }
          });

          participant.on('trackSubscribed', (track) => {
            handleTrackSubscribed(track, participant);
          });
        });

        newRoom.on('participantDisconnected', (participant: RemoteParticipant) => {
          console.log('Participant disconnected:', participant.identity);
          setParticipants(prev => prev.filter(p => p.identity !== participant.identity));
        });

        newRoom.on('trackSubscribed', (track, publication, participant) => {
          handleTrackSubscribed(track, participant);
        });

        newRoom.on('trackUnsubscribed', (track, publication, participant) => {
          track.detach();
        });

        newRoom.on('disconnected', () => {
          console.log('Disconnected from room');
          setIsConnected(false);
          onDisconnect?.();
        });

        // Connect to the room
        await newRoom.connect(wsUrl, token);
        setRoom(newRoom);
        setIsConnected(true);

        toast({
          title: "Connected to live stream",
          description: `Joined room: ${roomName}`,
        });

        // Subscribe to existing participants
        newRoom.remoteParticipants.forEach((participant) => {
          setParticipants(prev => [...prev, participant]);
          participant.trackPublications.forEach((publication) => {
            if (publication.track) {
              handleTrackSubscribed(publication.track, participant);
            }
          });
        });

      } catch (error) {
        console.error('Failed to connect to room:', error);
        toast({
          title: "Connection failed",
          description: "Failed to connect to the live stream",
          variant: "destructive"
        });
      }
    };

    connectToRoom();

    return () => {
      if (room) {
        room.disconnect();
      }
    };
  }, [roomName, token, wsUrl]);

  const handleTrackSubscribed = (track: RemoteTrack, participant: RemoteParticipant) => {
    if (track.kind === Track.Kind.Video && videoRef.current) {
      track.attach(videoRef.current);
    } else if (track.kind === Track.Kind.Audio && audioRef.current) {
      track.attach(audioRef.current);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleDisconnect = () => {
    if (room) {
      room.disconnect();
    }
    onDisconnect?.();
  };

  return (
    <Card className="w-full max-w-4xl mx-auto glass-card">
      <CardContent className="p-0">
        <div className="relative">
          {/* Video Stream */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={false}
            className="w-full aspect-video bg-black rounded-t-lg"
            style={{ maxHeight: '70vh' }}
          />
          
          {/* Audio Stream */}
          <audio ref={audioRef} autoPlay muted={isMuted} />

          {/* Overlay Controls */}
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Badge variant={isConnected ? "default" : "secondary"} className="bg-red-500/90 text-white">
                {isConnected ? "LIVE" : "OFFLINE"}
              </Badge>
              <Badge variant="secondary" className="bg-black/50 text-white">
                <Users className="h-3 w-3 mr-1" />
                {participants.length} viewers
              </Badge>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={toggleMute}
                className="bg-black/50 hover:bg-black/70 text-white border-none"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDisconnect}
                className="bg-red-500/90 hover:bg-red-600/90"
              >
                Leave
              </Button>
            </div>
          </div>

          {/* Loading/Connection State */}
          {!isConnected && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center rounded-t-lg">
              <div className="text-center text-white">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
                <p>Connecting to live stream...</p>
              </div>
            </div>
          )}
        </div>

        {/* Stream Info */}
        <div className="p-4 border-t border-border/30">
          <h3 className="font-semibold text-lg mb-2">Live Stream: {roomName}</h3>
          {participants.length > 0 && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{participants.length} {participants.length === 1 ? 'viewer' : 'viewers'} watching</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}