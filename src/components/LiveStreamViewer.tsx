import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Heart, MessageCircle, Share2, Users, Radio, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import LiveStreamPlayer from './LiveStreamPlayer';

interface LiveStreamViewerProps {
  streamId: string;
  onClose?: () => void;
}

interface StreamMessage {
  id: string;
  username: string;
  message: string;
  created_at: string;
}

export default function LiveStreamViewer({ streamId, onClose }: LiveStreamViewerProps) {
  const [stream, setStream] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [wsUrl, setWsUrl] = useState<string | null>(null);
  const [messages, setMessages] = useState<StreamMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    loadStream();
    loadMessages();
    setupMessageSubscription();
  }, [streamId]);

  const loadStream = async () => {
    try {
      // Get stream details
      const { data: streamData, error: streamError } = await supabase
        .from('live_streams')
        .select('*')
        .eq('id', streamId)
        .single();

      if (streamError) throw streamError;

      // Get profile data
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', streamData.author_id)
        .single();

      if (profileError) throw profileError;

      setStream(streamData);
      setProfile(profileData);

      // Get viewer token if stream is live
      if (streamData.status === 'live') {
        await getViewerToken(streamData);
      }

    } catch (error: any) {
      console.error('Error loading stream:', error);
      toast({
        title: "Failed to load stream",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getViewerToken = async (streamData: any) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      const participantName = user.user?.user_metadata?.full_name || 
                             user.user?.email || 
                             `Viewer_${Math.random().toString(36).substr(2, 9)}`;

      const { data: tokenData, error } = await supabase.functions.invoke('livekit-token', {
        body: {
          roomName: `stream_${streamId}`,
          participantName,
          streamId
        }
      });

      if (error) throw error;

      setToken(tokenData.token);
      setWsUrl(tokenData.wsUrl);
    } catch (error) {
      console.error('Error getting viewer token:', error);
    }
  };

  const loadMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('stream_messages')
        .select('*')
        .eq('stream_id', streamId)
        .order('created_at', { ascending: true })
        .limit(50);

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const setupMessageSubscription = () => {
    const subscription = supabase
      .channel(`stream_messages_${streamId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'stream_messages',
          filter: `stream_id=eq.${streamId}`
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as StreamMessage]);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      const { data: user } = await supabase.auth.getUser();
      const username = user.user?.user_metadata?.full_name || 
                      user.user?.email || 
                      `Viewer_${Math.random().toString(36).substr(2, 9)}`;

      const { error } = await supabase
        .from('stream_messages')
        .insert({
          stream_id: streamId,
          user_id: user.user?.id,
          username,
          message: newMessage.trim()
        });

      if (error) throw error;

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Failed to send message",
        description: "Please try again",
        variant: "destructive"
      });
    }
  };

  const handleLike = async () => {
    // This would need a likes table for streams - placeholder for now
    setIsLiked(!isLiked);
    setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading stream...</p>
        </div>
      </div>
    );
  }

  if (!stream) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Stream not found</p>
        {onClose && (
          <Button onClick={onClose} className="mt-4">
            Go Back
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Main Stream Area */}
      <div className="lg:col-span-3 space-y-4">
        {/* Video Player */}
        <Card className="glass-card">
          <CardContent className="p-0">
            {stream.status === 'live' && token && wsUrl ? (
              <LiveStreamPlayer
                roomName={`stream_${streamId}`}
                token={token}
                wsUrl={wsUrl}
                onDisconnect={() => {
                  toast({
                    title: "Stream ended",
                    description: "The live stream has ended",
                  });
                }}
              />
            ) : (
              <div className="aspect-video bg-muted rounded-t-2xl flex items-center justify-center">
                <div className="text-center">
                  <Radio className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium">
                    {stream.status === 'inactive' ? 'Stream is offline' : 'Preparing stream...'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {stream.status === 'inactive' ? 'Check back later' : 'Please wait...'}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stream Info */}
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h1 className="text-2xl font-bold">{stream.title}</h1>
                    <Badge 
                      variant={stream.status === 'live' ? 'destructive' : 'secondary'} 
                      className={stream.status === 'live' ? 'bg-red-500 animate-pulse' : ''}
                    >
                      <Radio className="h-3 w-3 mr-1" />
                      {stream.status === 'live' ? 'LIVE' : 'OFFLINE'}
                    </Badge>
                  </div>
                  
                  {stream.description && (
                    <p className="text-muted-foreground mb-3">{stream.description}</p>
                  )}

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {stream.viewer_count || 0} viewers
                    </div>
                    {stream.category && (
                      <Badge variant="outline">{stream.category}</Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant={isLiked ? "default" : "outline"}
                    size="sm"
                    onClick={handleLike}
                  >
                    <Heart className={`h-4 w-4 mr-1 ${isLiked ? 'fill-current' : ''}`} />
                    {likeCount}
                  </Button>
                  <Button variant="outline" size="sm">
                    <Share2 className="h-4 w-4 mr-1" />
                    Share
                  </Button>
                </div>
              </div>

              {/* Creator Info */}
              {profile && (
                <div className="flex items-center gap-3 pt-4 border-t border-border/50">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={profile.avatar_url} />
                    <AvatarFallback>
                      {profile.display_name?.charAt(0) || profile.handle?.charAt(0) || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">
                      {profile.display_name || profile.handle}
                    </p>
                    {profile.bio && (
                      <p className="text-sm text-muted-foreground">{profile.bio}</p>
                    )}
                  </div>
                  <Button variant="outline" size="sm">
                    Follow
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chat Sidebar */}
      <div className="lg:col-span-1">
        <Card className="glass-card h-[600px] flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              Live Chat
            </CardTitle>
          </CardHeader>
          
          <CardContent className="flex-1 flex flex-col p-0">
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-3">
                {messages.map((message) => (
                  <div key={message.id} className="text-sm">
                    <span className="font-medium text-primary">
                      {message.username}:
                    </span>{' '}
                    <span className="text-muted-foreground">
                      {message.message}
                    </span>
                  </div>
                ))}
                {messages.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm">
                    No messages yet. Be the first to chat!
                  </p>
                )}
              </div>
            </ScrollArea>

            <form onSubmit={sendMessage} className="p-4 border-t border-border/50">
              <div className="flex gap-2">
                <Input
                  placeholder="Say something..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  disabled={stream.status !== 'live'}
                />
                <Button 
                  type="submit" 
                  size="sm"
                  disabled={!newMessage.trim() || stream.status !== 'live'}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}