import { useState, useEffect, useRef } from 'react';
import { Play, Eye, Heart, Clock, Pause, Video, Music, Edit, Trash, MoreHorizontal, MessageSquare, Globe, Sparkles, ChevronDown, Disc3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import PostActions from '@/components/PostActions';
import FollowButton from '@/components/FollowButton';
import EditPostDialog from '@/components/EditPostDialog';
import ContentViewer from '@/components/ContentViewer';
import MusicRemixManager from '@/components/MusicRemixManager';
import { formatDistanceToNow } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMusicPlayer } from '@/contexts/MusicPlayerContext';

// Helper function to convert YouTube URLs to embed format
const getYouTubeEmbedUrl = (url: string): string | null => {
  try {
    const urlObj = new URL(url);
    
    // Handle youtube.com/watch?v=VIDEO_ID
    if (urlObj.hostname.includes('youtube.com') && urlObj.searchParams.has('v')) {
      const videoId = urlObj.searchParams.get('v');
      return `https://www.youtube.com/embed/${videoId}`;
    }
    
    // Handle youtu.be/VIDEO_ID
    if (urlObj.hostname === 'youtu.be') {
      const videoId = urlObj.pathname.slice(1);
      return `https://www.youtube.com/embed/${videoId}`;
    }
    
    // Already in embed format
    if (urlObj.pathname.includes('/embed/')) {
      return url;
    }
    
    return null;
  } catch {
    return null;
  }
};

// Helper function to check if URL is an embed URL
const isEmbedUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.includes('youtube.com') || 
           urlObj.hostname.includes('youtu.be') ||
           urlObj.hostname.includes('vimeo.com') ||
           urlObj.pathname.includes('/embed/');
  } catch {
    return false;
  }
};

interface VideoCardProps {
  post: any;
  profile: any;
  currentUser?: any;
  onPostUpdated?: (postId: string, updates: any) => void;
  isChannel?: boolean;
}

export default function VideoCard({ post, profile, currentUser, onPostUpdated, isChannel = false }: VideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
  const [is360ViewerOpen, setIs360ViewerOpen] = useState(false);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [isRemixesExpanded, setIsRemixesExpanded] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [albumInfo, setAlbumInfo] = useState<{ id: string; title: string; channelId: string | null } | null>(null);
  const { toast } = useToast();
  const { isAdmin } = useIsAdmin();
  const { playTrack } = useMusicPlayer();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    // Load album info if post has album_id
    if (post.album_id) {
      loadAlbumInfo();
    }
  }, [post.album_id]);

  const loadAlbumInfo = async () => {
    if (!post.album_id) return;

    const { data, error } = await supabase
      .from('albums')
      .select('id, title, channel_id')
      .eq('id', post.album_id)
      .single();

    if (error) {
      console.error('Error loading album info:', error);
      return;
    }

    setAlbumInfo({
      id: data.id,
      title: data.title,
      channelId: data.channel_id
    });
  };

  // Sync video and audio when playing with soundtrack
  useEffect(() => {
    if (isPlaying && post.soundtrack_url && post.mute_original_audio && videoRef.current && audioRef.current) {
      const syncPlayback = () => {
        if (videoRef.current && audioRef.current && Math.abs((videoRef.current.currentTime || 0) - (audioRef.current.currentTime || 0)) > 0.3) {
          audioRef.current.currentTime = videoRef.current.currentTime || 0;
        }
      };
      
      const interval = setInterval(syncPlayback, 500);
      return () => clearInterval(interval);
    }
  }, [isPlaying, post.soundtrack_url, post.mute_original_audio]);

  const handleDeletePost = async (postId: string) => {
    try {
      // Check if this is a live stream or a regular post
      const tableName = post.type === 'live_stream' ? 'live_streams' : 'posts';
      
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq('id', postId);

      if (error) throw error;

      toast({
        title: post.type === 'live_stream' ? "Stream deleted" : "Post deleted",
        description: post.type === 'live_stream' ? "Your stream has been deleted successfully." : "Your post has been deleted successfully."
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

  // Check if current user is the post author or an admin
  const isPostOwner = user?.id === post.author_id;
  const canEditPost = isPostOwner || isAdmin;

  return (
    <>
      <Card className="glass-card glow-hover group cursor-pointer flex flex-col">
        <div className="relative shrink-0">
          {/* Media Section */}
          {isPlaying && !post.is_360 ? (
            // Show video/audio player when playing (not for 360 videos)
            <div className="relative h-48">
              {post.type === 'video' ? (
                (() => {
                  const embedUrl = getYouTubeEmbedUrl(post.media_url);
                  const shouldUseIframe = embedUrl || isEmbedUrl(post.media_url);
                  const hasSoundtrack = post.soundtrack_url && post.mute_original_audio;
                  
                  return shouldUseIframe ? (
                    <iframe
                      src={embedUrl || post.media_url}
                      className="w-full h-full rounded-t-2xl"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title={post.title}
                    />
                  ) : (
                    <>
                      <video
                        ref={videoRef}
                        src={post.media_url}
                        className="w-full h-full object-cover rounded-t-2xl"
                        controls
                        autoPlay
                        muted={hasSoundtrack}
                        onEnded={() => {
                          setIsPlaying(false);
                          if (hasSoundtrack && audioRef.current) {
                            audioRef.current.pause();
                            audioRef.current.currentTime = 0;
                          }
                        }}
                        onPlay={() => {
                          if (hasSoundtrack && audioRef.current) {
                            audioRef.current.play();
                          }
                        }}
                        onPause={() => {
                          if (hasSoundtrack && audioRef.current) {
                            audioRef.current.pause();
                          }
                        }}
                      />
                      {hasSoundtrack && (
                        <audio
                          ref={audioRef}
                          src={post.soundtrack_url}
                          style={{ display: 'none' }}
                        />
                      )}
                    </>
                  );
                })()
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
              onClick={() => {
                if (post.type === 'music') {
                  playTrack({
                    id: post.id,
                    title: post.title || post.body || 'Untitled',
                    artist: isChannel ? profile.name : (profile.display_name || profile.handle),
                    avatarUrl: profile.avatar_url,
                    audioUrl: post.media_url,
                    thumbnailUrl: post.thumbnail_url
                  });
                } else if (post.is_360) {
                  setIs360ViewerOpen(true);
                } else {
                  setIsFullscreenOpen(true);
                }
              }}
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
                post.thumbnail_url ? (
                  <img
                    src={post.thumbnail_url}
                    alt="Music cover art"
                    className="w-full h-full object-cover rounded-t-2xl"
                  />
                ) : (
                  <div className="h-full bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-teal-600/20 rounded-t-2xl flex items-center justify-center">
                    <Music className="h-12 w-12 text-primary/60" />
                  </div>
                )
              )}
              
              {/* Play overlay */}
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-t-2xl flex items-center justify-center">
                <Button 
                  size="lg" 
                  className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (post.type === 'music') {
                      playTrack({
                        id: post.id,
                        title: post.title || post.body || 'Untitled',
                        artist: isChannel ? profile.name : (profile.display_name || profile.handle),
                        avatarUrl: profile.avatar_url,
                        audioUrl: post.media_url,
                        thumbnailUrl: post.thumbnail_url
                      });
                    } else if (post.is_360) {
                      setIs360ViewerOpen(true);
                    } else {
                      setIsFullscreenOpen(true);
                    }
                  }}
                >
                  {post.is_360 ? <Globe className="h-6 w-6" /> : <Play className="h-6 w-6" />}
                </Button>
              </div>
            </div>
          )}

          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
            {/* Content Type Badge - Icon Only */}
            {post.is_360 ? (
              <Badge variant="secondary" className="bg-purple-500/90 text-white p-1.5" title="Immersive 360°">
                <Globe className="h-3 w-3" />
              </Badge>
            ) : post.type === 'video' ? (
              <Badge variant="secondary" className="bg-blue-500/90 text-white p-1.5" title="Video">
                <Video className="h-3 w-3" />
              </Badge>
            ) : (
              <Badge variant="secondary" className="bg-pink-500/90 text-white p-1.5" title="Music">
                <Music className="h-3 w-3" />
              </Badge>
            )}
            
            {/* AI Generated Badge */}
            {post.ai_generated && (
              <Badge variant="secondary" className="bg-cyan-500/90 text-white p-1.5" title="AI Generated">
                <Sparkles className="h-3 w-3" />
              </Badge>
            )}
            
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

        <CardContent className="flex-1 flex flex-col p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-base leading-tight mb-2 line-clamp-2">{post.title || post.body || 'Untitled'}</h3>
              
              <div 
                className="flex items-center space-x-2 mb-2 cursor-pointer" 
                onClick={() => window.location.href = isChannel ? `/channel/${profile.id}` : `/profile/${profile.handle}`}
              >
                <Avatar className="h-7 w-7 shrink-0">
                  <AvatarImage src={profile.avatar_url} />
                  <AvatarFallback>{isChannel ? profile.name?.[0] : (profile.display_name?.[0] || profile.handle?.[0] || 'U')}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-1">
                    <span className="font-medium text-xs truncate hover:underline">
                      {isChannel ? profile.name : (profile.display_name || profile.handle)}
                    </span>
                    {profile.is_verified && <Badge variant="secondary" className="h-3 px-1 text-[10px] shrink-0">✓</Badge>}
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
              
              <div className="flex gap-2 flex-wrap">
                {post.body && post.body !== post.title && (
                  <Button 
                    onClick={() => setIsDescriptionOpen(true)}
                    size="sm" 
                    variant="outline"
                    className="glass-card border-border/50 hover:bg-primary hover:text-primary-foreground h-7 text-xs px-2 mt-2"
                  >
                    <MessageSquare className="h-3 w-3 mr-1" />
                    Description
                  </Button>
                )}
                
                {albumInfo && (
                  <Button 
                    onClick={() => {
                      if (albumInfo.channelId) {
                        navigate(`/channel/${albumInfo.channelId}?tab=content&contentTab=music`);
                      } else {
                        navigate(`/profile/${profile.handle}?tab=content&contentTab=music`);
                      }
                    }}
                    size="sm" 
                    variant="outline"
                    className="glass-card border-border/50 hover:bg-primary hover:text-primary-foreground h-7 text-xs px-2 mt-2"
                  >
                    <Disc3 className="h-3 w-3 mr-1" />
                    Album: {albumInfo.title}
                  </Button>
                )}
              </div>
            </div>
            
            {canEditPost && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-popover z-50">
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

          <div className="flex items-center flex-wrap gap-2 mt-auto">
            <PostActions post={post} user={user} />
            <FollowButton targetUserId={profile.user_id} currentUser={user} />
            {canEditPost && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsEditDialogOpen(true)}
                className="ml-auto"
              >
                <Edit className="h-3 w-3 mr-1" />
                Edit
              </Button>
            )}
          </div>

          {/* Music Remixes Section - show for music posts or videos with AI soundtrack */}
          {(post.type === 'music' || (post.type === 'video' && post.soundtrack_url)) && (
            <Collapsible 
              open={isRemixesExpanded} 
              onOpenChange={setIsRemixesExpanded}
              className="mt-4 pt-4 border-t border-border/50"
            >
              <CollapsibleTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full flex items-center justify-between hover:bg-accent/50"
                >
                  <span className="flex items-center gap-2">
                    <Music className="h-4 w-4" />
                    Remixes
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isRemixesExpanded ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="pt-4">
                  <MusicRemixManager 
                    postId={post.id}
                    authorId={post.author_id}
                    currentUserId={user?.id}
                    originalAudioUrl={post.soundtrack_url || post.media_url || ''}
                    artistName={isChannel ? profile.name : (profile.display_name || profile.handle)}
                    artistAvatar={profile.avatar_url}
                    postTitle={post.title || post.body || 'Untitled'}
                  />
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}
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
            
            {/* Categories Section */}
            {post.category && (
              <div className="pt-4 border-t border-border/50">
                <h4 className="text-sm font-semibold mb-2">Categories</h4>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="text-xs">
                    {post.category}
                  </Badge>
                  {post.tags && post.tags.map((tag: string, index: number) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <EditPostDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        post={post}
        onPostUpdated={handleUpdatePost}
      />

      {/* 360 Content Viewer */}
      {post.is_360 && (
        <ContentViewer
          isOpen={is360ViewerOpen}
          onClose={() => setIs360ViewerOpen(false)}
          contentUrl={post.media_url}
          contentType={post.type}
          title={post.title || post.body || 'Untitled'}
          is360={true}
        />
      )}

      {/* Fullscreen Content Viewer */}
      {!post.is_360 && (
        <ContentViewer
          isOpen={isFullscreenOpen}
          onClose={() => setIsFullscreenOpen(false)}
          contentUrl={post.media_url}
          contentType={post.type}
          title={post.title || post.body || 'Untitled'}
          is360={false}
        />
      )}
    </>
  );
}