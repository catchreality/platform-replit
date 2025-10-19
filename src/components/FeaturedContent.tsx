import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, MessageCircle, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useWatchParty } from "@/contexts/WatchPartyContext";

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
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const { openWatchParty } = useWatchParty();

  useEffect(() => {
    loadFeaturedContent();
    loadCurrentUser();
    
    // Subscribe to real-time comments
    const commentsChannel = supabase
      .channel(`featured-comments-${channelId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `post_id=eq.${featuredPost?.id}`
        },
        () => {
          if (featuredPost) {
            loadComments(featuredPost.id);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(commentsChannel);
    };
  }, [channelId, featuredPost?.id]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);
  };

  const loadFeaturedContent = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('channel_id', channelId)
        .eq('featured', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      
      setFeaturedPost(data);
      if (data) {
        loadComments(data.id);
      }
    } catch (error: any) {
      console.error('Error loading featured content:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async (postId: string) => {
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          id,
          content,
          user_id,
          created_at,
          profiles (
            display_name,
            handle,
            avatar_url
          )
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setComments(data as any || []);
    } catch (error: any) {
      console.error('Error loading comments:', error);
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
      toast.success("Comment added");
    } catch (error: any) {
      toast.error("Failed to add comment: " + error.message);
    }
  };

  const handleStartWatchParty = () => {
    if (featuredPost) {
      openWatchParty(featuredPost);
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
        <Button onClick={onMinimize} variant="secondary" size="sm">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Return to Channel
        </Button>
      </div>

      {/* Content Player */}
      <Card className="glass-card overflow-hidden">
        {featuredPost.content_type === 'video' && featuredPost.media_url && (
          <video
            src={featuredPost.media_url}
            controls
            className="w-full aspect-video"
          />
        )}
        {featuredPost.content_type === 'music' && featuredPost.media_url && (
          <div className="p-8">
            <audio
              src={featuredPost.media_url}
              controls
              className="w-full"
            />
          </div>
        )}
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

      {/* Comments Section */}
      <Card className="glass-card p-4 space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          Comments
        </h3>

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
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {comments.map((comment) => (
            <div key={comment.id} className="p-3 rounded-lg bg-background/30">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold text-sm">
                  {comment.profiles?.display_name || comment.profiles?.handle}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(comment.created_at).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm">{comment.content}</p>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-center text-muted-foreground text-sm py-4">
              No comments yet. Be the first to comment!
            </p>
          )}
        </div>
      </Card>
    </div>
  );
};
