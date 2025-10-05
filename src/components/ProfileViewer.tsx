import React, { useState, useEffect } from 'react';
import { X, MapPin, LinkIcon, Calendar, Shield, MessageCircle, UserPlus, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import FollowButton from './FollowButton';
import ConnectionButton from './ConnectionButton';
import ConvertToChannelForm from './ConvertToChannelForm';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import type { User } from '@supabase/supabase-js';

interface ProfileViewerProps {
  isOpen: boolean;
  onClose: () => void;
  profileId: string;
  hotspotMedia?: string;
  hotspotTitle?: string;
  hotspotDescription?: string;
}

interface Profile {
  id: string;
  user_id: string;
  handle: string;
  display_name?: string;
  bio?: string;
  location?: string;
  website_url?: string;
  avatar_url?: string;
  banner_url?: string;
  is_verified: boolean;
  created_at: string;
}

interface Post {
  id: string;
  type: string;
  body?: string;
  media_url?: string;
  like_count: number;
  comment_count: number;
  created_at: string;
}

const ProfileViewer: React.FC<ProfileViewerProps> = ({ 
  isOpen, 
  onClose, 
  profileId,
  hotspotMedia,
  hotspotTitle,
  hotspotDescription
}) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen && profileId) {
      loadProfile();
    }
  }, [isOpen, profileId]);

  useEffect(() => {
    // Get current user
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setCurrentUser(session?.user ?? null);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    try {
      // Load profile data
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', profileId)
        .single();

      if (profileData) {
        setProfile(profileData);
        
        // Only load recent posts if no hotspot media is provided
        if (!hotspotMedia) {
          const { data: postsData } = await supabase
            .from('posts')
            .select('*')
            .eq('author_id', profileId)
            .order('created_at', { ascending: false })
            .limit(3);

          setPosts(postsData || []);
        }

        // Load follow counts
        const { data: followers } = await supabase
          .from('follows')
          .select('id')
          .eq('following_id', profileId);
        
        const { data: following } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', profileId);

        setFollowerCount(followers?.length || 0);
        setFollowingCount(following?.length || 0);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewFullProfile = () => {
    if (profile) {
      navigate(`/profile/${profile.handle}`);
      onClose();
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  if (loading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl w-full max-h-[80vh] overflow-hidden glass-card">
          <div className="animate-pulse p-6">
            <div className="h-6 bg-muted rounded w-1/3 mb-4"></div>
            <div className="flex items-center space-x-4 mb-4">
              <div className="h-16 w-16 bg-muted rounded-full"></div>
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded w-32"></div>
                <div className="h-3 bg-muted rounded w-24"></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-3 bg-muted rounded w-full"></div>
              <div className="h-3 bg-muted rounded w-3/4"></div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl w-full max-h-[80vh] overflow-auto glass-card p-0">
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>

          {/* Banner */}
          <div className="h-32 bg-gradient-to-r from-primary/20 to-secondary/20 relative overflow-hidden rounded-t-2xl">
            {profile.banner_url ? (
              <img 
                src={profile.banner_url} 
                alt="Profile banner" 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-primary/30 to-secondary/30" />
            )}
          </div>

          <div className="p-6 -mt-8 relative">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16 border-4 border-background">
                  <AvatarImage src={profile.avatar_url} alt={profile.display_name || profile.handle} />
                  <AvatarFallback className="text-lg">
                    {(profile.display_name || profile.handle).charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold">
                      {profile.display_name || profile.handle}
                    </h2>
                    {profile.is_verified && (
                      <Badge variant="secondary" className="bg-primary/10">
                        <Shield className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground">@{profile.handle}</p>
                </div>
              </div>
              
              {/* Back to my profile button */}
              {currentUser && currentUser.id !== profile.user_id && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/profile')}
                  className="shrink-0"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Back to My Profile
                </Button>
              )}
            </div>

            {/* Bio */}
            {profile.bio && (
              <p className="text-sm mb-4">{profile.bio}</p>
            )}

            {/* Location and website */}
            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
              {profile.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {profile.location}
                </div>
              )}
              {profile.website_url && (
                <div className="flex items-center gap-1">
                  <LinkIcon className="h-3 w-3" />
                  <a href={profile.website_url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {profile.website_url}
                  </a>
                </div>
              )}
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Joined {formatDistanceToNow(new Date(profile.created_at))} ago
              </div>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-6 text-sm mb-4">
              <div><strong>{followingCount}</strong> Following</div>
              <div><strong>{formatNumber(followerCount)}</strong> Followers</div>
              <div><strong>{posts.length}</strong> Posts</div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 mb-6 flex-wrap">
              {currentUser && currentUser.id !== profile.user_id && (
                <>
                  <FollowButton targetUserId={profile.user_id} currentUser={currentUser} />
                  <ConnectionButton targetUserId={profile.user_id} currentUser={currentUser} />
                </>
              )}
              <Button variant="outline" onClick={handleViewFullProfile}>
                View Full Profile
              </Button>
              
              {/* Admin-only Convert to Channel button when viewing another user's profile */}
              {isAdmin && currentUser && currentUser.id !== profile.user_id && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="glass-card border-border/50">
                      <Video className="h-4 w-4 mr-2" />
                      Convert to Channel
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="glass-card">
                    <DialogHeader>
                      <DialogTitle>Convert Profile to Channel</DialogTitle>
                    </DialogHeader>
                    <ConvertToChannelForm profile={profile} />
                  </DialogContent>
                </Dialog>
              )}
            </div>

            {/* Hotspot media or recent posts */}
            {hotspotMedia ? (
              <div>
                <h3 className="font-semibold mb-3">Hotspot</h3>
                <Card className="glass-card">
                  <CardContent className="p-4">
                    {hotspotTitle && (
                      <h4 className="text-lg font-semibold mb-2">{hotspotTitle}</h4>
                    )}
                    {hotspotDescription && (
                      <p className="text-sm text-muted-foreground mb-3">{hotspotDescription}</p>
                    )}
                    <div className="rounded-lg overflow-hidden">
                      {hotspotMedia.includes('.mp4') || hotspotMedia.includes('.webm') || hotspotMedia.includes('.mov') ? (
                        <video 
                          src={hotspotMedia} 
                          className="w-full h-64 object-cover"
                          controls
                        />
                      ) : (
                        <img 
                          src={hotspotMedia} 
                          alt="Hotspot media"
                          className="w-full h-64 object-cover"
                        />
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : posts.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3">Recent Posts</h3>
                <div className="space-y-3">
                  {posts.map((post) => (
                    <Card key={post.id} className="glass-card">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={profile.avatar_url} alt={profile.display_name || profile.handle} />
                            <AvatarFallback className="text-xs">
                              {(profile.display_name || profile.handle).charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                              <span className="font-medium text-foreground">{profile.display_name || profile.handle}</span>
                              <span>·</span>
                              <span>{formatDistanceToNow(new Date(post.created_at))}</span>
                            </div>
                            {post.body && (
                              <p className="text-sm mb-2 line-clamp-3">{post.body}</p>
                            )}
                            {post.media_url && (
                              <div className="rounded-lg overflow-hidden mb-2">
                                <img 
                                  src={post.media_url} 
                                  alt="Post media"
                                  className="w-full h-32 object-cover"
                                />
                              </div>
                            )}
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>{post.like_count} likes</span>
                              <span>{post.comment_count} comments</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProfileViewer;