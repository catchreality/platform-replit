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
import InlineStreamSetup from './InlineStreamSetup';
import { useWatchParty } from '@/contexts/WatchPartyContext';

interface ChannelLiveStreamsListProps {
  channelId: string;
  activeStreamId?: string | null;
  showCreateForm?: boolean;
  onShowCreateForm?: (show: boolean) => void;
  onStreamCreated?: (streamId: string) => void;
  canEdit?: boolean;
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

export default function ChannelLiveStreamsList({ 
  channelId, 
  activeStreamId,
  showCreateForm: externalShowCreateForm = false,
  onShowCreateForm,
  onStreamCreated,
  canEdit = false
}: ChannelLiveStreamsListProps) {
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isChannelOwner, setIsChannelOwner] = useState(false);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [streamTokens, setStreamTokens] = useState<Record<string, { token: string; wsUrl: string }>>({});
  const [expandedStream, setExpandedStream] = useState<string | null>(null);
  const [internalShowCreateForm, setInternalShowCreateForm] = useState(false);
  const { toast } = useToast();
  const { openWatchParty } = useWatchParty();

  // Use internal state if no external handler provided
  const showCreateForm = onShowCreateForm ? externalShowCreateForm : internalShowCreateForm;
  const handleShowCreateForm = (show: boolean) => {
    if (onShowCreateForm) {
      onShowCreateForm(show);
    } else {
      setInternalShowCreateForm(show);
    }
  };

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
      
      // Check if user owns this channel
      const { data: channel } = await supabase
        .from('channels')
        .select('user_id')
        .eq('id', channelId)
        .single();
      
      setIsChannelOwner(channel?.user_id === user.id);
    }
  };

  const loadStreams = async () => {
    try {
      setLoading(true);
      
      // Fetch live streams - we need to find streams created by users for this channel
      // Since we don't store channel_id in live_streams, we'll fetch all streams
      // and filter them based on the channel context (or update the schema to include channel_id)
      // For now, let's get all streams by the channel owner
      const { data: channel } = await supabase
        .from('channels')
        .select('user_id')
        .eq('id', channelId)
        .single();

      if (!channel) {
        setStreams([]);
        setLoading(false);
        return;
      }

      const { data: streamsData, error: streamsError } = await supabase
        .from('live_streams')
        .select('*')
        .eq('author_id', channel.user_id)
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

  return (
    <div className="space-y-6">
      {/* Create Live Stream Button - Only show to channel owners/editors */}
      {(isChannelOwner || canEdit) && !showCreateForm && (
        <Button 
          onClick={() => {
            console.log('Create Live Stream button clicked');
            console.log('isChannelOwner:', isChannelOwner);
            console.log('canEdit:', canEdit);
            handleShowCreateForm(true);
          }}
          className="w-full"
          size="lg"
        >
          <Radio className="h-5 w-5 mr-2" />
          Create Live Stream
        </Button>
      )}

      {/* Debug info */}
      <div className="text-xs text-muted-foreground">
        Debug: isChannelOwner={isChannelOwner ? 'true' : 'false'}, canEdit={canEdit ? 'true' : 'false'}, showCreateForm={showCreateForm ? 'true' : 'false'}
      </div>

      {/* Empty State */}
      {streams.length === 0 && !showCreateForm && (
        <div className="text-center py-12">
          <Radio className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No live streams yet. Create your first stream above!</p>
        </div>
      )}

      {/* Live Stream Setup Form */}
      {showCreateForm && (
        <Card className="glass-card">
          <CardContent className="p-6">
            <InlineStreamSetup
              channelId={channelId}
              onStreamCreated={(streamId) => {
                handleShowCreateForm(false);
                loadStreams();
                if (onStreamCreated) {
                  onStreamCreated(streamId);
                }
              }}
              onCancel={() => handleShowCreateForm(false)}
            />
          </CardContent>
        </Card>
      )}

      {/* Active/New Stream - Expanded at Top */}
      {activeStreamId && streams.find(s => s.id === activeStreamId) && (() => {
        const stream = streams.find(s => s.id === activeStreamId)!;
        const isBroadcaster = currentUser?.id === stream.author_id;
        const streamToken = streamTokens[stream.id];

        return (
          <Card key={stream.id} className="glass-card border-2 border-primary">
            <CardContent className="p-0">
              {stream.status === 'active' && streamToken ? (
                <div className="space-y-4">
                  <div className="p-6 pb-0">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <Badge variant="default" className="gap-1 mb-2">
                          <Radio className="h-3 w-3 animate-pulse" />
                          LIVE NOW
                        </Badge>
                        <h3 className="text-xl font-semibold">{stream.title}</h3>
                      </div>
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
                  </div>

                  {/* Comments Section */}
                  <div className="border-t border-border px-6 py-4">
                    <h4 className="font-semibold mb-3">Comments ({comments[stream.id]?.length || 0})</h4>
                    
                    {currentUser && (
                      <div className="flex gap-2 mb-4">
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

                    <ScrollArea className="h-[300px]">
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
                </div>
              ) : null}
            </CardContent>
          </Card>
        );
      })()}

      {/* Thumbnails Grid for All Saved Streams */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {streams.filter(s => s.id !== activeStreamId).map((stream) => {
          const isBroadcaster = currentUser?.id === stream.author_id;
          const streamToken = streamTokens[stream.id];

          return (
            <Card key={stream.id} className="glass-card hover:border-primary/50 transition-colors cursor-pointer"
              onClick={() => {
                if (stream.status === 'active') {
                  setExpandedStream(stream.id);
                }
              }}
            >
              <CardContent className="p-0">
                {/* Thumbnail */}
                <div className="relative aspect-video bg-muted">
                  {stream.status === 'active' && streamToken ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <Badge variant="default" className="gap-1">
                        <Radio className="h-3 w-3 animate-pulse" />
                        LIVE
                      </Badge>
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-muted">
                      <Badge variant="secondary">
                        {stream.ended_at ? `Ended ${new Date(stream.ended_at).toLocaleDateString()}` : 'Stream Ended'}
                      </Badge>
                    </div>
                  )}
                  
                  {stream.status === 'active' && (
                    <Badge variant="outline" className="absolute top-2 right-2 gap-1">
                      <Users className="h-3 w-3" />
                      {stream.viewer_count}
                    </Badge>
                  )}
                </div>

                {/* Stream Info */}
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold line-clamp-2">{stream.title}</h4>
                    {(isAdmin || currentUser?.id === stream.author_id) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteStream(stream.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  
                  {stream.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{stream.description}</p>
                  )}
                  
                  <div className="flex flex-wrap gap-2 mb-3">
                    {stream.category && (
                      <Badge variant="outline" className="text-xs">{stream.category}</Badge>
                    )}
                    {stream.subscription_required && (
                      <Badge variant="secondary" className="text-xs">Subscribers Only</Badge>
                    )}
                    {stream.pay_per_view && (
                      <Badge variant="secondary" className="text-xs">{formatPrice(stream.price_cents)}</Badge>
                    )}
                  </div>

                  {stream.author && (
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={stream.author.avatar_url} />
                        <AvatarFallback className="text-xs">
                          {stream.author.display_name?.[0] || stream.author.handle?.[0] || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs text-muted-foreground">
                        {stream.author.display_name || stream.author.handle}
                      </span>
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
