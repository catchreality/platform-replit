import { useState, useEffect } from 'react';
import { Play, Eye, Heart, Clock, Pause, Video, Music, Edit, Trash, MoreHorizontal, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PostActions from '@/components/PostActions';
import FollowButton from '@/components/FollowButton';
import EditPostDialog from '@/components/EditPostDialog';
import { formatDistanceToNow } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface VideoCardProps {
  post: any;
  profile: any;
  onWatchParty?: () => void;
}

export default function VideoCard({ post, profile, onWatchParty }: VideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });
  }, []);

  const handleDeletePost = async (postId: string) => {
    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;

      toast({
        title: "Post deleted",
        description: "Your post has been deleted successfully."
      });

      // Trigger a page refresh or notify parent component
      window.location.reload();
    } catch (error: any) {
      console.error('Delete error:', error);
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleUpdatePost = async (postId: string, updates: any) => {
    try {
      const { error } = await supabase
        .from('posts')
        .update(updates)
        .eq('id', postId);

      if (error) throw error;

      toast({
        title: "Post updated",
        description: "Your post has been updated successfully."
      });

      // Trigger a page refresh or notify parent component
      window.location.reload();
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const formatViews = (views: number) => {
    if (views >= 1000000) {
      return (views / 1000000).toFixed(1) + 'M';
    } else if (views >= 1000) {
      return (views / 1000).toFixed(1) + 'K';
    }
    return views.toString();
  };

  const formatPrice = (cents: number) => {
    if (cents === 0) return 'Free';
    return `$${(cents / 100).toFixed(2)}`;
  };

  // Check if current user is the post author
  const isPostOwner = user?.id === post.author_id;

  return (
    <>
      <Card className="glass-card glow-hover group cursor-pointer">
        <div className="relative">
          {/* Media Section */}
          {isPlaying ? (
            // Show video/audio player when playing
            <div className="relative h-48">
              {post.type === 'video' ? (
                <video
                  src={post.media_url}
                  className="w-full h-full object-cover rounded-t-2xl"
                  controls
                  autoPlay
                  onEnded={() => setIsPlaying(false)}
                />
              ) : (
                <div className="h-full bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-teal-600/20 rounded-t-2xl flex items-center justify-center">
                  <audio
                    src={post.media_url}
                    controls
                    autoPlay
                    onEnded={() => setIsPlaying(false)}
                    className="w-full"
                  />
                </div>
              )}
            </div>
          ) : (
            // Show thumbnail when not playing
            <div 
              className="relative h-48 cursor-pointer"
              onClick={() => setIsPlaying(true)}
            >
              {post.type === 'video' ? (
                post.thumbnail_url ? (
                  <img
                    src={post.thumbnail_url}
                    alt="Video thumbnail"
                    className="w-full h-full object-cover rounded-t-2xl"
                  />
                ) : (
                  <video
                    src={post.media_url}
                    className="w-full h-full object-cover rounded-t-2xl"
                    muted
                  />
                )
              ) : (
                <div className="h-full bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-teal-600/20 rounded-t-2xl flex items-center justify-center">
                  <Music className="h-12 w-12 text-primary/60" />
                </div>
              )}
              
              {/* Play overlay */}
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-t-2xl flex items-center justify-center">
                <Button 
                  size="lg" 
                  className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsPlaying(true);
                  }}
                >
                  <Play className="h-6 w-6" />
                </Button>
              </div>
            </div>
          )}

          {/* Badges */}
          <div className="absolute top-2 left-2 flex space-x-1">
            {post.subscription_required && (
              <Badge variant="secondary" className="bg-yellow-500/80 text-white">
                Sub
              </Badge>
            )}
            {post.price_cents > 0 && (
              <Badge variant="secondary" className="bg-green-500/80 text-white">
                {formatPrice(post.price_cents)}
              </Badge>
            )}
          </div>
        </div>

        <CardContent>
          <div className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h3 className="font-semibold text-lg leading-tight mb-2">{post.title || post.body || 'Untitled'}</h3>
                
                <div className="flex items-center space-x-3 mb-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={profile.avatar_url} />
                    <AvatarFallback>{profile.display_name?.[0] || profile.handle?.[0] || 'U'}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-sm">{profile.display_name || profile.handle}</span>
                      {profile.is_verified && <Badge variant="secondary" className="h-4 px-1 text-xs">✓</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              </div>
              
              {isPostOwner && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Post
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDeletePost(post.id)} className="text-destructive">
                      <Trash className="h-4 w-4 mr-2" />
                      Delete Post
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <PostActions post={post} user={user} />
                <FollowButton targetUserId={profile.user_id} currentUser={user} />
                {post.body && post.body !== post.title && (
                  <Button 
                    onClick={() => setIsDescriptionOpen(true)}
                    size="sm" 
                    variant="outline"
                    className="glass-card border-border/50 hover:bg-primary hover:text-primary-foreground"
                  >
                    <MessageSquare className="h-4 w-4 mr-1" />
                    Description
                  </Button>
                )}
              </div>
              
              {onWatchParty && (
                <Button 
                  onClick={onWatchParty} 
                  size="sm" 
                  variant="outline"
                  className="glass-card border-border/50 hover:bg-primary hover:text-primary-foreground"
                >
                  <Video className="h-4 w-4 mr-1" />
                  Watch Party
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Description Dialog */}
      <Dialog open={isDescriptionOpen} onOpenChange={setIsDescriptionOpen}>
        <DialogContent className="glass-card max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl text-gradient">{post.title || 'Description'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-muted-foreground whitespace-pre-wrap">{post.body}</p>
          </div>
        </DialogContent>
      </Dialog>

      <EditPostDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        post={post}
        onPostUpdated={handleUpdatePost}
      />
    </>
  );
}