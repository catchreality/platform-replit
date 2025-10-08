import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Edit, Users, BarChart3, Settings, Play, Music, Pencil, Trash2, Maximize, Minimize } from "lucide-react";
import { toast } from "sonner";
import EditGroupDialog from "@/components/EditGroupDialog";
import EditPostDialog from "@/components/EditPostDialog";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import Video360Viewer from "@/components/Video360Viewer";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

interface ChannelGroup {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  user_id: string;
  spatial_text: string | null;
  spatial_url: string | null;
}

interface Channel {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  group_name: string;
  user_id: string;
}

interface Post {
  id: string;
  title: string | null;
  body: string | null;
  media_url: string | null;
  thumbnail_url: string | null;
  type: string;
  content_type: string | null;
  is_360: boolean | null;
  created_at: string;
  author_id: string;
  channel_id: string | null;
}

interface Profile {
  user_id: string;
  handle: string;
  display_name: string | null;
  avatar_url: string | null;
}

const Group = () => {
  const { groupName } = useParams<{ groupName: string }>();
  const navigate = useNavigate();
  const { isAdmin } = useIsAdmin();
  const [group, setGroup] = useState<ChannelGroup | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [editingGroup, setEditingGroup] = useState(false);
  const [followers, setFollowers] = useState<Profile[]>([]);
  const [following, setFollowing] = useState<Profile[]>([]);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<Post | null>(null);
  const [groupSettings, setGroupSettings] = useState({
    spatial_text: '',
    spatial_url: '',
  });
  const [spatialDialogOpen, setSpatialDialogOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user || null);
    };
    getCurrentUser();
  }, []);

  useEffect(() => {
    if (groupName) {
      loadGroup();
      loadChannels();
    }
  }, [groupName]);

  useEffect(() => {
    if (channels.length > 0) {
      loadPosts();
    }
  }, [channels]);

  useEffect(() => {
    if (group) {
      loadFollowers(group.user_id);
      loadFollowing(group.user_id);
      setGroupSettings({
        spatial_text: group.spatial_text || '',
        spatial_url: group.spatial_url || '',
      });
    }
  }, [group]);

  const loadGroup = async () => {
    const { data, error } = await supabase
      .from("channel_groups")
      .select("*")
      .eq("name", decodeURIComponent(groupName!))
      .maybeSingle();

    if (error) {
      console.error("Error loading group:", error);
      toast.error("Failed to load group");
      return;
    }

    setGroup(data);
  };

  const loadChannels = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("channels")
      .select("*")
      .eq("group_name", decodeURIComponent(groupName!))
      .order("name");

    if (error) {
      console.error("Error loading channels:", error);
      toast.error("Failed to load channels");
      return;
    }

    setChannels(data || []);
    setLoading(false);
  };

  const loadPosts = async () => {
    const channelIds = channels.map(c => c.id);
    if (channelIds.length === 0) return;

    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .in("channel_id", channelIds)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading posts:", error);
      toast.error("Failed to load content");
      return;
    }

    setPosts(data || []);
  };

  const loadFollowers = async (userId: string) => {
    const { data, error } = await supabase
      .from("follows")
      .select("follower_id, profiles!follows_follower_id_fkey(user_id, handle, display_name, avatar_url)")
      .eq("following_id", userId);

    if (!error && data) {
      setFollowers(data.map(f => f.profiles as any).filter(Boolean));
    }
  };

  const loadFollowing = async (userId: string) => {
    const { data, error } = await supabase
      .from("follows")
      .select("following_id, profiles!follows_following_id_fkey(user_id, handle, display_name, avatar_url)")
      .eq("follower_id", userId);

    if (!error && data) {
      setFollowing(data.map(f => f.profiles as any).filter(Boolean));
    }
  };

  const handleUpdatePost = async (postId: string, updates: any) => {
    const { error } = await supabase
      .from("posts")
      .update(updates)
      .eq("id", postId);

    if (error) {
      console.error("Error updating post:", error);
      toast.error("Failed to update post");
      throw error;
    }

    toast.success("Post updated successfully");
    loadPosts();
  };

  const handleDeletePost = async (postId: string) => {
    const { error } = await supabase
      .from("posts")
      .delete()
      .eq("id", postId);

    if (error) {
      console.error("Error deleting post:", error);
      toast.error("Failed to delete post");
      return;
    }

    toast.success("Post deleted successfully");
    setDeletingPostId(null);
    loadPosts();
  };

  const loadAnalytics = async () => {
    if (!group) return;
    
    setLoadingAnalytics(true);
    
    const channelIds = channels.map(c => c.id);
    if (channelIds.length === 0) {
      setLoadingAnalytics(false);
      return;
    }

    const { data: allPosts, error } = await supabase
      .from("posts")
      .select("*")
      .in("channel_id", channelIds);

    if (error) {
      console.error("Error loading analytics:", error);
      setLoadingAnalytics(false);
      return;
    }

    const totalPosts = allPosts?.length || 0;
    const totalLikes = allPosts?.reduce((sum, post) => sum + (post.like_count || 0), 0) || 0;
    const totalComments = allPosts?.reduce((sum, post) => sum + (post.comment_count || 0), 0) || 0;
    const avgEngagement = totalPosts > 0 ? ((totalLikes + totalComments) / totalPosts).toFixed(1) : 0;

    // Group by content type
    const postsByType: { [key: string]: number } = {};
    allPosts?.forEach(post => {
      const type = post.content_type || post.type || 'other';
      postsByType[type] = (postsByType[type] || 0) + 1;
    });

    const chartData = Object.entries(postsByType).map(([name, count]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      count
    }));

    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentActivity: { [key: string]: { posts: number; likes: number; comments: number } } = {};
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      recentActivity[dateStr] = { posts: 0, likes: 0, comments: 0 };
    }

    allPosts?.forEach(post => {
      const postDate = new Date(post.created_at).toISOString().split('T')[0];
      if (recentActivity[postDate]) {
        recentActivity[postDate].posts += 1;
        recentActivity[postDate].likes += post.like_count || 0;
        recentActivity[postDate].comments += post.comment_count || 0;
      }
    });

    const activityData = Object.entries(recentActivity)
      .map(([date, data]) => ({
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        ...data
      }))
      .reverse();

    setAnalytics({
      totalPosts,
      totalLikes,
      totalComments,
      avgEngagement,
      postsByType: chartData,
      recentActivity: activityData,
    });
    
    setLoadingAnalytics(false);
  };

  const handleUpdateGroupSettings = async () => {
    if (!group) return;

    const { error } = await supabase
      .from("channel_groups")
      .update({
        spatial_text: groupSettings.spatial_text,
        spatial_url: groupSettings.spatial_url,
      })
      .eq("id", group.id);

    if (error) {
      console.error("Error updating group settings:", error);
      toast.error("Failed to update settings");
      return;
    }

    toast.success("Settings updated successfully");
    loadGroup();
  };

  const toggleFullscreen = () => {
    const dialogElement = document.querySelector('[data-spatial-dialog]');
    
    if (!isFullscreen) {
      if (dialogElement?.requestFullscreen) {
        dialogElement.requestFullscreen();
        setIsFullscreen(true);
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const canEditGroup = currentUser && (
    (group && currentUser.id === group.user_id) || 
    isAdmin ||
    (!group && channels.length > 0 && currentUser.id === channels[0].user_id)
  );

  const displayName = group?.name || decodeURIComponent(groupName!);
  const bannerUrl = group?.banner_url;
  const avatarUrl = group?.avatar_url;
  const description = group?.description;

  const videoPosts = posts.filter(post => post.type === 'video' && !post.is_360);
  const musicPosts = posts.filter(post => post.type === 'music');
  const immersivePosts = posts.filter(post => post.is_360);

  const canEditPost = (post: Post) => {
    if (!currentUser) return false;
    if (post.author_id === currentUser.id) return true;
    if (isAdmin) return true;
    return false;
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Banner */}
      {bannerUrl && (
        <div className="w-full h-48 sm:h-64 relative">
          <img
            src={bannerUrl}
            alt="Group banner"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Group Info */}
      <div className="container mx-auto px-4 -mt-12 relative z-10">
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 mb-6">
          <Avatar className="h-32 w-32 border-4 border-background">
            <AvatarImage src={avatarUrl || undefined} />
            <AvatarFallback className="text-3xl">
              {displayName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="text-center sm:text-left flex-1 mt-6">
            <h1 className="text-3xl font-bold">{displayName}</h1>
            {description && (
              <p className="mt-2 text-muted-foreground">{description}</p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              {channels.length} {channels.length === 1 ? 'channel' : 'channels'}
            </p>
          </div>
          {canEditGroup && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditingGroup(true)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Group
              </Button>
            </div>
          )}
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="channels" className="w-full">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="channels">Channels</TabsTrigger>
            <TabsTrigger value="feed">Feed</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="followers">
              <Users className="h-4 w-4 mr-2" />
              Followers
            </TabsTrigger>
            <TabsTrigger value="following">
              <Users className="h-4 w-4 mr-2" />
              Following
            </TabsTrigger>
            <TabsTrigger value="spatial">Spatial</TabsTrigger>
            {canEditGroup && (
              <>
                <TabsTrigger value="analytics">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Analytics
                </TabsTrigger>
                <TabsTrigger value="admin">
                  <Settings className="h-4 w-4 mr-2" />
                  Admin
                </TabsTrigger>
              </>
            )}
          </TabsList>

          <TabsContent value="channels" className="mt-8">
            {channels.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No channels in this group yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {channels.map((channel) => (
                  <Card 
                    key={channel.id} 
                    className="overflow-hidden cursor-pointer transition-all hover:scale-105 hover:shadow-lg"
                    onClick={() => navigate(`/channel/${channel.id}`)}
                  >
                    {channel.banner_url && (
                      <div className="w-full h-32 relative">
                        <img
                          src={channel.banner_url}
                          alt={`${channel.name} banner`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-16 w-16 border-2 border-background">
                          <AvatarImage src={channel.avatar_url || undefined} />
                          <AvatarFallback className="text-lg">
                            {channel.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg truncate">{channel.name}</h3>
                          {channel.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                              {channel.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="feed" className="space-y-4 mt-6">
            {posts.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No posts yet
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <Card key={post.id}>
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        {post.thumbnail_url && (
                          <div 
                            className="w-48 h-32 flex-shrink-0 cursor-pointer"
                            onClick={() => setSelectedVideo(post)}
                          >
                            <img
                              src={post.thumbnail_url}
                              alt={post.title || "Content"}
                              className="w-full h-full object-cover rounded"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-semibold text-lg">{post.title || "Untitled"}</h3>
                            {canEditPost(post) && (
                              <div className="flex gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setEditingPost(post)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeletingPostId(post.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                          {post.body && <p className="text-sm text-muted-foreground">{post.body}</p>}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="content" className="space-y-6 mt-6">
            <Tabs defaultValue="videos" className="w-full">
              <TabsList>
                <TabsTrigger value="videos">Videos</TabsTrigger>
                <TabsTrigger value="music">Music</TabsTrigger>
                <TabsTrigger value="immersive">Immersive</TabsTrigger>
              </TabsList>

              <TabsContent value="videos" className="mt-6">
                {videoPosts.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No videos uploaded yet
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {videoPosts.map((post) => (
                      <Card key={post.id} className="overflow-hidden">
                        <CardContent className="p-0">
                          <div 
                            className="relative cursor-pointer group"
                            onClick={() => setSelectedVideo(post)}
                          >
                            {post.thumbnail_url ? (
                              <img
                                src={post.thumbnail_url}
                                alt={post.title || "Video"}
                                className="w-full h-48 object-cover"
                              />
                            ) : (
                              <div className="w-full h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                                <Play className="h-12 w-12 text-primary" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Play className="h-16 w-16 text-white" />
                            </div>
                          </div>
                          <div className="p-4">
                            <h3 className="font-semibold line-clamp-2">{post.title || "Untitled"}</h3>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="music" className="mt-6">
                {musicPosts.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No music uploaded yet
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {musicPosts.map((post) => (
                      <Card key={post.id}>
                        <CardContent className="p-4">
                          <div className="relative w-full aspect-square mb-2">
                            {post.thumbnail_url ? (
                              <img
                                src={post.thumbnail_url}
                                alt={post.title || "Music"}
                                className="w-full h-full object-cover rounded-lg"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 rounded-lg flex items-center justify-center">
                                <Music className="h-16 w-16 text-primary" />
                              </div>
                            )}
                          </div>
                          <h3 className="font-semibold mb-2">{post.title || "Untitled"}</h3>
                          {post.media_url && (
                            <audio controls className="w-full">
                              <source src={post.media_url} />
                            </audio>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="immersive" className="mt-6">
                {immersivePosts.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No immersive content yet
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {immersivePosts.map((post) => (
                      <Card key={post.id} className="overflow-hidden">
                        <CardContent className="p-0">
                          <div 
                            className="relative cursor-pointer group"
                            onClick={() => setSelectedVideo(post)}
                          >
                            {post.thumbnail_url ? (
                              <img
                                src={post.thumbnail_url}
                                alt={post.title || "360° Content"}
                                className="w-full h-48 object-cover"
                              />
                            ) : (
                              <div className="w-full h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                                <Play className="h-12 w-12 text-primary" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Play className="h-16 w-16 text-white" />
                            </div>
                            <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
                              360°
                            </div>
                          </div>
                          <div className="p-4">
                            <h3 className="font-semibold line-clamp-2">{post.title || "Untitled"}</h3>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="followers" className="mt-6">
            {followers.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No followers yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {followers.map((follower) => (
                  <Card key={follower.user_id}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={follower.avatar_url || undefined} />
                          <AvatarFallback>
                            {(follower.display_name || follower.handle).slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <h3 className="font-semibold">{follower.display_name || follower.handle}</h3>
                          <p className="text-sm text-muted-foreground">@{follower.handle}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="following" className="mt-6">
            {following.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  Not following anyone yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {following.map((user) => (
                  <Card key={user.user_id}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={user.avatar_url || undefined} />
                          <AvatarFallback>
                            {(user.display_name || user.handle).slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <h3 className="font-semibold">{user.display_name || user.handle}</h3>
                          <p className="text-sm text-muted-foreground">@{user.handle}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="spatial" className="mt-6">
            <Card>
              <CardContent className="p-8 text-center space-y-6">
                <div className="max-w-2xl mx-auto">
                  <p className="text-lg mb-6 whitespace-pre-wrap">
                    {group?.spatial_text || "Welcome to our spatial experience. Configure this text in the admin settings."}
                  </p>
                  {group?.spatial_url && (
                    <Button
                      size="lg"
                      onClick={() => window.open(group?.spatial_url || '', '_blank', 'noopener,noreferrer')}
                      className="px-8"
                    >
                      Enter
                    </Button>
                  )}
                  {!group?.spatial_url && canEditGroup && (
                    <p className="text-sm text-muted-foreground">
                      Configure the spatial URL in admin settings to enable the Enter button
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            {canEditGroup && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Group Analytics</h2>
                  <Button onClick={loadAnalytics} disabled={loadingAnalytics}>
                    {loadingAnalytics ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Refresh'}
                  </Button>
                </div>

                {!analytics && !loadingAnalytics && (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <Button onClick={loadAnalytics}>Load Analytics</Button>
                    </CardContent>
                  </Card>
                )}

                {loadingAnalytics && (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                )}

                {analytics && !loadingAnalytics && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <Card>
                        <CardContent className="p-6">
                          <div className="text-2xl font-bold">{analytics.totalPosts}</div>
                          <p className="text-xs text-muted-foreground">Total Posts</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-6">
                          <div className="text-2xl font-bold">{analytics.totalLikes}</div>
                          <p className="text-xs text-muted-foreground">Total Likes</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-6">
                          <div className="text-2xl font-bold">{analytics.totalComments}</div>
                          <p className="text-xs text-muted-foreground">Total Comments</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-6">
                          <div className="text-2xl font-bold">{analytics.avgEngagement}</div>
                          <p className="text-xs text-muted-foreground">Avg Engagement</p>
                        </CardContent>
                      </Card>
                    </div>

                    {analytics.postsByType.length > 0 && (
                      <Card>
                        <CardContent className="p-6">
                          <h3 className="text-lg font-semibold mb-4">Content by Type</h3>
                          <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={analytics.postsByType}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Bar dataKey="count" fill="hsl(var(--primary))" />
                            </BarChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    )}

                    {analytics.recentActivity.length > 0 && (
                      <Card>
                        <CardContent className="p-6">
                          <h3 className="text-lg font-semibold mb-4">Activity (Last 7 Days)</h3>
                          <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={analytics.recentActivity}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="date" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Line type="monotone" dataKey="posts" stroke="hsl(var(--primary))" />
                              <Line type="monotone" dataKey="likes" stroke="hsl(var(--chart-2))" />
                              <Line type="monotone" dataKey="comments" stroke="hsl(var(--chart-3))" />
                            </LineChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    )}
                  </>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="admin" className="mt-6">
            {canEditGroup && (
              <Card>
                <CardContent className="p-6 space-y-6">
                  <h2 className="text-2xl font-bold mb-4">Group Settings</h2>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="font-semibold text-lg">Spatial Settings</h3>
                      
                      <div className="space-y-2">
                        <Label htmlFor="spatial-text">Spatial Tab Text</Label>
                        <textarea
                          id="spatial-text"
                          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                          value={groupSettings.spatial_text || ''}
                          onChange={(e) => setGroupSettings({
                            ...groupSettings,
                            spatial_text: e.target.value
                          })}
                          placeholder="Enter the text to display on the Spatial tab..."
                        />
                        <p className="text-xs text-muted-foreground">
                          This text will be displayed to visitors on the Spatial tab
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="spatial-url">Spatial URL</Label>
                        <Input
                          id="spatial-url"
                          type="url"
                          value={groupSettings.spatial_url || ''}
                          onChange={(e) => setGroupSettings({
                            ...groupSettings,
                            spatial_url: e.target.value
                          })}
                          placeholder="https://example.com/spatial-experience"
                        />
                        <p className="text-xs text-muted-foreground">
                          The URL that the Enter button will link to
                        </p>
                      </div>
                    </div>

                    <Button onClick={handleUpdateGroupSettings} className="w-full">
                      Save Settings
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Group Dialog */}
      <EditGroupDialog
        open={editingGroup}
        onOpenChange={setEditingGroup}
        groupName={displayName}
        existingGroup={group}
        onGroupUpdated={() => {
          loadGroup();
          loadChannels();
        }}
      />

      {/* Edit Post Dialog */}
      {editingPost && (
        <EditPostDialog
          open={true}
          onOpenChange={(open) => !open && setEditingPost(null)}
          post={editingPost}
          onPostUpdated={handleUpdatePost}
        />
      )}

      {/* Delete Post Confirmation */}
      <AlertDialog open={!!deletingPostId} onOpenChange={() => setDeletingPostId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Post</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this post? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingPostId && handleDeletePost(deletingPostId)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Video Player Dialog */}
      {selectedVideo && (
        <>
          {selectedVideo.is_360 ? (
            <Video360Viewer 
              isOpen={true}
              onClose={() => setSelectedVideo(null)}
              videoUrl={selectedVideo.media_url || ''}
              title={selectedVideo.title || 'Untitled'}
            />
          ) : (
            <Dialog open={true} onOpenChange={() => setSelectedVideo(null)}>
              <DialogContent className="max-w-5xl w-full">
                <div className="w-full">
                  <h2 className="text-2xl font-bold mb-4">{selectedVideo.title || "Untitled"}</h2>
                  {selectedVideo.media_url && (
                    <video 
                      controls 
                      className="w-full rounded-lg"
                      src={selectedVideo.media_url}
                    />
                  )}
                </div>
              </DialogContent>
            </Dialog>
          )}
        </>
      )}

      {/* Spatial Dialog */}
      {group?.spatial_url && (
        <Dialog open={spatialDialogOpen} onOpenChange={setSpatialDialogOpen}>
          <DialogContent className="max-w-7xl w-full h-[90vh] p-0" data-spatial-dialog>
            <div className="relative w-full h-full">
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-4 right-16 z-10"
                onClick={toggleFullscreen}
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </Button>
              <iframe
                src={group.spatial_url}
                className="w-full h-full rounded-lg"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; xr-spatial-tracking"
                allowFullScreen
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default Group;
