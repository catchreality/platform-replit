import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Play, Filter, Clock, Star, Users, Lock, Crown, Music, Maximize, Video, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import PostActions from '@/components/PostActions';
import FollowButton from '@/components/FollowButton';
import DraggableVideoChat from '@/components/DraggableVideoChat';
import LiveStreamsGrid from '@/components/LiveStreamsGrid';

// Mock video data
const videos = [
  {
    id: 1,
    title: 'Holographic Art: The Future of Digital Expression',
    creator: {
      name: 'Alex Chen',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
      verified: true,
    },
    thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&h=400&fit=crop',
    duration: '12:34',
    views: 45200,
    rating: 4.8,
    category: 'Art',
    price: 0, // Free
    isSubscriptionRequired: false,
    uploadDate: '2 days ago',
  },
  {
    id: 2,
    title: 'AI-Generated Music: Breaking Creative Boundaries',
    creator: {
      name: 'Maya Rodriguez',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b723b6d3?w=400&h=400&fit=crop&crop=face',
      verified: false,
    },
    thumbnail: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop',
    duration: '8:45',
    views: 23100,
    rating: 4.6,
    category: 'Music',
    price: 299, // $2.99
    isSubscriptionRequired: false,
    uploadDate: '5 days ago',
  },
  {
    id: 3,
    title: 'Virtual Reality Storytelling Workshop',
    creator: {
      name: 'Digital Collective',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop&crop=face',
      verified: true,
    },
    thumbnail: 'https://images.unsplash.com/photo-1592478411213-6153e4ebc696?w=600&h=400&fit=crop',
    duration: '25:12',
    views: 15600,
    rating: 4.9,
    category: 'Education',
    price: 0,
    isSubscriptionRequired: true,
    uploadDate: '1 week ago',
  },
];

const categories = ['All', 'Sport', 'Music', 'Film', 'Art', 'Education', 'Comedy', 'Gaming', 'Technology', 'Podcasts', 'AI'];
const contentTypes = ['All Content', 'Video', 'Music', 'Immersive'];

export default function Watch() {
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['All']);
  const [selectedContentType, setSelectedContentType] = useState('All Content');
  const [customCategory, setCustomCategory] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [durationRange, setDurationRange] = useState([0, 180]); // Changed to 3 hours (180 minutes)
  const [showFreeOnly, setShowFreeOnly] = useState(false);
  const [includeSubscriptionContent, setIncludeSubscriptionContent] = useState(true);
  const [posts, setPosts] = useState<any[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isWatchPartyOpen, setIsWatchPartyOpen] = useState(false);
  const [selectedPostForWatchParty, setSelectedPostForWatchParty] = useState<any>(null);

  useEffect(() => {
    // Set up auth listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    loadPosts();

    return () => subscription.unsubscribe();
  }, []);

  const loadPosts = async () => {
    try {
      setLoading(true);
      
      // Fetch posts with media
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .in('type', ['video', 'music'])
        .not('media_url', 'is', null)
        .order('created_at', { ascending: false });

      if (postsError) throw postsError;

      // Get unique author IDs
      const authorIds = [...new Set(postsData?.map(post => post.author_id) || [])];
      
      // Fetch profiles for these authors
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', authorIds);

      if (profilesError) throw profilesError;

      // Create profiles lookup
      const profilesLookup = profilesData?.reduce((acc, profile) => {
        acc[profile.user_id] = profile;
        return acc;
      }, {} as Record<string, any>) || {};

      setPosts(postsData || []);
      setProfiles(profilesLookup);
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter posts based on selected filters
  useEffect(() => {
    let filtered = [...posts];

    // Filter by content type
    if (selectedContentType !== 'All Content') {
      if (selectedContentType === 'Video') {
        filtered = filtered.filter(post => post.type === 'video');
      } else if (selectedContentType === 'Music') {
        filtered = filtered.filter(post => post.type === 'music');
      } else if (selectedContentType === 'Immersive') {
        // Filter for content with 360 or 180 metadata (VR/AR content)
        filtered = filtered.filter(post => 
          post.body?.toLowerCase().includes('360') || 
          post.body?.toLowerCase().includes('180') ||
          post.body?.toLowerCase().includes('vr') ||
          post.body?.toLowerCase().includes('ar') ||
          post.tags?.some((tag: string) => 
            tag.toLowerCase().includes('360') || 
            tag.toLowerCase().includes('180') ||
            tag.toLowerCase().includes('vr') ||
            tag.toLowerCase().includes('ar')
          )
        );
      }
    }

    // Filter by categories (multiple selection)
    if (!selectedCategories.includes('All') && selectedCategories.length > 0) {
      filtered = filtered.filter(post => 
        selectedCategories.some(cat => 
          post.category?.toLowerCase() === cat.toLowerCase()
        )
      );
    }

    // Filter by price
    if (showFreeOnly) {
      filtered = filtered.filter(post => post.price_cents === 0 && !post.subscription_required);
    }

    if (!includeSubscriptionContent) {
      filtered = filtered.filter(post => !post.subscription_required);
    }

    // Sort posts
    if (sortBy === 'recent') {
      filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (sortBy === 'popular') {
      filtered.sort((a, b) => (b.like_count || 0) - (a.like_count || 0));
    }

    setFilteredPosts(filtered);
  }, [posts, selectedContentType, selectedCategories, showFreeOnly, includeSubscriptionContent, sortBy]);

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

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gradient mb-2">
              Watch
            </h1>
            <p className="text-muted-foreground">
              Discover amazing content from creators around the world
            </p>
          </div>
          
          <Button
            onClick={() => setIsWatchPartyOpen(true)}
            className="bg-gradient-to-r from-primary to-secondary hover:from-primary/80 hover:to-secondary/80"
          >
            <Video className="h-4 w-4 mr-2" />
            Start Watch Party
          </Button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Filters Sidebar */}
        <div className="lg:w-80">
          <Card className="glass-card sticky top-24">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <Filter className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Filters</h3>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Content Type Filter */}
              <div>
                <label className="text-sm font-medium mb-3 block">Content Type</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {contentTypes.map((type) => (
                    <Badge
                      key={type}
                      variant={selectedContentType === type ? "default" : "outline"}
                      className={`cursor-pointer interactive ${
                        selectedContentType === type 
                          ? 'bg-primary text-primary-foreground' 
                          : 'hover:bg-primary hover:text-primary-foreground'
                      }`}
                      onClick={() => setSelectedContentType(type)}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Categories */}
              <div>
                <label className="text-sm font-medium mb-3 block">Categories (Multiple Selection)</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {categories.map((category) => {
                    const isSelected = selectedCategories.includes(category);
                    return (
                      <Badge
                        key={category}
                        variant={isSelected ? "default" : "outline"}
                        className={`cursor-pointer interactive ${
                          isSelected 
                            ? 'bg-primary text-primary-foreground' 
                            : 'hover:bg-primary hover:text-primary-foreground'
                        }`}
                        onClick={() => {
                          if (category === 'All') {
                            setSelectedCategories(['All']);
                          } else {
                            setSelectedCategories(prev => {
                              const newCategories = prev.filter(c => c !== 'All');
                              if (isSelected) {
                                const filtered = newCategories.filter(c => c !== category);
                                return filtered.length === 0 ? ['All'] : filtered;
                              } else {
                                return [...newCategories, category];
                              }
                            });
                          }
                        }}
                      >
                        {category}
                      </Badge>
                    );
                  })}
                </div>
                <Input
                  placeholder="Or type custom category..."
                  value={customCategory}
                  onChange={(e) => {
                    setCustomCategory(e.target.value);
                    if (e.target.value) {
                      setSelectedCategories(prev => {
                        const newCategories = prev.filter(c => c !== 'All');
                        return [...newCategories, e.target.value];
                      });
                    }
                  }}
                  className="glass-card border-border/50"
                />
              </div>

              {/* Sort By */}
              <div>
                <label className="text-sm font-medium mb-3 block">Sort By</label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="glass-card border-border/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recent">Most Recent</SelectItem>
                    <SelectItem value="popular">Most Popular</SelectItem>
                    <SelectItem value="trending">Trending</SelectItem>
                    <SelectItem value="rating">Highest Rated</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Duration */}
              <div>
                <label className="text-sm font-medium mb-3 block">
                  Duration (minutes): {durationRange[0]} - {durationRange[1] === 180 ? '3+ hours' : durationRange[1]}
                </label>
                <Slider
                  value={durationRange}
                  onValueChange={setDurationRange}
                  max={180}
                  min={0}
                  step={1}
                  className="w-full"
                />
              </div>

              {/* Price Filters */}
              <div>
                <label className="text-sm font-medium mb-3 block">Price</label>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="free-only" 
                      checked={showFreeOnly}
                      onCheckedChange={(checked) => setShowFreeOnly(checked === true)}
                    />
                    <label htmlFor="free-only" className="text-sm">Free only</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="include-subscription" 
                      checked={includeSubscriptionContent}
                      onCheckedChange={(checked) => setIncludeSubscriptionContent(checked === true)}
                    />
                    <label htmlFor="include-subscription" className="text-sm">Include subscription content</label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Videos Grid */}
        <div className="flex-1">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading videos...</p>
            </div>
          ) : (
            <>
              {/* Live Streams Section */}
              <div className="mb-8">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Radio className="h-5 w-5 text-red-500" />
                  Live Streams
                </h2>
                <LiveStreamsGrid />
              </div>

              {/* Regular Content */}
              {filteredPosts.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">No content found matching your filters</p>
                  <p className="text-sm text-muted-foreground">Try adjusting your filters or upload some content!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredPosts.map((post) => {
                    const profile = profiles[post.author_id];
                    if (!profile) return null;
                    
                    return (
                      <Card key={post.id} className="glass-card glow-hover group cursor-pointer">
                        <div className="relative">
                          {post.type === 'video' ? (
                            <div className="relative">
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
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      // Create and show video player
                                      const video = document.createElement('video');
                                      video.src = post.media_url;
                                      video.controls = true;
                                      video.autoplay = true;
                                      video.className = 'w-full h-48 object-cover rounded-t-2xl';
                                      e.currentTarget.parentElement?.parentElement?.replaceWith(video);
                                    }}
                                  >
                                    <Play className="h-3 w-3 mr-1" />
                                    Play
                                  </Button>
                                  
                                  <Button 
                                    size="sm" 
                                    className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      // Implement fullscreen
                                      const video = document.createElement('video');
                                      video.src = post.media_url;
                                      video.controls = true;
                                      video.autoplay = true;
                                      video.requestFullscreen();
                                      document.body.appendChild(video);
                                      video.onended = () => document.body.removeChild(video);
                                    }}
                                  >
                                    <Maximize className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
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

                          {/* Duration badge */}
                          {post.duration_seconds && (
                            <Badge className="absolute top-2 right-2 bg-black/70 text-white text-xs">
                              <Clock className="h-3 w-3 mr-1" />
                              {Math.floor(post.duration_seconds / 60)}:{(post.duration_seconds % 60).toString().padStart(2, '0')}
                            </Badge>
                          )}
                        </div>

                        <CardContent className="p-4 space-y-3">
                          <div>
                            <h3 className="font-semibold line-clamp-2 text-sm mb-1">
                              {post.body?.slice(0, 60)}...
                            </h3>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>{formatViews(post.like_count || 0)} likes</span>
                              <span>{new Date(post.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src={profile?.avatar_url} />
                                <AvatarFallback className="text-xs">
                                  {profile?.display_name?.charAt(0) || profile?.handle?.charAt(0) || '?'}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs text-muted-foreground truncate">
                                {profile?.display_name || profile?.handle}
                              </span>
                              {profile?.is_verified && (
                                <Crown className="h-3 w-3 text-yellow-500" />
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              {post.category && (
                                <Badge variant="outline" className="text-xs">
                                  {post.category}
                                </Badge>
                              )}
                              <FollowButton 
                                targetUserId={post.author_id}
                                currentUser={user}
                                size="sm"
                              />
                            </div>
                          </div>

                          {/* Pricing info */}
                          <div className="flex items-center justify-between text-xs">
                            {post.subscription_required ? (
                              <Badge variant="secondary" className="bg-purple-500/20 text-purple-600">
                                <Lock className="h-3 w-3 mr-1" />
                                Subscribers only
                              </Badge>
                            ) : post.price_cents > 0 ? (
                              <Badge variant="secondary" className="bg-green-500/20 text-green-600">
                                {formatPrice(post.price_cents)}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-green-600 border-green-600/20">
                                Free
                              </Badge>
                            )}

                            <PostActions 
                              post={post} 
                              user={user} 
                              onStartWatchParty={(selectedPost) => {
                                setSelectedPostForWatchParty(selectedPost);
                                setIsWatchPartyOpen(true);
                              }} 
                            />
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* Load More */}
          {!loading && posts.length > 0 && (
            <div className="text-center mt-8">
              <Button variant="outline" size="lg" className="glass-card border-border/50">
                Load More Videos
              </Button>
            </div>
          )}
        </div>
      </div>
      
      <DraggableVideoChat
        isOpen={isWatchPartyOpen}
        selectedPost={selectedPostForWatchParty}
        onClose={() => {
          setIsWatchPartyOpen(false);
          setSelectedPostForWatchParty(null);
        }}
      />
    </div>
  );
}