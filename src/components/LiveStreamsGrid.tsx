import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Play, Users, Radio, Lock, DollarSign, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { toast } from 'sonner';

interface LiveStream {
  id: string;
  title: string;
  description: string;
  viewer_count: number;
  status: string;
  category: string;
  pay_per_view: boolean;
  price_cents: number;
  subscription_required: boolean;
  author_id: string;
  profiles: {
    display_name: string;
    handle: string;
    avatar_url: string;
  };
}

export default function LiveStreamsGrid() {
  const [liveStreams, setLiveStreams] = useState<LiveStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const { isAdmin } = useIsAdmin();

  useEffect(() => {
    loadLiveStreams();
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUserId(user?.id || null);
  };

  const loadLiveStreams = async () => {
    try {
      // Fetch live streams first
      const { data: streamsData, error: streamsError } = await supabase
        .from('live_streams')
        .select('*')
        .eq('status', 'live')
        .order('viewer_count', { ascending: false })
        .limit(6);

      if (streamsError) throw streamsError;

      if (streamsData && streamsData.length > 0) {
        // Get unique author IDs
        const authorIds = [...new Set(streamsData.map(stream => stream.author_id))];
        
        // Fetch profiles for these authors
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, display_name, handle, avatar_url')
          .in('user_id', authorIds);

        if (profilesError) throw profilesError;

        // Create profiles lookup
        const profilesLookup = profilesData?.reduce((acc, profile) => {
          acc[profile.user_id] = profile;
          return acc;
        }, {} as Record<string, any>) || {};

        // Combine streams with profile data
        const streamsWithProfiles = streamsData.map(stream => ({
          ...stream,
          profiles: profilesLookup[stream.author_id] || {
            display_name: 'Unknown User',
            handle: 'unknown',
            avatar_url: null
          }
        }));

        setLiveStreams(streamsWithProfiles);
      } else {
        setLiveStreams([]);
      }
    } catch (error) {
      console.error('Error loading live streams:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="glass-card animate-pulse">
            <CardContent className="p-4">
              <div className="aspect-video bg-muted rounded-lg mb-3"></div>
              <div className="h-4 bg-muted rounded mb-2"></div>
              <div className="h-3 bg-muted rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (liveStreams.length === 0) {
    return (
      <div className="text-center py-8 border border-dashed border-border/50 rounded-lg">
        <Radio className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-muted-foreground">No live streams at the moment</p>
        <p className="text-sm text-muted-foreground">Check back later or start your own stream!</p>
      </div>
    );
  }

  const formatPrice = (cents: number) => {
    if (cents === 0) return 'Free';
    return `$${(cents / 100).toFixed(2)}`;
  };

  const handleDeleteStream = async (streamId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm('Are you sure you want to delete this live stream?')) {
      return;
    }

    try {
      // Delete any featured posts associated with this stream
      await supabase
        .from('posts')
        .delete()
        .eq('embed_url', streamId)
        .eq('content_type', 'video');

      // Delete the stream
      const { error } = await supabase
        .from('live_streams')
        .delete()
        .eq('id', streamId);

      if (error) throw error;

      toast.success('Live stream deleted');
      loadLiveStreams();
    } catch (error) {
      console.error('Error deleting stream:', error);
      toast.error('Failed to delete stream');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {liveStreams.map((stream) => (
        <Card key={stream.id} className="glass-card glow-hover group cursor-pointer">
          <CardContent className="p-0">
            <div className="relative">
              {/* Live Stream Thumbnail/Preview */}
              <div className="aspect-video bg-gradient-to-br from-red-500/20 via-red-600/10 to-red-700/20 rounded-t-2xl flex items-center justify-center relative overflow-hidden">
                {/* Live indicator */}
                <Badge className="absolute top-3 left-3 bg-red-500 text-white animate-pulse">
                  <Radio className="h-3 w-3 mr-1" />
                  LIVE
                </Badge>

                {/* Viewer count */}
                <Badge variant="secondary" className="absolute top-3 right-3 bg-black/50 text-white">
                  <Users className="h-3 w-3 mr-1" />
                  {stream.viewer_count || 0}
                </Badge>

                {/* Delete button for owners and admins */}
                {(isAdmin || currentUserId === stream.author_id) && (
                  <Button
                    size="sm"
                    variant="destructive"
                    className="absolute bottom-3 right-3 z-10"
                    onClick={(e) => handleDeleteStream(stream.id, e)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}

                {/* Play button overlay */}
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-t-2xl">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Link to={`/stream/${stream.id}`}>
                      <Button 
                        size="lg" 
                        className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm border border-white/20"
                      >
                        <Play className="h-5 w-5 mr-2" />
                        Watch Live
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Animated background effect */}
                <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 via-transparent to-red-600/10 animate-pulse"></div>
                
                {/* Stream preview placeholder */}
                <div className="text-center text-white/80">
                  <Radio className="h-12 w-12 mx-auto mb-2 animate-pulse" />
                  <p className="text-sm font-medium">Live Stream</p>
                </div>
              </div>

              {/* Stream Info */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-semibold line-clamp-2 text-sm mb-1">
                    {stream.title}
                  </h3>
                  {stream.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {stream.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={stream.profiles?.avatar_url} />
                      <AvatarFallback className="text-xs">
                        {stream.profiles?.display_name?.charAt(0) || 
                         stream.profiles?.handle?.charAt(0) || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs text-muted-foreground truncate">
                      {stream.profiles?.display_name || stream.profiles?.handle}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {stream.category && (
                      <Badge variant="outline" className="text-xs">
                        {stream.category}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Monetization indicators */}
                <div className="flex items-center gap-2 text-xs">
                  {stream.subscription_required && (
                    <Badge variant="secondary" className="text-xs">
                      <Lock className="h-3 w-3 mr-1" />
                      Subscribers only
                    </Badge>
                  )}
                  {stream.pay_per_view && (
                    <Badge variant="secondary" className="text-xs bg-green-500/20 text-green-600">
                      <DollarSign className="h-3 w-3 mr-1" />
                      {formatPrice(stream.price_cents)}
                    </Badge>
                  )}
                  {!stream.subscription_required && !stream.pay_per_view && (
                    <Badge variant="outline" className="text-xs text-green-600 border-green-600/20">
                      Free
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}