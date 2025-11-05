import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Radio, Users, Trash2, MessageSquare, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import LiveStreamPlayer from './LiveStreamPlayer';
import LiveStreamBroadcaster from './LiveStreamBroadcaster';
import { useWatchParty } from '@/contexts/WatchPartyContext';

interface ChannelLiveStreamsListProps {
  channelId: string;
  activeStreamId?: string | null;
}

interface LiveStream {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  viewer_count: number;
  created_at: string;
  ended_at: string | null;
  author_id: string;
  subscription_required: boolean;
  pay_per_view: boolean;
  price_cents: number;
  keep_after_end: boolean;
  show_on_watch: boolean;
  author?: {
    user_id: string;
    display_name: string;
    handle: string;
    avatar_url: string;
  };
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  user?: {
    display_name: string;
    avatar_url: string;
  };
}

export default function ChannelLiveStreamsList({ channelId, activeStreamId }: ChannelLiveStreamsListProps) {
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [streamTokens, setStreamTokens] = useState<Record<string, { token: string; wsUrl: string }>>({});
  const [expandedStream, setExpandedStream] = useState<string | null>(null);
  const { toast } = useToast();
  const { openWatchParty } = useWatchParty();

  useEffect(() => {
    loadCurrentUser();
    loadStreams();
  }, [channelId]);

  useEffect(() => {
    // Load stream tokens for active streams
    streams.filter(s => s.status === 'active').forEach(stream => {
      if (!streamTokens[stream.id]) {
        loadStreamToken(stream.id);
      }
    });
  }, [streams]);

  useEffect(() => {
    // Auto-expand the active stream when it's set
    if (activeStreamId) {
      setExpandedStream(activeStreamId);
    }
  }, [activeStreamId]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);

    if (user) {
      const { data: roles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id);
      
      setIsAdmin(roles?.some(r => r.role === 'admin') || false);
    }
  };

  const loadStreams = async () => {
    try {
      setLoading(true);
      
      // Fetch live streams for this channel
      const { data: streamsData, error: streamsError } = await supabase
        .from('live_streams')
        .select('*')
        .eq('author_id', channelId)
        .in('status', ['active', 'ended'])
        .order('created_at', { ascending: false });

      if (streamsError) throw streamsError;

      // Get author profiles
      const authorIds = [...new Set(streamsData?.map(s => s.author_id) || [])];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', authorIds);

      const profilesLookup = profilesData?.reduce((acc, profile) => {
        acc[profile.user_id] = profile;
        return acc;
      }, {} as Record<string, any>) || {};

      const enhancedStreams = streamsData?.map(stream => ({
        ...stream,
        author: profilesLookup[stream.author_id]
      })) || [];

      setStreams(enhancedStreams);

      // Load comments for each stream
      for (const stream of enhancedStreams) {
        await loadComments(stream.id);
      }
    } catch (error) {
      console.error('Error loading streams:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStreamToken = async (streamId: string) => {
    try {
      if (!currentUser) return;

      const roomName = `stream_${streamId}`;
      const participantName = currentUser.user_metadata?.full_name || currentUser.email || 'Viewer';

      const { data: tokenData, error } = await supabase.functions.invoke('livekit-token', {
        body: {
          roomName,
          participantName
        }
      });

      if (error) throw error;

      setStreamTokens(prev => ({
        ...prev,
        [streamId]: {
          token: tokenData.token,
          wsUrl: tokenData.wsUrl
        }
      }));
    } catch (error) {
      console.error('Error loading stream token:', error);
    }
  };

  const loadComments = async (streamId: string) => {
    const { data: commentsData, error } = await supabase
      .from('stream_messages')
      .select('*')
      .eq('stream_id', streamId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading comments:', error);
      return;
    }

    // Get user profiles for comments
    const userIds = [...new Set(commentsData?.map(c => c.user_id).filter(Boolean) || [])];
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_url')
      .in('user_id', userIds);

    const profilesLookup = profilesData?.reduce((acc, profile) => {
      acc[profile.user_id] = profile;
      return acc;
    }, {} as Record<string, any>) || {};

    const enhancedComments = commentsData?.map(comment => ({
      id: comment.id,
      content: comment.message,
      created_at: comment.created_at,
      user_id: comment.user_id || '',
      user: comment.user_id ? profilesLookup[comment.user_id] : null
    })) || [];

    setComments(prev => ({ ...prev, [streamId]: enhancedComments }));
  };

  const handleStreamEnd = async (streamId: string) => {
    try {
      const stream = streams.find(s => s.id === streamId);
      if (!stream) return;

      if (stream.keep_after_end) {
        await supabase
          .from('live_streams')
          .update({ 
            status: 'ended',
            ended_at: new Date().toISOString()
          })
          .eq('id', streamId);
      } else {
        await supabase
          .from('live_streams')
          .delete()
          .eq('id', streamId);
      }

      toast({
        title: "Success",
        description: "Stream ended successfully"
      });

      await loadStreams();
    } catch (error) {
      console.error('Error ending stream:', error);
      toast({
        title: "Error",
        description: "Failed to end stream",
        variant: "destructive"
      });
    }
  };

  const handleDeleteStream = async (streamId: string) => {
    if (!confirm('Are you sure you want to delete this stream?')) return;

    const { error } = await supabase
      .from('live_streams')
      .delete()
      .eq('id', streamId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete stream",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Success",
      description: "Stream deleted successfully"
    });

    await loadStreams();
  };

  const handleAddComment = async (streamId: string) => {
    const comment = newComment[streamId]?.trim();
    if (!comment || !currentUser) return;

    const { error } = await supabase
      .from('stream_messages')
      .insert({
        stream_id: streamId,
        user_id: currentUser.id,
        username: currentUser.user_metadata?.display_name || currentUser.email || 'Anonymous',
        message: comment
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to add comment",
        variant: "destructive"
      });
      return;
    }

    setNewComment(prev => ({ ...prev, [streamId]: '' }));
    await loadComments(streamId);
  };

  const formatPrice = (cents: number) => {
    if (cents === 0) return 'Free';
    return `£${(cents / 100).toFixed(2)}`;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="glass-card animate-pulse">
            <CardContent className="p-6">
              <div className="h-40 bg-muted rounded-lg mb-4" />
              <div className="h-6 bg-muted rounded mb-2" />
              <div className="h-4 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (streams.length === 0) {
    return (
      <div className="text-center py-12">
        <Radio className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No live streams yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6">
        {streams.map((stream) => {
          const isBroadcaster = currentUser?.id === stream.author_id;
          const streamToken = streamTokens[stream.id];
          const isExpanded = expandedStream === stream.id;

          return (
            <Card key={stream.id} className="glass-card">
              <CardContent className="p-0">
                {/* Stream Player for Active Streams */}
                {stream.status === 'active' && streamToken && isExpanded ? (
                  <div className="space-y-4">
                    <div className="p-6 pb-0">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-semibold">{stream.title}</h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setExpandedStream(null)}
                        >
                          Minimize
                        </Button>
                      </div>
                    </div>
                    {isBroadcaster ? (
                      <LiveStreamBroadcaster
                        roomName={`stream_${stream.id}`}
                        token={streamToken.token}
                        wsUrl={streamToken.wsUrl}
                        onStreamEnd={() => handleStreamEnd(stream.id)}
                      />
                    ) : (
                      <LiveStreamPlayer
                        roomName={`stream_${stream.id}`}
                        token={streamToken.token}
                        wsUrl={streamToken.wsUrl}
                        onDisconnect={() => setExpandedStream(null)}
                      />
                    )}
                    
                    {/* Action Buttons */}
                    <div className="px-6 space-y-3">
                      <Button 
                        variant="outline" 
                        onClick={() => openWatchParty()}
                        className="w-full"
                      >
                        Start Watch Party
                      </Button>
                      
                      {isBroadcaster && (
                        <Button 
                          variant="secondary"
                          onClick={() => {/* TODO: Add upload new content functionality */}}
                          className="w-full"
                        >
                          Upload New Content
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant={stream.status === 'active' ? 'default' : 'secondary'} className="gap-1">
                            <Radio className={`h-3 w-3 ${stream.status === 'active' ? 'animate-pulse' : ''}`} />
                            {stream.status === 'active' ? 'LIVE' : 'ENDED'}
                          </Badge>
                          {stream.status === 'active' && (
                            <Badge variant="outline" className="gap-1">
                              <Users className="h-3 w-3" />
                              {stream.viewer_count}
                            </Badge>
                          )}
                        </div>
                        
                        <h4 className="text-lg font-semibold mb-2">{stream.title}</h4>
                        
                        {stream.description && (
                          <p className="text-sm text-muted-foreground mt-2">{stream.description}</p>
                        )}
                        
                        <div className="flex flex-wrap gap-2 mt-3">
                          {stream.category && (
                            <Badge variant="outline">{stream.category}</Badge>
                          )}
                          {stream.subscription_required && (
                            <Badge variant="secondary">Subscribers Only</Badge>
                          )}
                          {stream.pay_per_view && (
                            <Badge variant="secondary">{formatPrice(stream.price_cents)}</Badge>
                          )}
                        </div>

                        {stream.author && (
                          <div className="flex items-center gap-2 mt-4">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={stream.author.avatar_url} />
                              <AvatarFallback>
                                {stream.author.display_name?.[0] || stream.author.handle?.[0] || '?'}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-muted-foreground">
                              {stream.author.display_name || stream.author.handle}
                            </span>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex gap-2 mt-4">
                          {stream.status === 'active' && streamToken && (
                            <Button onClick={() => setExpandedStream(stream.id)}>
                              <Play className="h-4 w-4 mr-2" />
                              Watch Stream
                            </Button>
                          )}
                          {stream.status === 'active' && (
                            <Button variant="outline" onClick={() => openWatchParty()}>
                              Start Watch Party
                            </Button>
                          )}
                        </div>
                      </div>

                      {(isAdmin || currentUser?.id === stream.author_id) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteStream(stream.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Comments Section */}
                <div className="border-t border-border px-6 py-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const newShowComments = { ...showComments, [stream.id]: !showComments[stream.id] };
                      setShowComments(newShowComments);
                      if (newShowComments[stream.id]) {
                        loadComments(stream.id);
                      }
                    }}
                    className="mb-3"
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    {showComments[stream.id] ? 'Hide' : 'Show'} Comments ({comments[stream.id]?.length || 0})
                  </Button>

                  {showComments[stream.id] && (
                    <div className="space-y-4">
                      {currentUser && (
                        <div className="flex gap-2">
                          <Textarea
                            placeholder="Add a comment..."
                            value={newComment[stream.id] || ''}
                            onChange={(e) => setNewComment(prev => ({ ...prev, [stream.id]: e.target.value }))}
                            className="min-h-[60px]"
                          />
                          <Button onClick={() => handleAddComment(stream.id)}>
                            Send
                          </Button>
                        </div>
                      )}

                      <ScrollArea className="h-[200px]">
                        <div className="space-y-3">
                          {comments[stream.id]?.map((comment) => (
                            <div key={comment.id} className="flex gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={comment.user?.avatar_url} />
                                <AvatarFallback>
                                  {comment.user?.display_name?.[0] || '?'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium">
                                    {comment.user?.display_name || 'Anonymous'}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(comment.created_at).toLocaleDateString()}
                                  </span>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">
                                  {comment.content}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
