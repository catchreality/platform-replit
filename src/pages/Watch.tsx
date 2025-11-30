import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Play, Filter, Clock, Star, Users, Lock, Crown, Music, Maximize, Video, Radio, Pause, ChevronDown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import PostActions from '@/components/PostActions';
import FollowButton from '@/components/FollowButton';
import { useWatchParty } from '@/contexts/WatchPartyContext';
import LiveStreamsGrid from '@/components/LiveStreamsGrid';
import VideoCard from '@/components/VideoCard';
import { ChannelsSection } from '@/components/ChannelsSection';
import LiveStreamDialog from '@/components/LiveStreamDialog';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import FeedFilterDialog, { FeedPreferences, PreferenceGroup } from '@/components/FeedFilterDialog';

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

const videoCategories = ['All', 'Sport', 'Film', 'Documentary', 'Art', 'Education', 'Dance', 'Comedy', 'Travel', 'Gaming', 'Technology', 'Showreels', 'Events', 'Corporate', 'Podcasts', 'AI'];
const musicCategories = ['All', 'Pop', 'Rock', 'Hip-Hop', 'EDM', 'R&B/Soul', 'Country', 'Latin', 'Reggae', 'Afrobeats', 'Jazz', 'Blues', 'Classical', 'Folk/Acoustic', 'Metal', 'Punk', 'Indie/Alternative'];
const contentTypes = ['All Content', 'Video', 'Music', 'Immersive', 'Live Stream'];

export default function Watch() {
  const { openWatchParty } = useWatchParty();
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['All']);
  const [selectedContentType, setSelectedContentType] = useState('All Content');
  const [customCategory, setCustomCategory] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [durationRange, setDurationRange] = useState([0, 180]); // Changed to 3 hours (180 minutes)
  const [showFreeOnly, setShowFreeOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const POSTS_PER_PAGE = 12;
  const [includeSubscriptionContent, setIncludeSubscriptionContent] = useState(true);
  const [posts, setPosts] = useState<any[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const { isAdmin } = useIsAdmin();
  const [isFilterDialogOpen, setIsFilterDialogOpen] = useState(false);
  const [feedPreferences, setFeedPreferences] = useState<FeedPreferences>({
    favoriteChannels: false,
    recent: true,
    popular: false,
    following: false,
    followers: false,
    categories: []
  });
  const [savedPreferenceGroups, setSavedPreferenceGroups] = useState<PreferenceGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);
  const [dragOverPostId, setDragOverPostId] = useState<string | null>(null);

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
    if (user?.id) {
      loadPreferenceGroups(user.id);
    }

    return () => subscription.unsubscribe();
  }, [user?.id]);

  const loadPreferenceGroups = async (userId: string) => {
    const { data, error } = await supabase
      .from('feed_preference_groups')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading preference groups:', error);
      return;
    }

    setSavedPreferenceGroups(data.map(group => ({
      id: group.id,
      name: group.name,
      preferences: group.preferences as unknown as FeedPreferences
    })));
  };

  const loadPosts = async (loadMore = false) => {
    try {
      setLoading(true);
      
      const currentPage = loadMore ? page + 1 : 0;
      const from = currentPage * POSTS_PER_PAGE;
      const to = from + POSTS_PER_PAGE - 1;
      
      // Fetch posts with media from create page only that are marked for watch page
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .in('type', ['video', 'music'])
        .eq('uploaded_from', 'create_page')
        .eq('post_to_watch', true)
        .not('media_url', 'is', null)
        .order('display_order', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, to);

      if (postsError) throw postsError;

      // Fetch live streams that should show on watch page
      const { data: streamsData, error: streamsError } = await supabase
        .from('live_streams')
        .select('*')
        .eq('show_on_watch', true)
        .in('status', ['active', 'inactive', 'ended'])
        .order('created_at', { ascending: false });

      if (streamsError) throw streamsError;

      // Transform streams to look like posts
      const streamPosts = streamsData?.map(stream => ({
        id: stream.id,
        type: 'live_stream',
        author_id: stream.author_id,
        title: stream.title,
        body: stream.description,
        category: stream.category,
        media_url: null,
        embed_url: stream.id,
        created_at: stream.created_at,
        like_count: 0,
        comment_count: 0,
        visibility: stream.visibility,
        subscription_required: stream.subscription_required,
        price_cents: stream.price_cents,
        display_order: 0,
        status: stream.status,
        channel_id: null // Streams don't have channel_id in this context
      })) || [];

      // Combine posts and streams
      const allContent = [...(postsData || []), ...streamPosts];

      // Get unique author IDs and channel IDs
      const authorIds = [...new Set(allContent?.map(post => post.author_id) || [])];
      const channelIds = [...new Set(allContent?.filter(post => post.channel_id).map(post => post.channel_id) || [])];
      
      // Fetch profiles for these authors
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', authorIds);

      if (profilesError) throw profilesError;

      // Fetch channels if any posts have channel_id
      let channelsData: any[] = [];
      if (channelIds.length > 0) {
        const { data, error: channelsError } = await supabase
          .from('channels')
          .select('*')
          .in('id', channelIds);

        if (!channelsError && data) {
          channelsData = data;
        }
      }

      // Create profiles lookup
      const profilesLookup = profilesData?.reduce((acc, profile) => {
        acc[profile.user_id] = profile;
        return acc;
      }, {} as Record<string, any>) || {};

      // Create channels lookup
      const channelsLookup = channelsData.reduce((acc, channel) => {
        acc[channel.id] = channel;
        return acc;
      }, {} as Record<string, any>);

      // Merge channel info into profiles for posts with channel_id
      const enhancedProfiles = { ...profilesLookup };
      allContent?.forEach(post => {
        if (post.channel_id && channelsLookup[post.channel_id]) {
          enhancedProfiles[`channel_${post.channel_id}`] = channelsLookup[post.channel_id];
        }
      });

      // Check if we have more posts to load
      const hasMorePosts = postsData && postsData.length === POSTS_PER_PAGE;
      setHasMore(hasMorePosts || false);

      // Append or replace posts based on loadMore flag
      if (loadMore) {
        setPosts(prev => [...prev, ...(allContent || [])]);
        setPage(currentPage);
      } else {
        setPosts(allContent || []);
        setPage(0);
      }
      
      setProfiles(enhancedProfiles);
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePostUpdated = async (postId: string, updates: any) => {
    const { error } = await supabase
      .from('posts')
      .update(updates)
      .eq('id', postId);

    if (error) throw error;
    
    // Reload posts to reflect changes
    await loadPosts();
  };

  const handleDragStart = (e: React.DragEvent, postId: string) => {
    setDraggedPostId(postId);
    e.dataTransfer.effectAllowed = 'move';
    // Add some visual feedback
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '0.5';
    }
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedPostId(null);
    setDragOverPostId(null);
    // Reset opacity
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '1';
    }
  };

  const handleDragOver = (e: React.DragEvent, postId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverPostId(postId);
  };

  const handleDragLeave = () => {
    setDragOverPostId(null);
  };

  const handleDrop = async (e: React.DragEvent, targetPostId: string) => {
    e.preventDefault();
    
    if (!draggedPostId || draggedPostId === targetPostId) {
      setDraggedPostId(null);
      setDragOverPostId(null);
      return;
    }

    const draggedIndex = filteredPosts.findIndex(p => p.id === draggedPostId);
    const targetIndex = filteredPosts.findIndex(p => p.id === targetPostId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    // Reorder the posts
    const newPosts = [...filteredPosts];
    const [draggedPost] = newPosts.splice(draggedIndex, 1);
    newPosts.splice(targetIndex, 0, draggedPost);

    // Update display_order for all affected posts
    const updates = newPosts.map((post, index) => ({
      id: post.id,
      display_order: newPosts.length - index // Higher number = higher position
    }));

    // Update all posts in database
    for (const update of updates) {
      await supabase
        .from('posts')
        .update({ display_order: update.display_order })
        .eq('id', update.id);
    }

    setDraggedPostId(null);
    setDragOverPostId(null);
    await loadPosts();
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
      } else if (selectedContentType === 'Live Stream') {
        filtered = filtered.filter(post => post.type === 'live_stream');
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

    // Filter by duration (convert minutes to seconds)
    const minDurationSeconds = durationRange[0] * 60;
    const maxDurationSeconds = durationRange[1] * 60;
    filtered = filtered.filter(post => {
      // Only skip duration filtering for live streams or if duration filter is at maximum
      if (post.type === 'live_stream') {
        return true;
      }
      // If post doesn't have duration info, only show it when filter is at maximum
      if (post.duration_seconds === null || post.duration_seconds === undefined) {
        return durationRange[1] === 180;
      }
      return post.duration_seconds >= minDurationSeconds && post.duration_seconds <= maxDurationSeconds;
    });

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
  }, [posts, selectedContentType, selectedCategories, showFreeOnly, includeSubscriptionContent, sortBy, durationRange]);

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

  const applyPreferenceGroup = (group: PreferenceGroup) => {
    setFeedPreferences(group.preferences);
    setActiveGroupId(group.id);
    
    // Apply the preferences to the filters
    if (group.preferences.categories.length > 0) {
      setSelectedCategories(group.preferences.categories);
    } else {
      setSelectedCategories(['All']);
    }
    
    // Update sort based on preferences
    if (group.preferences.recent) {
      setSortBy('recent');
    } else if (group.preferences.popular) {
      setSortBy('popular');
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gradient mb-2">
              Watch
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Discover amazing content from creators around the world
            </p>
          </div>
          
          <div className="flex gap-2 flex-wrap">
            <Button
              onClick={() => setIsFilterDialogOpen(true)}
              variant="outline"
              className="gap-2 flex-1 md:flex-none"
            >
              <Filter className="h-4 w-4" />
              <span className="hidden sm:inline">Preferences</span>
            </Button>
          </div>
        </div>

        {/* Saved Preference Groups Buttons */}
        {savedPreferenceGroups.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant={activeGroupId === null ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setActiveGroupId(null);
                setSelectedCategories(['All']);
                setSortBy('recent');
              }}
              className="gap-2"
            >
              <Sparkles className="h-3 w-3" />
              All Content
            </Button>
            {savedPreferenceGroups.map((group) => (
              <Button
                key={group.id}
                variant={activeGroupId === group.id ? "default" : "outline"}
                size="sm"
                onClick={() => applyPreferenceGroup(group)}
                className="gap-2"
              >
                {group.name}
              </Button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Filters Sidebar */}
        <div className="lg:w-80 w-full space-y-6">
          {/* Channels Section */}
          <Card className="glass-card">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <Video className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Channels</h3>
              </div>
            </CardHeader>
            <CardContent>
              <ChannelsSection />
            </CardContent>
          </Card>

          {/* Filters Card */}
          <Card className="glass-card lg:sticky lg:top-24">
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
              <Collapsible open={isCategoriesOpen} onOpenChange={setIsCategoriesOpen}>
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-center justify-between w-full">
                    <label className="text-sm font-medium">Categories (Multiple Selection)</label>
                    <ChevronDown className={`h-4 w-4 transition-transform ${isCategoriesOpen ? 'rotate-180' : ''}`} />
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <div className="flex flex-wrap gap-2 mb-3">
                    {(selectedContentType === 'Music' ? musicCategories : videoCategories).map((category) => {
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
                </CollapsibleContent>
              </Collapsible>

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
                  {filteredPosts.map((post, index) => {
                    // Use channel info if post is assigned to a channel, otherwise use author profile
                    const displayProfile = post.channel_id && profiles[`channel_${post.channel_id}`]
                      ? profiles[`channel_${post.channel_id}`]
                      : profiles[post.author_id];
                    
                    if (!displayProfile) return null;
                    
                    const isDragging = draggedPostId === post.id;
                    const isDragOver = dragOverPostId === post.id;
                    
                    return (
                      <div 
                        key={post.id} 
                        className={`relative transition-all ${
                          isDragging ? 'opacity-50' : ''
                        } ${
                          isDragOver ? 'ring-2 ring-primary scale-105' : ''
                        }`}
                        draggable={isAdmin}
                        onDragStart={(e) => isAdmin && handleDragStart(e, post.id)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => isAdmin && handleDragOver(e, post.id)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => isAdmin && handleDrop(e, post.id)}
                      >
                        <VideoCard 
                          post={post} 
                          profile={displayProfile}
                          currentUser={user}
                          onPostUpdated={handlePostUpdated}
                          isChannel={!!post.channel_id}
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Load More */}
              {!loading && hasMore && posts.length > 0 && (
                <div className="text-center mt-8">
                  <Button 
                    variant="outline" 
                    size="lg" 
                    className="glass-card border-border/50"
                    onClick={() => loadPosts(true)}
                  >
                    Load More Videos
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      
      <FeedFilterDialog
        open={isFilterDialogOpen}
        onOpenChange={setIsFilterDialogOpen}
        preferences={feedPreferences}
        onPreferencesChange={setFeedPreferences}
        userId={user?.id || null}
        onGroupsChanged={() => user?.id && loadPreferenceGroups(user.id)}
      />

      {/* Fixed Watch Party Button */}
      <Button
        onClick={() => openWatchParty()}
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-[10000] bg-gradient-to-r from-primary to-secondary hover:from-primary/80 hover:to-secondary/80 shadow-lg h-12 md:h-14 px-4 md:px-6 pointer-events-auto"
      >
        <Video className="h-5 w-5 md:mr-2" />
        <span className="hidden md:inline">Start Watch Party</span>
      </Button>
    </div>
  );
}