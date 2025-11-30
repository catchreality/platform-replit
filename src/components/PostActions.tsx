import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Share, Send, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles?: {
    display_name?: string;
    handle: string;
    avatar_url?: string;
  };
}

interface PostActionsProps {
  post: any;
  user: User | null;
  className?: string;
  onStartWatchParty?: (post: any) => void;
}

export default function PostActions({ post, user, className = '', onStartWatchParty }: PostActionsProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.like_count || 0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  useEffect(() => {
    if (user) {
      checkIfLiked();
    }
    loadComments();
  }, [post.id, user]);

  const checkIfLiked = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('likes')
      .select('id')
      .eq('post_id', post.id)
      .eq('user_id', user.id)
      .single();
    
    setIsLiked(!!data);
  };

  const loadComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select(`
        id,
        content,
        created_at,
        user_id
      `)
      .eq('post_id', post.id)
      .order('created_at', { ascending: true });
    
    if (error) {
      console.error('Error loading comments:', error);
      return;
    }

    // Get unique user IDs
    const userIds = [...new Set(data?.map(comment => comment.user_id) || [])];
    
    // Fetch profiles for these users
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('user_id, display_name, handle, avatar_url')
      .in('user_id', userIds);

    if (profilesError) {
      console.error('Error loading profiles:', profilesError);
    }

    // Create profiles lookup
    const profilesLookup = profilesData?.reduce((acc, profile) => {
      acc[profile.user_id] = profile;
      return acc;
    }, {} as Record<string, any>) || {};

    // Combine comments with profiles
    const commentsWithProfiles = data?.map(comment => ({
      ...comment,
      profiles: profilesLookup[comment.user_id]
    })) || [];

    setComments(commentsWithProfiles);
  };

  const handleLike = async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to like posts.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    
    try {
      if (isLiked) {
        // Unlike
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', user.id);
        
        if (error) throw error;
        
        setIsLiked(false);
        setLikeCount(prev => prev - 1);
      } else {
        // Like
        const { error } = await supabase
          .from('likes')
          .insert({ post_id: post.id, user_id: user.id });
        
        if (error) throw error;
        
        setIsLiked(true);
        setLikeCount(prev => prev + 1);
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      toast({
        title: "Error",
        description: "Failed to update like. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleComment = async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to comment.",
        variant: "destructive"
      });
      return;
    }

    if (!newComment.trim()) return;

    setLoading(true);
    
    try {
      const { error } = await supabase
        .from('comments')
        .insert({
          post_id: post.id,
          user_id: user.id,
          content: newComment.trim()
        });
      
      if (error) throw error;
      
      setNewComment('');
      loadComments();
      toast({
        title: "Comment added",
        description: "Your comment has been posted successfully.",
      });
    } catch (error) {
      console.error('Error adding comment:', error);
      toast({
        title: "Error",
        description: "Failed to post comment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    // Generate a shareable URL based on the post author
    const baseUrl = window.location.origin;
    const authorHandle = post.profiles?.handle;
    const shareUrl = authorHandle 
      ? `${baseUrl}/profile/${authorHandle}?postId=${post.id}`
      : `${window.location.href}#post-${post.id}`;
    
    const shareTitle = post.title || `Post by ${post.profiles?.display_name || post.profiles?.handle}`;
    const shareText = post.body ? `${post.body.slice(0, 100)}${post.body.length > 100 ? '...' : ''}` : shareTitle;
    
    // Try Web Share API first (if available and allowed)
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl
        });
        return; // Success, exit early
      } catch (error: any) {
        // If user cancelled or permission denied, fall through to clipboard
        if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') {
          console.error('Error sharing:', error);
        }
      }
    }
    
    // Fallback to clipboard (or if Web Share API failed)
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Link copied",
        description: "Post link copied to clipboard.",
      });
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      toast({
        title: "Error",
        description: "Failed to copy link to clipboard.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className={className}>
      {/* Post Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-border/30">
        <div className="flex items-center flex-wrap gap-2 sm:gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            className={`transition-colors flex-shrink-0 ${isLiked ? 'text-red-500 hover:text-red-600' : 'text-muted-foreground hover:text-red-500'}`}
            onClick={handleLike}
            disabled={loading}
          >
            <Heart className={`h-4 w-4 mr-1 sm:mr-2 ${isLiked ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{formatNumber(likeCount)}</span>
            <span className="sm:hidden">{formatNumber(likeCount)}</span>
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0"
            onClick={() => setShowComments(!showComments)}
          >
            <MessageCircle className="h-4 w-4 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">{formatNumber(comments.length)}</span>
            <span className="sm:hidden">{formatNumber(comments.length)}</span>
          </Button>
          
          {/* Watch Party Button - Only for video/audio content */}
          {(post.type === 'video' || post.type === 'music') && post.media_url && onStartWatchParty && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0"
              onClick={() => onStartWatchParty(post)}
            >
              <Users className="h-4 w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Watch Party</span>
              <span className="sm:hidden">Party</span>
            </Button>
          )}
          
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-muted-foreground hover:text-secondary transition-colors flex-shrink-0"
            onClick={handleShare}
          >
            <Share className="h-4 w-4 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">Share</span>
            <span className="sm:hidden">Share</span>
          </Button>
        </div>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="mt-4 space-y-4">
          {/* Add Comment */}
          {user && (
            <div className="flex space-x-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user.user_metadata?.avatar_url} />
                <AvatarFallback className="text-xs">
                  {user.user_metadata?.display_name?.charAt(0) || user.email?.charAt(0) || '?'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex space-x-2">
                  <Textarea
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 min-h-[80px] glass-card border-border/50"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        handleComment();
                      }
                    }}
                  />
                  <Button 
                    onClick={handleComment} 
                    disabled={!newComment.trim() || loading}
                    size="sm"
                    className="mt-auto"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Comments List */}
          <div className="space-y-3">
            {comments.map((comment) => (
              <Card key={comment.id} className="glass-card border-border/30">
                <CardContent className="p-3">
                  <div className="flex space-x-3">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={comment.profiles?.avatar_url} />
                      <AvatarFallback className="text-xs">
                        {comment.profiles?.display_name?.charAt(0) || comment.profiles?.handle.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-sm font-medium">
                          {comment.profiles?.display_name || comment.profiles?.handle}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(comment.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-foreground">{comment.content}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}