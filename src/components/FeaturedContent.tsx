import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, MessageCircle, Play, Trash2, ChevronDown, ChevronUp, Edit2, X, Check } from "lucide-react";
import { FeaturedThumbnail } from "./FeaturedThumbnail";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useWatchParty } from "@/contexts/WatchPartyContext";
import LiveStreamPlayer from "./LiveStreamPlayer";
import LiveStreamBroadcaster from "./LiveStreamBroadcaster";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface FeaturedContentProps {
  channelId: string;
  channelName: string;
  onMinimize?: () => void;
  isMinimized?: boolean;
}

interface Post {
  id: string;
  title: string | null;
  body: string | null;
  media_url: string | null;
  content_type: string | null;
  is_360: boolean | null;
  author_id: string;
  created_at: string;
  thumbnail_url: string | null;
  embed_url: string | null;
}

interface Comment {
  id: string;
  content: string;
  user_id: string;
  created_at: string;
  profiles: {
    display_name: string | null;
    handle: string;
    avatar_url: string | null;
  };
}

export const FeaturedContent = ({
  channelId,
  channelName,
  onMinimize,
  isMinimized = false,
}: FeaturedContentProps) => {
  const [featuredPost, setFeaturedPost] = useState<Post | null>(null);
  const [additionalFeatured, setAdditionalFeatured] = useState<Post[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [commentsCollapsed, setCommentsCollapsed] = useState(false);
  const [isChannelAdmin, setIsChannelAdmin] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [streamToken, setStreamToken] = useState<string | null>(null);
  const [streamWsUrl, setStreamWsUrl] = useState<string | null>(null);
  const [isBroadcaster, setIsBroadcaster] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const { openWatchParty } = useWatchParty();

  useEffect(() => {
    loadFeaturedContent();
    loadCurrentUser();
    checkChannelAdmin();
  }, [channelId]);

  useEffect(() => {
    // Load stream token if featured content is a video with embed_url (livestream)
    if (featuredPost?.content_type === 'video' && featuredPost.embed_url && featuredPost.embed_url.includes('-')) {
      // embed_url containing a UUID indicates it's a livestream ID
      
      // Check if current user is the broadcaster
      const checkBroadcaster = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setIsBroadcaster(user?.id === featuredPost.author_id);
      };
      checkBroadcaster();
      
      loadStreamToken(featuredPost.embed_url);
    }
  }, [featuredPost]);

  useEffect(() => {
    if (!featuredPost?.id) return;
    
    // Subscribe to real-time comments only when we have a featured post
    const commentsChannel = supabase
      .channel(`featured-comments-${featuredPost.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `post_id=eq.${featuredPost.id}`
        },
        () => {
          loadComments(featuredPost.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(commentsChannel);
    };
  }, [featuredPost?.id]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);
  };

  const checkChannelAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase.rpc('is_channel_admin', {
      _channel_id: channelId,
      _user_id: user.id
    });

    if (!error) {
      setIsChannelAdmin(data);
    }
  };

  const handleStreamEnd = async (streamId: string) => {
    try {
      // Update stream status to ended
      await supabase
        .from('live_streams')
        .update({ 
          status: 'inactive',
          ended_at: new Date().toISOString()
        })
        .eq('id', streamId);

      // Delete the featured post for this livestream
      await supabase
        .from('posts')
        .delete()
        .eq('embed_url', streamId)
        .eq('channel_id', channelId)
        .eq('content_type', 'video')
        .not('embed_url', 'is', null);

      toast.success("Stream ended successfully");
      
      // Reset stream state and reload content
      setStreamToken(null);
      setStreamWsUrl(null);
      loadFeaturedContent();
    } catch (error) {
      console.error('Error ending stream:', error);
      toast.error("Failed to end stream properly");
    }
  };

  const loadStreamToken = async (streamId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const roomName = `stream_${streamId}`;
      const participantName = user.user_metadata?.full_name || user.email || 'Viewer';

      const { data: tokenData, error } = await supabase.functions.invoke('livekit-token', {
        body: {
          roomName,
          participantName
        }
      });

      if (error) throw error;

      setStreamToken(tokenData.token);
      setStreamWsUrl(tokenData.wsUrl);
    } catch (error) {
      console.error('Error loading stream token:', error);
      toast.error("Failed to connect to live stream");
    }
  };

  const loadFeaturedContent = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('channel_id', channelId)
        .eq('featured', true)
        .order('display_order', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      if (data && data.length > 0) {
        setFeaturedPost(data[0]);
        setAdditionalFeatured(data.slice(1));
        loadComments(data[0].id);
      } else {
        setFeaturedPost(null);
        setAdditionalFeatured([]);
      }
    } catch (error: any) {
      console.error('Error loading featured content:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async (postId: string) => {
    try {
      // Fetch comments
      const { data: commentsData, error: commentsError } = await supabase
        .from('comments')
        .select('id, content, user_id, created_at')
        .eq('post_id', postId)
        .order('created_at', { ascending: false });

      if (commentsError) throw commentsError;

      if (!commentsData || commentsData.length === 0) {
        setComments([]);
        return;
      }

      // Get unique user IDs
      const userIds = [...new Set(commentsData.map(c => c.user_id))];

      // Fetch profiles for those users
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, display_name, handle, avatar_url')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      // Create a map of user_id to profile
      const profilesMap = new Map(
        profilesData?.map(p => [p.user_id, p]) || []
      );

      // Merge comments with profiles
      const mergedComments = commentsData.map(comment => ({
        id: comment.id,
        content: comment.content,
        user_id: comment.user_id,
        created_at: comment.created_at,
        profiles: profilesMap.get(comment.user_id) || {
          display_name: 'Unknown User',
          handle: 'unknown',
          avatar_url: null
        }
      }));

      setComments(mergedComments);
    } catch (error: any) {
      console.error('Error loading comments:', error);
      setComments([]);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !currentUser || !featuredPost) return;

    try {
      const { error } = await supabase
        .from('comments')
        .insert({
          post_id: featuredPost.id,
          user_id: currentUser.id,
          content: newComment.trim()
        });

      if (error) throw error;

      setNewComment("");
      // Manually reload comments to show the new one immediately
      await loadComments(featuredPost.id);
      toast.success("Comment added");
    } catch (error: any) {
      toast.error("Failed to add comment: " + error.message);
    }
  };

  const handleStartWatchParty = () => {
    // Open video chat without the post to just show the video chat window
    openWatchParty();
  };

  const handleEditComment = (commentId: string, currentContent: string) => {
    setEditingCommentId(commentId);
    setEditingContent(currentContent);
  };

  const handleSaveEdit = async (commentId: string) => {
    if (!editingContent.trim()) return;

    try {
      const { error } = await supabase
        .from('comments')
        .update({ content: editingContent.trim() })
        .eq('id', commentId);

      if (error) throw error;

      setEditingCommentId(null);
      setEditingContent("");
      if (featuredPost) {
        await loadComments(featuredPost.id);
      }
      toast.success("Comment updated");
    } catch (error: any) {
      toast.error("Failed to update comment: " + error.message);
    }
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingContent("");
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;

      if (featuredPost) {
        await loadComments(featuredPost.id);
      }
      toast.success("Comment deleted");
    } catch (error: any) {
      toast.error("Failed to delete comment: " + error.message);
    }
  };

  const handleDeleteFeatured = async () => {
    if (!featuredPost) return;

    try {
      const { error } = await supabase
        .from('posts')
        .update({ 
          featured: false,
          featured_only: false 
        })
        .eq('id', featuredPost.id);

      if (error) throw error;

      toast.success("Content removed from featured");
      loadFeaturedContent(); // Reload to show updated state
    } catch (error: any) {
      toast.error("Failed to remove content: " + error.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!featuredPost) {
    return (
      <Card className="glass-card p-8 text-center">
        <p className="text-muted-foreground">No featured content available</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Return to Channel button */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">{featuredPost.title || 'Featured Content'}</h2>
        <div className="flex gap-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                <Trash2 className="h-4 w-4 mr-2" />
                Remove from Featured
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove Featured Content</AlertDialogTitle>
                <AlertDialogDescription>
                  This will remove this content from the featured section. The content will still exist in your channel.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteFeatured}>
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button onClick={onMinimize} variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Return to Channel
          </Button>
        </div>
      </div>

      {/* Main Content Grid - Video/Audio and Comments Side by Side */}
      <div className={`grid grid-cols-1 gap-4 ${commentsCollapsed ? '' : 'lg:grid-cols-3'}`}>
        {/* Left Column - Video/Audio Player (2/3 width on desktop) */}
        <div className={`space-y-4 ${commentsCollapsed ? '' : 'lg:col-span-2'}`}>
          <Card className="glass-card overflow-hidden">
            {featuredPost.content_type === 'video' && featuredPost.embed_url && featuredPost.embed_url.includes('-') && streamToken && streamWsUrl ? (
              // This is a livestream (embed_url contains stream ID)
              isBroadcaster ? (
                <LiveStreamBroadcaster
                  roomName={`stream_${featuredPost.embed_url}`}
                  token={streamToken}
                  wsUrl={streamWsUrl}
                  onStreamEnd={() => handleStreamEnd(featuredPost.embed_url!)}
                />
              ) : (
                <LiveStreamPlayer
                  roomName={`stream_${featuredPost.embed_url}`}
                  token={streamToken}
                  wsUrl={streamWsUrl}
                  onDisconnect={() => {
                    toast.info("Disconnected from live stream");
                    loadFeaturedContent();
                  }}
                />
              )
            ) : featuredPost.content_type === 'video' && featuredPost.media_url ? (
              // This is a regular video
              <div className="relative">
                {!isVideoPlaying && featuredPost.thumbnail_url && (
                  <div 
                    className="absolute inset-0 z-10 cursor-pointer group"
                    onClick={() => {
                      const video = document.getElementById('featured-video') as HTMLVideoElement;
                      if (video) {
                        video.play();
                        setIsVideoPlaying(true);
                      }
                    }}
                  >
                    <img 
                      src={featuredPost.thumbnail_url} 
                      alt="Video thumbnail"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/40 transition-colors">
                      <div className="w-20 h-20 rounded-full bg-primary/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Play className="h-10 w-10 text-primary-foreground ml-1" fill="currentColor" />
                      </div>
                    </div>
                  </div>
                )}
                <video
                  id="featured-video"
                  src={featuredPost.media_url}
                  controls
                  className="w-full aspect-video"
                  onPlay={() => setIsVideoPlaying(true)}
                  onPause={() => setIsVideoPlaying(false)}
                />
              </div>
            ) : featuredPost.content_type === 'music' && featuredPost.media_url ? (
              <div className="p-8">
                <audio
                  src={featuredPost.media_url}
                  controls
                  className="w-full"
                />
              </div>
            ) : null}
          </Card>

          {/* Description */}
          {featuredPost.body && (
            <Card className="glass-card p-4">
              <p className="text-muted-foreground">{featuredPost.body}</p>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button 
              onClick={handleStartWatchParty}
              className="bg-gradient-orb flex-1"
            >
              <Play className="h-4 w-4 mr-2" />
              Start Watch Party
            </Button>
          </div>

          {/* Additional Featured Thumbnails */}
          {additionalFeatured.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">More Featured Content</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {additionalFeatured.map((post) => (
                  <FeaturedThumbnail key={post.id} post={post} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Comments Section (1/3 width on desktop) */}
        <div className={commentsCollapsed ? '' : 'lg:col-span-1'}>
          <Card className="glass-card p-4 space-y-4 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Comments
              </h3>
              <Button
                onClick={() => setCommentsCollapsed(!commentsCollapsed)}
                variant="ghost"
                size="sm"
                className="hidden lg:flex"
              >
                {commentsCollapsed ? (
                  <>
                    <ChevronUp className="h-4 w-4 mr-1" />
                    Show Side Panel
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4 mr-1" />
                    Show Below
                  </>
                )}
              </Button>
            </div>

            {/* Comment Input */}
            {currentUser && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                  placeholder="Add a comment..."
                  className="flex-1 px-3 py-2 rounded-lg bg-background/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <Button onClick={handleAddComment} size="sm">
                  Post
                </Button>
              </div>
            )}

            {/* Comments List */}
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px]">
              {comments.map((comment) => {
                const canModerate = isChannelAdmin || currentUser?.id === comment.user_id;
                const isEditing = editingCommentId === comment.id;

                return (
                  <div key={comment.id} className="p-3 rounded-lg bg-background/30">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">
                          {comment.profiles?.display_name || comment.profiles?.handle}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(comment.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {canModerate && !isEditing && (
                        <div className="flex gap-1">
                          <Button
                            onClick={() => handleEditComment(comment.id, comment.content)}
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                          <Button
                            onClick={() => handleDeleteComment(comment.id)}
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                    {isEditing ? (
                      <div className="flex gap-2 mt-2">
                        <input
                          type="text"
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(comment.id)}
                          className="flex-1 px-2 py-1 text-sm rounded bg-background/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                          autoFocus
                        />
                        <Button onClick={() => handleSaveEdit(comment.id)} size="sm" className="h-7 w-7 p-0">
                          <Check className="h-3 w-3" />
                        </Button>
                        <Button onClick={handleCancelEdit} variant="ghost" size="sm" className="h-7 w-7 p-0">
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm">{comment.content}</p>
                    )}
                  </div>
                );
              })}
              {comments.length === 0 && (
                <p className="text-center text-muted-foreground text-sm py-4">
                  No comments yet. Be the first to comment!
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
