import { useState } from 'react';
import { Play, Pause, Maximize, Music, Star, Users, Lock, Crown, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import PostActions from '@/components/PostActions';
import FollowButton from '@/components/FollowButton';

interface VideoCardProps {
  post: any;
  profile: any;
  onWatchParty: () => void;
}

export default function VideoCard({ post, profile, onWatchParty }: VideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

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

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowVideo(true);
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleVideoEnd = () => {
    setShowVideo(false);
    setIsPlaying(false);
  };

  const handleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = document.createElement('video');
    video.src = post.media_url;
    video.controls = true;
    video.autoplay = true;
    video.requestFullscreen?.();
    document.body.appendChild(video);
    video.onended = () => document.body.removeChild(video);
    video.onpause = () => document.body.removeChild(video);
  };

  return (
    <Card className="glass-card glow-hover group cursor-pointer">
      <div className="relative">
        {post.type === 'video' ? (
          <div className="relative">
            {showVideo ? (
              // Show video player when playing
              <video
                src={post.media_url}
                className="w-full h-48 object-cover rounded-t-2xl"
                controls
                autoPlay
                onPause={handlePause}
                onEnded={handleVideoEnd}
                onPlay={() => setIsPlaying(true)}
              />
            ) : (
              // Show thumbnail when not playing
              <>
                {post.thumbnail_url ? (
                  <img
                    src={post.thumbnail_url}
                    alt="Video thumbnail"
                    className="w-full h-48 object-cover rounded-t-2xl"
                  />
                ) : (
                  <video
                    src={post.media_url}
                    className="w-full h-48 object-cover rounded-t-2xl"
                    muted
                    poster=""
                    onLoadedMetadata={(e) => {
                      const video = e.currentTarget;
                      video.currentTime = 1;
                    }}
                  />
                )}
                
                {/* Video Controls Overlay */}
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-t-2xl">
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                    <Button 
                      size="sm" 
                      className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                      onClick={handlePlay}
                    >
                      <Play className="h-3 w-3 mr-1" />
                      Play
                    </Button>
                    
                    <Button 
                      size="sm" 
                      className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                      onClick={handleFullscreen}
                    >
                      <Maximize className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="relative h-48 bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-teal-600/20 rounded-t-2xl flex items-center justify-center">
            <Music className="h-12 w-12 text-primary/60" />
            
            {/* Audio Controls Overlay */}
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-t-2xl">
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
                <Button 
                  size="sm" 
                  className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    const audio = new Audio(post.media_url);
                    audio.play();
                  }}
                >
                  <Play className="h-3 w-3 mr-1" />
                  Play
                </Button>
              </div>
            </div>
          </div>
        )}
        
        {/* Duration Badge */}
        {post.duration_seconds && (
          <Badge variant="secondary" className="absolute top-2 right-2 bg-black/60 text-white">
            <Clock className="h-3 w-3 mr-1" />
            {Math.floor(post.duration_seconds / 60)}:{(post.duration_seconds % 60).toString().padStart(2, '0')}
          </Badge>
        )}
        
        {/* Premium/Subscription Badges */}
        <div className="absolute top-2 left-2 flex space-x-1">
          {post.subscription_required && (
            <Badge variant="secondary" className="bg-yellow-500/80 text-white">
              <Crown className="h-3 w-3 mr-1" />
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
      
      <CardContent className="p-4">
        <div className="flex space-x-3">
          <Avatar className="h-10 w-10 ring-2 ring-primary/20">
            <AvatarImage src={profile.avatar_url} />
            <AvatarFallback>{profile.display_name?.[0] || profile.handle?.[0] || 'U'}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm line-clamp-2 mb-1 group-hover:text-primary transition-colors">
              {post.body || 'Untitled'}
            </h3>
            
            <div className="flex items-center space-x-1 text-xs text-muted-foreground mb-2">
              <span className="font-medium">{profile.display_name || profile.handle}</span>
              {profile.is_verified && (
                <Badge variant="secondary" className="bg-blue-500/20 text-blue-500 text-xs px-1 py-0">
                  ✓
                </Badge>
              )}
            </div>
            
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-1">
                  <Users className="h-3 w-3" />
                  <span>{formatViews(Math.floor(Math.random() * 50000))}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  <span>{(4 + Math.random()).toFixed(1)}</span>
                </div>
                {post.category && (
                  <Badge variant="outline" className="text-xs">
                    {post.category}
                  </Badge>
                )}
              </div>
              
              <span>{new Date(post.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/30">
          <PostActions 
            post={post} 
            user={null}
            onStartWatchParty={onWatchParty}
          />
          <FollowButton 
            targetUserId={profile.user_id}
            currentUser={null}
          />
        </div>
      </CardContent>
    </Card>
  );
}