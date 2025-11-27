import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Share, MoreHorizontal, Filter, TrendingUp, UserPlus, LogIn, Play, Music, Globe, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Edit, Trash, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import PostActions from '@/components/PostActions';
import FollowButton from '@/components/FollowButton';
import ContentViewer from '@/components/ContentViewer';
import EditPostDialog from '@/components/EditPostDialog';
import FeedFilterDialog, { FeedPreferences, PreferenceGroup } from '@/components/FeedFilterDialog';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useToast } from '@/hooks/use-toast';

// Mock data for the feed
const feedPosts = [
  {
    id: 1,
    author: {
      name: 'Alex Chen',
      handle: '@alexchen',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
      verified: true,
    },
    content: 'Just dropped my latest holographic art piece! The interplay of light and digital consciousness is mind-blowing 🌟',
    media: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&h=400&fit=crop',
    type: 'image',
    timestamp: '2h ago',
    likes: 234,
    comments: 45,
    shares: 12,
    category: 'Art',
  },
  {
    id: 2,
    author: {
      name: 'Maya Rodriguez',
      handle: '@mayarod',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b723b6d3?w=400&h=400&fit=crop&crop=face',
      verified: false,
    },
    content: 'New music video exploring themes of digital identity and connection. What does it mean to be human in a digital world?',
    media: null,
    type: 'text',
    timestamp: '4h ago',
    likes: 156,
    comments: 23,
    shares: 8,
    category: 'Music',
  },
  {
    id: 3,
    author: {
      name: 'Digital Collective',
      handle: '@digitalcollective',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop&crop=face',
      verified: true,
    },
    content: 'Live streaming from our virtual studio space tonight! Join us as we explore the intersection of AI and creativity.',
    media: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=600&h=400&fit=crop',
    type: 'video',
    timestamp: '6h ago',
    likes: 789,
    comments: 123,
    shares: 45,
    category: 'Technology',
  },
];

const trendingTopics = [
  '#DigitalArt',
  '#HolographicDesign', 
  '#VirtualReality',
  '#AICreativity',
  '#FutureMusic',
];

export default function Home() {
  const [activeTab, setActiveTab] = useState('for-you');
  const [sortBy, setSortBy] = useState('recent');
  const [posts, setPosts] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [contentViewerOpen, setContentViewerOpen] = useState(false);
  const [selectedContent, setSelectedContent] = useState<{ url: string; type: string; title: string; is360: boolean } | null>(null);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const [feedPreferences, setFeedPreferences] = useState<FeedPreferences>(() => {
    const saved = localStorage.getItem('feedPreferences');
    return saved ? JSON.parse(saved) : {
      favoriteChannels: false,
      recent: true,
      popular: false,
      following: false,
      followers: false,
      categories: []
    };
  });
  const [favoriteChannels, setFavoriteChannels] = useState<string[]>([]);
  const [savedPreferenceGroups, setSavedPreferenceGroups] = useState<PreferenceGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const { isAdmin } = useIsAdmin();
  const { toast } = useToast();

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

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

    // Load posts
    loadPosts();

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadPreferenceGroups(user.id);
    }
  }, [user?.id]);

  useEffect(() => {
    loadPosts();
  }, [sortBy, activeTab, user, feedPreferences]);

  useEffect(() => {
    loadFavoriteChannels();
  }, [user]);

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

  const applyPreferenceGroup = (group: PreferenceGroup) => {
    setFeedPreferences(group.preferences);
    setActiveGroupId(group.id);
    setActiveTab('for-you'); // Switch to For You tab when applying a preference group
  };

  const loadFavoriteChannels = async () => {
    if (!user) return;
    
    // Load channels that the user has favorited/starred
    const { data, error } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', user.id);
    
    if (!error && data) {
      const channelIds = data.map(f => f.following_id);
      setFavoriteChannels(channelIds);
    }
  };

  const handlePreferencesChange = (prefs: FeedPreferences) => {
    setFeedPreferences(prefs);
    localStorage.setItem('feedPreferences', JSON.stringify(prefs));
    loadPosts();
  };

  const loadPosts = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('posts')
        .select('*');

      // Apply tab-specific filtering
      if (activeTab === 'for-you') {
        query = query.eq('visibility', 'public').eq('post_to_platform_feed', true).eq('featured_only', false);
        
        // Apply feed preferences for "For You" tab
        if (feedPreferences.categories.length > 0) {
          query = query.in('category', feedPreferences.categories);
        }
      } else if (activeTab === 'following' && user) {
        // Get users that current user follows
        const { data: followingData } = await supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', user.id);
        
        const followingIds = followingData?.map(f => f.following_id) || [];
        
        if (followingIds.length > 0) {
          query = query.in('author_id', followingIds).eq('post_to_platform_feed', true).eq('featured_only', false);
        } else {
          setPosts([]);
          setProfiles({});
          setLoading(false);
          return;
        }
      } else if (activeTab === 'connections' && user) {
        // Get users that current user has mutual connections with
        const { data: connectionsData } = await supabase
          .from('connections')
          .select('requester_id, recipient_id')
          .eq('status', 'accepted')
          .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`);
        
        const connectionIds = connectionsData?.map(c => 
          c.requester_id === user.id ? c.recipient_id : c.requester_id
        ) || [];
        
        if (connectionIds.length > 0) {
          query = query.in('author_id', connectionIds).eq('post_to_platform_feed', true).eq('featured_only', false);
        } else {
          setPosts([]);
          setProfiles({});
          setLoading(false);
          return;
        }
      } else if (activeTab === 'favorites' && user) {
        // Show posts from favorite channels (channels user follows)
        const { data: followingData } = await supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', user.id);
        
        const followingIds = followingData?.map(f => f.following_id) || [];
        
        if (followingIds.length > 0) {
          // Get posts from channels (where post has channel_id matching followed users)
          query = query.in('author_id', followingIds).not('channel_id', 'is', null).eq('post_to_platform_feed', true).eq('featured_only', false);
        } else {
          setPosts([]);
          setProfiles({});
          setLoading(false);
          return;
        }
      } else {
        query = query.eq('visibility', 'public').eq('post_to_platform_feed', true).eq('featured_only', false);
      }

      // Apply sorting based on preferences
      if (activeTab === 'for-you') {
        if (feedPreferences.popular) {
          query = query.order('like_count', { ascending: false });
        } else if (feedPreferences.recent) {
          query = query.order('created_at', { ascending: false });
        } else {
          query = query.order('display_order', { ascending: false }).order('created_at', { ascending: false });
        }
      } else {
        // Default sorting for other tabs
        switch (sortBy) {
          case 'popular':
            query = query.order('like_count', { ascending: false });
            break;
          case 'trending':
            query = query
              .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
              .order('like_count', { ascending: false });
            break;
          case 'recent':
          default:
            query = query.order('display_order', { ascending: false }).order('created_at', { ascending: false });
            break;
        }
      }

      const { data: postsData, error: postsError } = await query.limit(20);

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

  const handleMovePost = async (postId: string, direction: 'up' | 'down' | 'left' | 'right') => {
    const currentIndex = posts.findIndex(p => p.id === postId);
    if (currentIndex === -1) return;
    
    let targetIndex: number;
    if (direction === 'up' || direction === 'left') {
      targetIndex = currentIndex - 1;
    } else {
      targetIndex = currentIndex + 1;
    }
    
    if (targetIndex < 0 || targetIndex >= posts.length) return;

    const currentPost = posts[currentIndex];
    const targetPost = posts[targetIndex];

    // Swap display_order values
    const currentOrder = currentPost.display_order ?? currentIndex;
    const targetOrder = targetPost.display_order ?? targetIndex;

    await supabase
      .from('posts')
      .update({ display_order: targetOrder })
      .eq('id', currentPost.id);

    await supabase
      .from('posts')
      .update({ display_order: currentOrder })
      .eq('id', targetPost.id);

    await loadPosts();
  };

  const handleDeletePost = async (postId: string) => {
    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;

      toast({
        title: "Post deleted",
        description: "The post has been deleted successfully"
      });
      
      await loadPosts();
    } catch (error: any) {
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleUpdatePost = async (updatedPost: any) => {
    await loadPosts();
    setEditingPost(null);
  };

  return (
    <div className="max-w-4xl mx-auto w-full overflow-x-hidden">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gradient mb-2">
          Feed
        </h1>
        <p className="text-muted-foreground mb-4">
          Choose your algorithm
        </p>
        <div className="flex items-center space-x-4">
          <Link to="/auth">
            <Button className="bg-gradient-orb">
              <UserPlus className="h-4 w-4 mr-2" />
              Join Digital Self
            </Button>
          </Link>
          <Link to="/auth">
            <Button variant="outline" className="glass-card border-border/50">
              <LogIn className="h-4 w-4 mr-2" />
              Sign In
            </Button>
          </Link>
        </div>
      </div>

      {/* Feed Controls */}
      <div className="mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="overflow-x-auto scrollbar-hide">
                <TabsList className="glass-card w-full sm:w-auto">
                  <TabsTrigger value="for-you" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm px-2 sm:px-3">
                    For You
                  </TabsTrigger>
                  <TabsTrigger value="following" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm px-2 sm:px-3">
                    Following
                  </TabsTrigger>
                  <TabsTrigger value="connections" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm px-2 sm:px-3">
                    Connections
                  </TabsTrigger>
                  <TabsTrigger value="favorites" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm px-2 sm:px-3">
                    <Star className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-2" />
                    <span className="hidden sm:inline">Favourites</span>
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-full sm:w-32 glass-card border-border/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border/50 z-50">
                    <SelectItem value="recent">Recent</SelectItem>
                    <SelectItem value="popular">Popular</SelectItem>
                    <SelectItem value="trending">Trending</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="glass-card border-border/50 shrink-0"
                  onClick={() => setFilterDialogOpen(true)}
                >
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>

          {/* Saved Preference Groups Row */}
          {savedPreferenceGroups.length > 0 && (
            <div className="flex items-center gap-2 mb-4 px-1">
              <span className="text-sm text-muted-foreground">Quick Filters:</span>
              <Button
                variant={activeGroupId === null ? "secondary" : "ghost"}
                size="sm"
                onClick={() => {
                  setActiveGroupId(null);
                  setFeedPreferences({
                    favoriteChannels: false,
                    recent: true,
                    popular: false,
                    following: false,
                    followers: false,
                    categories: []
                  });
                }}
              >
                All
              </Button>
              {savedPreferenceGroups.map((group) => (
                <Button
                  key={group.id}
                  variant={activeGroupId === group.id ? "default" : "ghost"}
                  size="sm"
                  onClick={() => applyPreferenceGroup(group)}
                >
                  {group.name}
                </Button>
              ))}
            </div>
          )}
          </div>

          <TabsContent value="for-you" className="space-y-6">
            {/* Trending Section */}
            <Card className="glass-card glow-hover">
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">Trending Now</h3>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {trendingTopics.map((topic) => (
                    <Badge
                      key={topic}
                      variant="secondary"
                      className="interactive cursor-pointer bg-muted/50 hover:bg-primary hover:text-primary-foreground"
                    >
                      {topic}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Feed Posts */}
            {loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Loading posts...</p>
              </div>
            ) : posts.length === 0 ? (
              <Card className="glass-card text-center py-12">
                <CardContent>
                  <p className="text-muted-foreground mb-4">No posts found</p>
                  <p className="text-sm text-muted-foreground">Be the first to create some content!</p>
                  <Link to="/profile">
                    <Button className="mt-4 bg-gradient-orb">
                      Create Your First Post
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              posts.map((post, index) => {
                const profile = profiles[post.author_id];
                if (!profile) return null;

                return (
                  <div key={post.id} className="relative">
                    {(isAdmin || user?.id === post.author_id) && (
                      <>
                        <div className="absolute -left-12 top-8 flex flex-col gap-1 z-10">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 glass-card"
                            onClick={() => handleMovePost(post.id, 'up')}
                            disabled={index === 0}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 glass-card"
                            onClick={() => handleMovePost(post.id, 'down')}
                            disabled={index === posts.length - 1}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="absolute top-[-2.5rem] left-1/2 -translate-x-1/2 flex gap-1 z-10">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 glass-card"
                            onClick={() => handleMovePost(post.id, 'left')}
                            disabled={index === 0}
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 glass-card"
                            onClick={() => handleMovePost(post.id, 'right')}
                            disabled={index === posts.length - 1}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </>
                    )}
                    <Card className="glass-card glow-hover">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <Link to={`/profile/${profile.handle}`}>
                            <Avatar className="h-10 w-10 cursor-pointer">
                              <AvatarImage src={profile.avatar_url} alt={profile.display_name || profile.handle} />
                              <AvatarFallback>
                                {(profile.display_name || profile.handle).split(' ').map((n: string) => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                          </Link>
                          <div>
                            <div className="flex items-center space-x-2">
                              <Link to={`/profile/${profile.handle}`} className="hover:underline">
                                <h4 className="font-semibold">{profile.display_name || profile.handle}</h4>
                              </Link>
                              {profile.is_verified && (
                                <Badge className="h-4 w-4 p-0 bg-primary">✓</Badge>
                              )}
                              <FollowButton 
                                targetUserId={profile.user_id} 
                                currentUser={user}
                                variant="ghost"
                                size="sm"
                              />
                            </div>
                            <p className="text-sm text-muted-foreground">
                              @{profile.handle} • {new Date(post.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {post.category && (
                            <Badge variant="outline" className="text-xs">
                              {post.category}
                            </Badge>
                          )}
                          {(user?.id === post.author_id || isAdmin) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="bg-popover">
                                <DropdownMenuItem onClick={() => setEditingPost(post)}>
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
                      </div>
                    </CardHeader>
                    <CardContent>
                      {post.body && <p className="text-foreground mb-4">{post.body}</p>}
                      
                      {post.media_url ? (
                        <div className="flex gap-4 items-start">
                          {/* Media Section - Half width, maintaining 16:9 aspect ratio */}
                          <div className="flex-1 max-w-md">
                            <div className="rounded-xl overflow-hidden aspect-video">
                              {post.type === 'video' ? (
                                post.thumbnail_url ? (
                                  <div 
                                    className="relative w-full h-full cursor-pointer"
                                    onClick={() => {
                                      setSelectedContent({
                                        url: post.media_url,
                                        type: 'video',
                                        title: post.title || 'Video',
                                        is360: post.is_360 || false
                                      });
                                      setContentViewerOpen(true);
                                    }}
                                  >
                                    <img
                                      src={post.thumbnail_url}
                                      alt="Video thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center hover:bg-black/10 transition-colors">
                                      <Button
                                        size="sm"
                                        className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                                      >
                                        {post.is_360 ? (
                                          <>
                                            <Globe className="h-3 w-3 mr-1" />
                                            360°
                                          </>
                                        ) : (
                                          <>
                                            <Play className="h-3 w-3 mr-1" />
                                            Play
                                          </>
                                        )}
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <video
                                    src={post.media_url}
                                    controls
                                    className="w-full h-full object-cover interactive"
                                    preload="metadata"
                                  />
                                )
                              ) : post.type === 'music' ? (
                                <div className="w-full h-full relative">
                                  {post.thumbnail_url ? (
                                    <img
                                      src={post.thumbnail_url}
                                      alt="Music thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-orb flex items-center justify-center">
                                      <Music className="h-16 w-16 text-white" />
                                    </div>
                                  )}
                                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/40 to-transparent">
                                    <audio
                                      src={post.media_url}
                                      controls
                                      className="w-full opacity-80"
                                      style={{ filter: 'opacity(0.8)' }}
                                      preload="metadata"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <img
                                  src={post.media_url}
                                  alt="Post media"
                                  className="w-full h-full object-cover interactive"
                                />
                              )}
                            </div>
                          </div>
                          
                          {/* Social Functions Section - Right side */}
                          <div className="flex-1 min-w-0">
                            <PostActions post={post} user={user} />
                            {(user?.id === post.author_id || isAdmin) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingPost(post)}
                                className="mt-2"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit Post
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <PostActions post={post} user={user} />
                          {(user?.id === post.author_id || isAdmin) && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingPost(post)}
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit Post
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  </div>
                );
              })
            )}
          </TabsContent>

          <TabsContent value="following" className="space-y-6">
            {!user ? (
              <Card className="glass-card text-center py-12">
                <CardContent>
                  <p className="text-muted-foreground mb-4">Sign in to see posts from users you follow</p>
                  <Link to="/auth">
                    <Button className="bg-gradient-orb">
                      Sign In
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Loading posts...</p>
              </div>
            ) : posts.length === 0 ? (
              <Card className="glass-card text-center py-12">
                <CardContent>
                  <p className="text-muted-foreground">No posts from users you follow yet</p>
                  <p className="text-sm text-muted-foreground mt-2">Follow users to see their content here</p>
                </CardContent>
              </Card>
            ) : (
              posts.map((post, index) => {
                const profile = profiles[post.author_id];
                if (!profile) return null;

                return (
                  <div key={post.id} className="relative">
                    {isAdmin && (
                      <div className="absolute -left-12 top-8 flex flex-col gap-1 z-10">
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8 glass-card"
                          onClick={() => handleMovePost(post.id, 'up')}
                          disabled={index === 0}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8 glass-card"
                          onClick={() => handleMovePost(post.id, 'down')}
                          disabled={index === posts.length - 1}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    <Card className="glass-card glow-hover">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <Link to={`/profile/${profile.handle}`}>
                            <Avatar className="h-10 w-10 cursor-pointer">
                              <AvatarImage src={profile.avatar_url} alt={profile.display_name || profile.handle} />
                              <AvatarFallback>
                                {(profile.display_name || profile.handle).split(' ').map((n: string) => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                          </Link>
                          <div>
                            <div className="flex items-center space-x-2">
                              <Link to={`/profile/${profile.handle}`} className="hover:underline">
                                <h4 className="font-semibold">{profile.display_name || profile.handle}</h4>
                              </Link>
                              {profile.is_verified && (
                                <Badge className="h-4 w-4 p-0 bg-primary">✓</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              @{profile.handle} • {new Date(post.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {post.body && <p className="text-foreground mb-4">{post.body}</p>}
                      
                      {post.media_url ? (
                        <div className="flex gap-4 items-start">
                          {/* Media Section - Half width, maintaining 16:9 aspect ratio */}
                          <div className="flex-1 max-w-md">
                            <div className="rounded-xl overflow-hidden aspect-video">
                              {post.type === 'video' ? (
                                post.thumbnail_url ? (
                                  <div 
                                    className="relative w-full h-full cursor-pointer"
                                    onClick={() => {
                                      setSelectedContent({
                                        url: post.media_url,
                                        type: 'video',
                                        title: post.title || 'Video',
                                        is360: post.is_360 || false
                                      });
                                      setContentViewerOpen(true);
                                    }}
                                  >
                                    <img
                                      src={post.thumbnail_url}
                                      alt="Video thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center hover:bg-black/10 transition-colors">
                                      <Button
                                        size="sm"
                                        className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                                      >
                                        {post.is_360 ? (
                                          <>
                                            <Globe className="h-3 w-3 mr-1" />
                                            360°
                                          </>
                                        ) : (
                                          <>
                                            <Play className="h-3 w-3 mr-1" />
                                            Play
                                          </>
                                        )}
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <video
                                    src={post.media_url}
                                    controls
                                    className="w-full h-full object-cover interactive"
                                    preload="metadata"
                                  />
                                )
                              ) : post.type === 'music' ? (
                                <div className="w-full h-full relative">
                                  {post.thumbnail_url ? (
                                    <img
                                      src={post.thumbnail_url}
                                      alt="Music thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-orb flex items-center justify-center">
                                      <Music className="h-16 w-16 text-white" />
                                    </div>
                                  )}
                                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/40 to-transparent">
                                    <audio
                                      src={post.media_url}
                                      controls
                                      className="w-full opacity-80"
                                      style={{ filter: 'opacity(0.8)' }}
                                      preload="metadata"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <img
                                  src={post.media_url}
                                  alt="Post media"
                                  className="w-full h-full object-cover interactive"
                                />
                              )}
                            </div>
                          </div>
                          
                          {/* Social Functions Section - Right side */}
                          <div className="flex-1 min-w-0">
                            <PostActions post={post} user={user} />
                            {(user?.id === post.author_id || isAdmin) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingPost(post)}
                                className="mt-2"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit Post
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <PostActions post={post} user={user} />
                          {(user?.id === post.author_id || isAdmin) && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingPost(post)}
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit Post
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  </div>
                );
              })
            )}
          </TabsContent>

          <TabsContent value="connections" className="space-y-6">
            {!user ? (
              <Card className="glass-card text-center py-12">
                <CardContent>
                  <p className="text-muted-foreground mb-4">Sign in to see posts from your connections</p>
                  <Link to="/auth">
                    <Button className="bg-gradient-orb">
                      Sign In
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Loading posts...</p>
              </div>
            ) : posts.length === 0 ? (
              <Card className="glass-card text-center py-12">
                <CardContent>
                  <p className="text-muted-foreground">No posts from your connections yet</p>
                  <p className="text-sm text-muted-foreground mt-2">Build your network to see more content</p>
                </CardContent>
              </Card>
            ) : (
              posts.map((post, index) => {
                const profile = profiles[post.author_id];
                if (!profile) return null;

                return (
                  <div key={post.id} className="relative">
                    {isAdmin && (
                      <div className="absolute -left-12 top-8 flex flex-col gap-1 z-10">
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8 glass-card"
                          onClick={() => handleMovePost(post.id, 'up')}
                          disabled={index === 0}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8 glass-card"
                          onClick={() => handleMovePost(post.id, 'down')}
                          disabled={index === posts.length - 1}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    <Card className="glass-card glow-hover">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <Link to={`/profile/${profile.handle}`}>
                            <Avatar className="h-10 w-10 cursor-pointer">
                              <AvatarImage src={profile.avatar_url} alt={profile.display_name || profile.handle} />
                              <AvatarFallback>
                                {(profile.display_name || profile.handle).split(' ').map((n: string) => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                          </Link>
                          <div>
                            <div className="flex items-center space-x-2">
                              <Link to={`/profile/${profile.handle}`} className="hover:underline">
                                <h4 className="font-semibold">{profile.display_name || profile.handle}</h4>
                              </Link>
                              {profile.is_verified && (
                                <Badge className="h-4 w-4 p-0 bg-primary">✓</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              @{profile.handle} • {new Date(post.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {post.body && <p className="text-foreground mb-4">{post.body}</p>}
                      
                      {post.media_url ? (
                        <div className="flex gap-4 items-start">
                          {/* Media Section - Half width, maintaining 16:9 aspect ratio */}
                          <div className="flex-1 max-w-md">
                            <div className="rounded-xl overflow-hidden aspect-video">
                              {post.type === 'video' ? (
                                post.thumbnail_url ? (
                                  <div 
                                    className="relative w-full h-full cursor-pointer"
                                    onClick={() => {
                                      setSelectedContent({
                                        url: post.media_url,
                                        type: 'video',
                                        title: post.title || 'Video',
                                        is360: post.is_360 || false
                                      });
                                      setContentViewerOpen(true);
                                    }}
                                  >
                                    <img
                                      src={post.thumbnail_url}
                                      alt="Video thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center hover:bg-black/10 transition-colors">
                                      <Button
                                        size="sm"
                                        className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                                      >
                                        {post.is_360 ? (
                                          <>
                                            <Globe className="h-3 w-3 mr-1" />
                                            360°
                                          </>
                                        ) : (
                                          <>
                                            <Play className="h-3 w-3 mr-1" />
                                            Play
                                          </>
                                        )}
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <video
                                    src={post.media_url}
                                    controls
                                    className="w-full h-full object-cover interactive"
                                    preload="metadata"
                                  />
                                )
                              ) : post.type === 'music' ? (
                                <div className="w-full h-full relative">
                                  {post.thumbnail_url ? (
                                    <img
                                      src={post.thumbnail_url}
                                      alt="Music thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-orb flex items-center justify-center">
                                      <Music className="h-16 w-16 text-white" />
                                    </div>
                                  )}
                                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/40 to-transparent">
                                    <audio
                                      src={post.media_url}
                                      controls
                                      className="w-full opacity-80"
                                      style={{ filter: 'opacity(0.8)' }}
                                      preload="metadata"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <img
                                  src={post.media_url}
                                  alt="Post media"
                                  className="w-full h-full object-cover interactive"
                                />
                              )}
                            </div>
                          </div>
                          
                          {/* Social Functions Section - Right side */}
                          <div className="flex-1 min-w-0">
                            <PostActions post={post} user={user} />
                            {(user?.id === post.author_id || isAdmin) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingPost(post)}
                                className="mt-2"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit Post
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <PostActions post={post} user={user} />
                          {(user?.id === post.author_id || isAdmin) && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingPost(post)}
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit Post
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  </div>
                );
              })
            )}
          </TabsContent>

          <TabsContent value="favorites" className="space-y-6">
            {!user ? (
              <Card className="glass-card text-center py-12">
                <CardContent>
                  <p className="text-muted-foreground mb-4">Sign in to see posts from your favourite channels</p>
                  <Link to="/auth">
                    <Button className="bg-gradient-orb">
                      Sign In
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Loading posts...</p>
              </div>
            ) : posts.length === 0 ? (
              <Card className="glass-card text-center py-12">
                <CardContent>
                  <p className="text-muted-foreground">No posts from favourite channels yet</p>
                  <p className="text-sm text-muted-foreground mt-2">Follow channels to see their content here</p>
                </CardContent>
              </Card>
            ) : (
              posts.map((post, index) => {
                const profile = profiles[post.author_id];
                if (!profile) return null;

                return (
                  <div key={post.id} className="relative">
                    {isAdmin && (
                      <div className="absolute -left-12 top-8 flex flex-col gap-1 z-10">
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8 glass-card"
                          onClick={() => handleMovePost(post.id, 'up')}
                          disabled={index === 0}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8 glass-card"
                          onClick={() => handleMovePost(post.id, 'down')}
                          disabled={index === posts.length - 1}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    <Card className="glass-card glow-hover">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <Link to={`/profile/${profile.handle}`}>
                            <Avatar className="h-10 w-10 cursor-pointer">
                              <AvatarImage src={profile.avatar_url} alt={profile.display_name || profile.handle} />
                              <AvatarFallback>
                                {(profile.display_name || profile.handle).split(' ').map((n: string) => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                          </Link>
                          <div>
                            <div className="flex items-center space-x-2">
                              <Link to={`/profile/${profile.handle}`} className="hover:underline">
                                <h4 className="font-semibold">{profile.display_name || profile.handle}</h4>
                              </Link>
                              {profile.is_verified && (
                                <Badge className="h-4 w-4 p-0 bg-primary">✓</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              @{profile.handle} • {new Date(post.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {post.body && <p className="text-foreground mb-4">{post.body}</p>}
                      
                      {post.media_url ? (
                        <div className="flex gap-4 items-start">
                          <div className="flex-1 max-w-md">
                            <div className="rounded-xl overflow-hidden aspect-video">
                              {post.type === 'video' ? (
                                post.thumbnail_url ? (
                                  <div 
                                    className="relative w-full h-full cursor-pointer"
                                    onClick={() => {
                                      setSelectedContent({
                                        url: post.media_url,
                                        type: 'video',
                                        title: post.title || 'Video',
                                        is360: post.is_360 || false
                                      });
                                      setContentViewerOpen(true);
                                    }}
                                  >
                                    <img
                                      src={post.thumbnail_url}
                                      alt="Video thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center hover:bg-black/10 transition-colors">
                                      <Button
                                        size="sm"
                                        className="bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                                      >
                                        {post.is_360 ? (
                                          <>
                                            <Globe className="h-3 w-3 mr-1" />
                                            360°
                                          </>
                                        ) : (
                                          <>
                                            <Play className="h-3 w-3 mr-1" />
                                            Play
                                          </>
                                        )}
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <video
                                    src={post.media_url}
                                    controls
                                    className="w-full h-full object-cover interactive"
                                    preload="metadata"
                                  />
                                )
                              ) : post.type === 'music' ? (
                                <div className="w-full h-full relative">
                                  {post.thumbnail_url ? (
                                    <img
                                      src={post.thumbnail_url}
                                      alt="Music thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-orb flex items-center justify-center">
                                      <Music className="h-16 w-16 text-white" />
                                    </div>
                                  )}
                                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/40 to-transparent">
                                    <audio
                                      src={post.media_url}
                                      controls
                                      className="w-full opacity-80"
                                      style={{ filter: 'opacity(0.8)' }}
                                      preload="metadata"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <img
                                  src={post.media_url}
                                  alt="Post media"
                                  className="w-full h-full object-cover interactive"
                                />
                              )}
                            </div>
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <PostActions post={post} user={user} />
                            {(user?.id === post.author_id || isAdmin) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingPost(post)}
                                className="mt-2"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit Post
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <PostActions post={post} user={user} />
                          {(user?.id === post.author_id || isAdmin) && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingPost(post)}
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit Post
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  </div>
                );
              })
            )}
          </TabsContent>
        </Tabs>
      </div>

      {selectedContent && (
        <ContentViewer
          isOpen={contentViewerOpen}
          onClose={() => {
            setContentViewerOpen(false);
            setSelectedContent(null);
          }}
          contentUrl={selectedContent.url}
          contentType={selectedContent.type}
          title={selectedContent.title}
          is360={selectedContent.is360}
        />
      )}

      {/* Edit Post Dialog */}
      {editingPost && (
        <EditPostDialog
          open={!!editingPost}
          onOpenChange={(open) => !open && setEditingPost(null)}
          post={editingPost}
          onPostUpdated={handleUpdatePost}
        />
      )}

      {/* Feed Filter Dialog */}
      <FeedFilterDialog
        open={filterDialogOpen}
        onOpenChange={setFilterDialogOpen}
        preferences={feedPreferences}
        onPreferencesChange={handlePreferencesChange}
        userId={user?.id || null}
        onGroupsChanged={() => user?.id && loadPreferenceGroups(user.id)}
      />
    </div>
  );
}