import { useState, useEffect } from "react";
import { useParams, useNavigate, Link, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PhotoAlbums from "@/components/PhotoAlbums";
import MusicAlbumGroup from "@/components/MusicAlbumGroup";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Music, Play, Star, MessageCircle, Users, Edit, FolderOpen, X, Settings, UserPlus, Pencil, Trash2, BarChart3, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Maximize, Minimize, Upload, Radio } from "lucide-react";
import CreatePostDialog from "@/components/CreatePostDialog";
import EditPostDialog from "@/components/EditPostDialog";
import Video360Viewer from "@/components/Video360Viewer";
import { toast } from "sonner";
import FollowButton from "@/components/FollowButton";
import EditChannelDialog from "@/components/EditChannelDialog";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import ChannelAnalytics from "@/components/ChannelAnalytics";
import ChannelMessagesDialog from "@/components/ChannelMessagesDialog";
import { FeaturedContent } from "@/components/FeaturedContent";
import { MinimizedFeaturedWindow } from "@/components/MinimizedFeaturedWindow";
import { AddExistingContentDialog } from "@/components/AddExistingContentDialog";
import BannerUploadSection from "@/components/BannerUploadSection";
import AvatarUploadSection from "@/components/AvatarUploadSection";
import ChannelLiveStream from "@/components/ChannelLiveStream";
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

interface Channel {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  group_name: string;
  user_id: string;
  subscription_fee_cents: number | null;
  allow_advertising: boolean | null;
  allow_feed_interactions: boolean | null;
  allow_user_posts: boolean | null;
  allow_user_uploads: boolean | null;
  spatial_text: string | null;
  spatial_url: string | null;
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
  album_id: string | null;
}

interface Profile {
  user_id: string;
  handle: string;
  display_name: string | null;
  avatar_url: string | null;
  email: string | null;
}

interface Collaborator {
  id: string;
  user_id: string;
  profiles: Profile;
}

interface DisplayCollaborator {
  id: string;
  user_id: string;
  profiles: Profile;
}

const Channel = () => {
  const { channelId } = useParams<{ channelId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin } = useIsAdmin();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [followers, setFollowers] = useState<Profile[]>([]);
  const [following, setFollowing] = useState<Profile[]>([]);
  const [editingChannel, setEditingChannel] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<Post | null>(null);
  const [channelSettings, setChannelSettings] = useState({
    subscription_fee_cents: 0,
    allow_advertising: false,
    allow_feed_interactions: true,
    allow_user_posts: false,
    allow_user_uploads: false,
    spatial_text: '',
    spatial_url: '',
  });
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [displayCollaborators, setDisplayCollaborators] = useState<DisplayCollaborator[]>([]);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [isChannelAdmin, setIsChannelAdmin] = useState(false);
  const [creatingPost, setCreatingPost] = useState(false);
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [collaboratorSearchQuery, setCollaboratorSearchQuery] = useState("");
  const [messagesDialogOpen, setMessagesDialogOpen] = useState(false);
  const [selectedAdminToAdd, setSelectedAdminToAdd] = useState<{userId: string, showAvatar: boolean} | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [spatialDialogOpen, setSpatialDialogOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFeaturedMinimized, setIsFeaturedMinimized] = useState(false);
  const [addingExistingContent, setAddingExistingContent] = useState(false);
  const [channelPosts, setChannelPosts] = useState<Post[]>([]);
  const [activeTab, setActiveTab] = useState("feed");
  const [contentTab, setContentTab] = useState("videos");

  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user || null);
    };
    getCurrentUser();
    
    // Check if navigated from Create page with tab state
    if (location.state && (location.state as any).tab) {
      setActiveTab((location.state as any).tab);
    }
    
    // Check URL parameters for tab navigation
    const params = new URLSearchParams(location.search);
    const urlTab = params.get('tab');
    const urlContentTab = params.get('contentTab');
    if (urlTab) {
      setActiveTab(urlTab);
    }
    if (urlContentTab) {
      setContentTab(urlContentTab);
    }
  }, [location]);

  useEffect(() => {
    if (channelId) {
      loadChannel();
      loadPosts();
      loadCollaborators();
      loadDisplayCollaborators();
    }
  }, [channelId]);

  useEffect(() => {
    if (channel && currentUser) {
      checkIsChannelAdmin();
    }
  }, [channel, currentUser, collaborators]);

  useEffect(() => {
    if (channel && currentUser && (currentUser.id === channel.user_id || isChannelAdmin)) {
      loadAllProfiles();
    }
  }, [channel, currentUser, isChannelAdmin]);

  const loadChannel = async () => {
    const { data, error } = await supabase
      .from("channels")
      .select("*")
      .eq("id", channelId)
      .single();

    if (error) {
      console.error("Error loading channel:", error);
      toast.error("Failed to load channel");
      return;
    }

    setChannel(data);
    setChannelSettings({
      subscription_fee_cents: data.subscription_fee_cents || 0,
      allow_advertising: data.allow_advertising || false,
      allow_feed_interactions: data.allow_feed_interactions ?? true,
      allow_user_posts: data.allow_user_posts || false,
      allow_user_uploads: data.allow_user_uploads || false,
      spatial_text: data.spatial_text || '',
      spatial_url: data.spatial_url || '',
    });
  };

  const loadPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("channel_id", channelId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading posts:", error);
      toast.error("Failed to load content");
      return;
    }

    setPosts(data || []);
    setLoading(false);
  };

  const loadCollaborators = async () => {
    const { data, error } = await supabase
      .from("channel_collaborators")
      .select("id, user_id, profiles!channel_collaborators_user_id_fkey(user_id, handle, display_name, avatar_url)")
      .eq("channel_id", channelId);

    if (!error && data) {
      setCollaborators(data as any);
    }
  };

  const loadDisplayCollaborators = async () => {
    const { data, error } = await supabase
      .from("channel_collaborators_display")
      .select("id, user_id, profiles(user_id, handle, display_name, avatar_url)")
      .eq("channel_id", channelId);

    if (!error && data) {
      setDisplayCollaborators(data as any);
    }
  };

  const checkIsChannelAdmin = async () => {
    if (!currentUser || !channelId) return;
    
    const isOwner = channel?.user_id === currentUser.id;
    const isCollaborator = collaborators.some(c => c.user_id === currentUser.id);
    
    setIsChannelAdmin(isOwner || isCollaborator || isAdmin);
  };

  const loadAllProfiles = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("user_id, handle, display_name, avatar_url, email")
      .order("display_name");

    if (!error && data) {
      setAllProfiles(data);
    }
  };

  const filteredProfiles = allProfiles.filter(profile => {
    const searchLower = adminSearchQuery.toLowerCase();
    return (
      profile.handle.toLowerCase().includes(searchLower) ||
      (profile.display_name || "").toLowerCase().includes(searchLower) ||
      (profile.email || "").toLowerCase().includes(searchLower)
    );
  });

  const filteredCollaboratorProfiles = allProfiles.filter(profile => {
    const searchLower = collaboratorSearchQuery.toLowerCase();
    return (
      profile.handle.toLowerCase().includes(searchLower) ||
      (profile.display_name || "").toLowerCase().includes(searchLower) ||
      (profile.email || "").toLowerCase().includes(searchLower)
    );
  });

  const handleAddCollaborator = async (userId: string, showAvatar: boolean = false) => {
    if (!channelId) return;

    const { error } = await supabase
      .from("channel_collaborators")
      .insert({ channel_id: channelId, user_id: userId });

    if (error) {
      console.error("Error adding collaborator:", error);
      toast.error("Failed to add collaborator");
      return;
    }

    // If showAvatar is true, also add to display collaborators
    if (showAvatar) {
      const { error: displayError } = await supabase
        .from("channel_collaborators_display")
        .insert({ channel_id: channelId, user_id: userId });

      if (displayError) {
        console.error("Error adding display collaborator:", displayError);
        // Don't fail the whole operation if display add fails
      }
    }

    toast.success("Collaborator added successfully");
    loadCollaborators();
    if (showAvatar) {
      loadDisplayCollaborators();
    }
  };

  const handleRemoveCollaborator = async (collaboratorId: string) => {
    const { error } = await supabase
      .from("channel_collaborators")
      .delete()
      .eq("id", collaboratorId);

    if (error) {
      console.error("Error removing collaborator:", error);
      toast.error("Failed to remove collaborator");
      return;
    }

    toast.success("Collaborator removed successfully");
    loadCollaborators();
  };

  const handleAddDisplayCollaborator = async (userId: string) => {
    if (!channelId) return;

    const { error } = await supabase
      .from("channel_collaborators_display")
      .insert({ channel_id: channelId, user_id: userId });

    if (error) {
      console.error("Error adding display collaborator:", error);
      toast.error("Failed to add collaborator");
      return;
    }

    toast.success("Collaborator added successfully");
    loadDisplayCollaborators();
  };

  const handleRemoveDisplayCollaborator = async (collaboratorId: string) => {
    const { error } = await supabase
      .from("channel_collaborators_display")
      .delete()
      .eq("id", collaboratorId);

    if (error) {
      console.error("Error removing display collaborator:", error);
      toast.error("Failed to remove collaborator");
      return;
    }

    toast.success("Collaborator removed successfully");
    loadDisplayCollaborators();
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

  useEffect(() => {
    if (channel) {
      loadFollowers(channel.user_id);
      loadFollowing(channel.user_id);
    }
  }, [channel]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Channel not found</p>
      </div>
    );
  }

  const handleToggleFavorite = () => {
    setIsFavorited(!isFavorited);
    toast.success(isFavorited ? "Removed from favorites" : "Added to favorites");
  };

  const handleOpenMessages = () => {
    console.log("Opening messages dialog for channel:", channel?.id);
    setMessagesDialogOpen(true);
  };

  const handleUpdateSettings = async () => {
    if (!channel) return;

    const { error } = await supabase
      .from("channels")
      .update(channelSettings)
      .eq("id", channelId);

    if (error) {
      console.error("Error updating settings:", error);
      toast.error("Failed to update settings");
      return;
    }

    toast.success("Settings updated successfully");
    loadChannel();
  };

  const videoPosts = posts.filter(post => post.type === 'video' && !post.is_360);
  const musicPosts = posts.filter(post => post.type === 'music');
  const immersivePosts = posts.filter(post => post.is_360);

  const canEditChannel = currentUser && isChannelAdmin;

  const canEditPost = (post: Post) => {
    if (!currentUser) return false;
    // Post author can edit their own post
    if (post.author_id === currentUser.id) return true;
    // Channel admins can edit any post in the channel
    if (isChannelAdmin) return true;
    return false;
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

  const handleMovePost = async (postId: string, direction: 'up' | 'down' | 'left' | 'right', postsList: any[]) => {
    const currentIndex = postsList.findIndex((p: any) => p.id === postId);
    if (currentIndex === -1) return;

    let targetIndex: number;
    if (direction === 'up' || direction === 'left') {
      targetIndex = currentIndex - 1;
    } else {
      targetIndex = currentIndex + 1;
    }
    
    if (targetIndex < 0 || targetIndex >= postsList.length) return;

    const currentPost = postsList[currentIndex];
    const targetPost = postsList[targetIndex];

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

  const uploadChannelAvatar = async (file: File) => {
    if (!channel || !currentUser) return;
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${currentUser.id}/channel-avatar-${channel.id}-${Date.now()}.${fileExt}`;
      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from('channels')
        .update({ avatar_url: urlData.publicUrl })
        .eq('id', channel.id);

      if (updateError) throw updateError;

      toast.success("Channel avatar updated!");
      loadChannel();
    } catch (error: any) {
      console.error('Avatar upload error:', error);
      toast.error(error.message || "Failed to upload avatar");
    }
  };

  const uploadGeneratedChannelAvatar = async (blob: Blob) => {
    if (!channel || !currentUser) return;
    
    try {
      const fileName = `${currentUser.id}/channel-avatar-${channel.id}-ai-${Date.now()}.png`;
      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(fileName, blob, { upsert: true });

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from('channels')
        .update({ avatar_url: urlData.publicUrl })
        .eq('id', channel.id);

      if (updateError) throw updateError;

      toast.success("AI-generated avatar uploaded!");
      loadChannel();
    } catch (error: any) {
      console.error('Avatar upload error:', error);
      toast.error(error.message || "Failed to upload avatar");
    }
  };

  const uploadChannelBanner = async (file: File) => {
    if (!channel || !currentUser) return;
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${currentUser.id}/channel-banner-${channel.id}-${Date.now()}.${fileExt}`;
      const { data, error } = await supabase.storage
        .from('banners')
        .upload(fileName, file, { upsert: true });

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from('banners')
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from('channels')
        .update({ banner_url: urlData.publicUrl })
        .eq('id', channel.id);

      if (updateError) throw updateError;

      toast.success("Channel banner updated!");
      loadChannel();
    } catch (error: any) {
      console.error('Banner upload error:', error);
      toast.error(error.message || "Failed to upload banner");
    }
  };

  const uploadGeneratedChannelBanner = async (blob: Blob) => {
    if (!channel || !currentUser) return;
    
    try {
      const fileName = `${currentUser.id}/channel-banner-${channel.id}-ai-${Date.now()}.png`;
      const { data, error } = await supabase.storage
        .from('banners')
        .upload(fileName, blob, { upsert: true });

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from('banners')
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from('channels')
        .update({ banner_url: urlData.publicUrl })
        .eq('id', channel.id);

      if (updateError) throw updateError;

      toast.success("AI-generated banner uploaded!");
      loadChannel();
    } catch (error: any) {
      console.error('Banner upload error:', error);
      toast.error(error.message || "Failed to upload banner");
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Banner */}
      {canEditChannel ? (
        <BannerUploadSection
          currentBannerUrl={channel.banner_url || undefined}
          onBannerUpload={uploadChannelBanner}
          onBannerGenerated={uploadGeneratedChannelBanner}
        />
      ) : (
        channel.banner_url && (
          <div className="w-full h-48 sm:h-64 relative">
            <img
              src={channel.banner_url}
              alt="Channel banner"
              className="w-full h-full object-cover"
            />
          </div>
        )
      )}

      {/* Channel Info */}
      <div className="container mx-auto px-4 -mt-16 relative z-10">
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 mb-6">
          {canEditChannel ? (
            <AvatarUploadSection
              currentAvatarUrl={channel.avatar_url || undefined}
              onAvatarUpload={uploadChannelAvatar}
              onAvatarGenerated={uploadGeneratedChannelAvatar}
              size="lg"
            />
          ) : (
            <Avatar className="h-32 w-32 border-4 border-background">
              <AvatarImage src={channel.avatar_url || undefined} />
              <AvatarFallback className="text-3xl">
                {channel.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          )}
          <div className="text-center sm:text-left flex-1 mt-16">
            <h1 className="text-3xl font-bold">{channel.name}</h1>
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <Link to={`/group/${encodeURIComponent(channel.group_name)}`}>
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary p-0">
                  <FolderOpen className="h-4 w-4 mr-1" />
                  {channel.group_name}
                </Button>
              </Link>
            </div>
            {channel.description && (
              <p className="mt-2 text-sm">{channel.description}</p>
            )}
            {displayCollaborators.length > 0 && (
              <div className="mt-4 flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                <span className="text-xs text-muted-foreground">Collaborators:</span>
                <div className="flex -space-x-2">
                  {displayCollaborators.map((collab) => (
                    <Link 
                      key={collab.id} 
                      to={`/profile/${collab.profiles.handle}`}
                      className="relative group"
                    >
                      <Avatar className="h-8 w-8 border-2 border-background hover:z-10 transition-all hover:scale-110">
                        <AvatarImage src={collab.profiles.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">
                          {(collab.profiles.display_name || collab.profiles.handle).slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-popover text-popover-foreground text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20">
                        {collab.profiles.display_name || collab.profiles.handle}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-2 flex-wrap justify-center">
            {canEditChannel && (
              <Button variant="outline" size="sm" onClick={() => setEditingChannel(true)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Channel
              </Button>
            )}
            {currentUser && currentUser.id !== channel.user_id && (
              <>
                <FollowButton targetUserId={channel.user_id} currentUser={currentUser} />
                <Button
                  variant={isFavorited ? "default" : "outline"}
                  size="sm"
                  onClick={handleToggleFavorite}
                >
                  <Star className={`h-4 w-4 mr-2 ${isFavorited ? 'fill-current' : ''}`} />
                  {isFavorited ? "Favorited" : "Favorite"}
                </Button>
              </>
            )}
            {currentUser && (
              <Button variant="outline" size="sm" onClick={handleOpenMessages}>
                <MessageCircle className="h-4 w-4 mr-2" />
                Message
              </Button>
            )}
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="feed">Feed</TabsTrigger>
            <TabsTrigger value="featured">Featured</TabsTrigger>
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
            {canEditChannel && (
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

          <TabsContent value="feed" className="space-y-4 mt-6">
            {isChannelAdmin && (
              <Button onClick={() => setCreatingPost(true)} className="w-full">
                <UserPlus className="h-4 w-4 mr-2" />
                Create Post
              </Button>
            )}
            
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

          <TabsContent value="featured" className="mt-6">
            {canEditChannel && (
              <div className="flex gap-2 mb-4">
                <Button 
                  onClick={() => navigate('/create', { state: { featured: true, channelId: channel.id } })}
                  className="flex-1"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Upload New Content
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setAddingExistingContent(true)}
                  className="flex-1"
                >
                  <FolderOpen className="h-4 w-4 mr-2" />
                  Add Existing Content
                </Button>
              </div>
            )}
            <FeaturedContent 
              channelId={channelId!}
              channelName={channel?.name || ""}
              onMinimize={() => setIsFeaturedMinimized(true)}
            />
          </TabsContent>

          {/* Add Existing Content Dialog */}
          <AddExistingContentDialog
            open={addingExistingContent}
            onOpenChange={setAddingExistingContent}
            channelId={channelId!}
            onSuccess={loadPosts}
          />

          <TabsContent value="content" className="space-y-6 mt-6">
            <Tabs value={contentTab} onValueChange={setContentTab} className="w-full">
              <TabsList>
                <TabsTrigger value="videos">Videos</TabsTrigger>
                <TabsTrigger value="music">Music</TabsTrigger>
                <TabsTrigger value="immersive">Immersive</TabsTrigger>
                <TabsTrigger value="photos">Photos</TabsTrigger>
                <TabsTrigger value="livestreams">Live Streams</TabsTrigger>
              </TabsList>

              <TabsContent value="videos" className="mt-6">
                {canEditChannel && (
                  <Button 
                    onClick={() => navigate('/create', { state: { returnTo: 'channel', channelId: channel.id, contentTab: 'videos' } })}
                    className="mb-4 w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Video
                  </Button>
                )}
                {videoPosts.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No videos uploaded yet
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {videoPosts.map((post, index) => (
                      <div key={post.id} className="relative">
                        {(isChannelAdmin || isAdmin) && (
                          <>
                            <div className="absolute -left-12 top-4 flex flex-col gap-1 z-10">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 glass-card"
                                onClick={() => handleMovePost(post.id, 'up', videoPosts)}
                                disabled={index === 0}
                              >
                                <ChevronUp className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 glass-card"
                                onClick={() => handleMovePost(post.id, 'down', videoPosts)}
                                disabled={index === videoPosts.length - 1}
                              >
                                <ChevronDown className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="absolute top-[-2.5rem] left-1/2 -translate-x-1/2 flex gap-1 z-10">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 glass-card"
                                onClick={() => handleMovePost(post.id, 'left', videoPosts)}
                                disabled={index === 0}
                              >
                                <ChevronLeft className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 glass-card"
                                onClick={() => handleMovePost(post.id, 'right', videoPosts)}
                                disabled={index === videoPosts.length - 1}
                              >
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            </div>
                          </>
                        )}
                        <Card className="overflow-hidden">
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
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="music" className="mt-6">
                {canEditChannel && (
                  <Button 
                    onClick={() => navigate('/create', { state: { returnTo: 'channel', channelId: channel.id, contentTab: 'music', activeTab: 'music' } })}
                    className="mb-4 w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Music
                  </Button>
                )}
                <MusicAlbumGroup
                  posts={musicPosts}
                  albums={[]}
                  channelId={channel?.id}
                  canEdit={canEditChannel}
                />
              </TabsContent>

              <TabsContent value="immersive" className="mt-6">
                {canEditChannel && (
                  <Button 
                    onClick={() => navigate('/create', { state: { returnTo: 'channel', channelId: channel.id, contentTab: 'immersive', is360: true } })}
                    className="mb-4 w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Immersive Content
                  </Button>
                )}
                {immersivePosts.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No immersive content uploaded yet
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {immersivePosts.map((post, index) => (
                      <div key={post.id} className="relative">
                        {(isChannelAdmin || isAdmin) && (
                          <>
                            <div className="absolute -left-12 top-4 flex flex-col gap-1 z-10">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 glass-card"
                                onClick={() => handleMovePost(post.id, 'up', immersivePosts)}
                                disabled={index === 0}
                              >
                                <ChevronUp className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 glass-card"
                                onClick={() => handleMovePost(post.id, 'down', immersivePosts)}
                                disabled={index === immersivePosts.length - 1}
                              >
                                <ChevronDown className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="absolute top-[-2.5rem] left-1/2 -translate-x-1/2 flex gap-1 z-10">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 glass-card"
                                onClick={() => handleMovePost(post.id, 'left', immersivePosts)}
                                disabled={index === 0}
                              >
                                <ChevronLeft className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 glass-card"
                                onClick={() => handleMovePost(post.id, 'right', immersivePosts)}
                                disabled={index === immersivePosts.length - 1}
                              >
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            </div>
                          </>
                        )}
                        <Card className="overflow-hidden">
                        <CardContent className="p-0">
                          <div 
                            className="relative cursor-pointer group"
                            onClick={() => setSelectedVideo(post)}
                          >
                            {post.thumbnail_url ? (
                              <img
                                src={post.thumbnail_url}
                                alt={post.title || "360 Content"}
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
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="photos" className="mt-6">
                <PhotoAlbums
                  channelId={channelId}
                  canEdit={canEditChannel}
                />
              </TabsContent>

              <TabsContent value="livestreams" className="mt-6">
                {canEditChannel && (
                  <div className="mb-6">
                    <ChannelLiveStream channelId={channel.id} />
                  </div>
                )}
                
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Past Streams</h3>
                  {posts.filter(p => p.type === 'livestream').length === 0 ? (
                    <Card>
                      <CardContent className="p-8 text-center text-muted-foreground">
                        No live streams yet
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {posts.filter(p => p.type === 'livestream').map((stream) => (
                        <Card key={stream.id} className="overflow-hidden">
                          <CardContent className="p-0">
                            <div className="relative">
                              {stream.thumbnail_url ? (
                                <img
                                  src={stream.thumbnail_url}
                                  alt={stream.title || "Stream"}
                                  className="w-full h-48 object-cover"
                                />
                              ) : (
                                <div className="w-full h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                                  <Radio className="h-12 w-12 text-primary" />
                                </div>
                              )}
                            </div>
                            <div className="p-4">
                              <h3 className="font-semibold line-clamp-2">{stream.title || "Untitled Stream"}</h3>
                              <p className="text-sm text-muted-foreground mt-1">
                                {new Date(stream.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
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
                    {channel.spatial_text || "Welcome to our spatial experience. Configure this text in the admin settings."}
                  </p>
                  {channel.spatial_url && (
                    <Button
                      size="lg"
                      onClick={() => window.open(channel.spatial_url || '', '_blank', 'noopener,noreferrer')}
                      className="px-8"
                    >
                      Enter
                    </Button>
                  )}
                  {!channel.spatial_url && canEditChannel && (
                    <p className="text-sm text-muted-foreground">
                      Configure the spatial URL in admin settings to enable the Enter button
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            {canEditChannel && channelId && (
              <ChannelAnalytics channelId={channelId} />
            )}
          </TabsContent>

          <TabsContent value="admin" className="mt-6">
            <div className="space-y-4">
              <Card>
                <CardContent className="p-6 space-y-6">
                  <h2 className="text-2xl font-bold mb-4">Channel Settings</h2>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="subscription-fee">Channel Subscription Fee (in cents)</Label>
                      <Input
                        id="subscription-fee"
                        type="number"
                        min="0"
                        value={channelSettings.subscription_fee_cents}
                        onChange={(e) => setChannelSettings({
                          ...channelSettings,
                          subscription_fee_cents: parseInt(e.target.value) || 0
                        })}
                        placeholder="0"
                      />
                      <p className="text-xs text-muted-foreground">
                        Enter amount in cents (e.g., 500 = $5.00)
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="allow-advertising"
                        checked={channelSettings.allow_advertising}
                        onCheckedChange={(checked) => setChannelSettings({
                          ...channelSettings,
                          allow_advertising: checked as boolean
                        })}
                      />
                      <Label htmlFor="allow-advertising" className="cursor-pointer">
                        Allow advertising on the feed
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="allow-interactions"
                        checked={channelSettings.allow_feed_interactions}
                        onCheckedChange={(checked) => setChannelSettings({
                          ...channelSettings,
                          allow_feed_interactions: checked as boolean
                        })}
                      />
                      <Label htmlFor="allow-interactions" className="cursor-pointer">
                        Allow users to comment, like and share posts on the feed
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="allow-posts"
                        checked={channelSettings.allow_user_posts}
                        onCheckedChange={(checked) => setChannelSettings({
                          ...channelSettings,
                          allow_user_posts: checked as boolean
                        })}
                      />
                      <Label htmlFor="allow-posts" className="cursor-pointer">
                        Allow users to post on the feed
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="allow-uploads"
                        checked={channelSettings.allow_user_uploads}
                        onCheckedChange={(checked) => setChannelSettings({
                          ...channelSettings,
                          allow_user_uploads: checked as boolean
                        })}
                      />
                      <Label htmlFor="allow-uploads" className="cursor-pointer">
                        Allow users to upload content onto the feed
                      </Label>
                    </div>

                    <div className="space-y-2 pt-4 border-t">
                      <h3 className="font-semibold text-lg">Spatial Settings</h3>
                      
                      <div className="space-y-2">
                        <Label htmlFor="spatial-text">Spatial Tab Text</Label>
                        <textarea
                          id="spatial-text"
                          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                          value={channelSettings.spatial_text || ''}
                          onChange={(e) => setChannelSettings({
                            ...channelSettings,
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
                          value={channelSettings.spatial_url || ''}
                          onChange={(e) => setChannelSettings({
                            ...channelSettings,
                            spatial_url: e.target.value
                          })}
                          placeholder="https://example.com/spatial-experience"
                        />
                        <p className="text-xs text-muted-foreground">
                          The URL that the Enter button will link to
                        </p>
                      </div>
                    </div>

                    <Button onClick={handleUpdateSettings} className="w-full">
                      Save Settings
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {(currentUser?.id === channel?.user_id || isChannelAdmin) && (
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <div>
                      <h3 className="text-xl font-bold mb-2">Channel Admins</h3>
                      <p className="text-sm text-muted-foreground">
                        Channel admins can edit channel settings, access this admin tab, and create posts on the feed.
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 italic">
                        Note: Master admin (Ian Burke) has universal access across the entire platform.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <Label>Add Channel Admin</Label>
                        <p className="text-xs text-muted-foreground mb-2">
                          Search by handle or email to find users
                        </p>
                      </div>
                      
                      <Input
                        type="text"
                        placeholder="Search by handle or email..."
                        value={adminSearchQuery}
                        onChange={(e) => setAdminSearchQuery(e.target.value)}
                        className="w-full"
                      />

                      {adminSearchQuery && (
                        <div className="space-y-2 max-h-64 overflow-y-auto border rounded-lg p-2">
                          {filteredProfiles
                            .filter(p => 
                              p.user_id !== channel?.user_id && 
                              !collaborators.some(c => c.user_id === p.user_id)
                            )
                            .map((profile) => (
                              <Card key={profile.user_id} className="p-3">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-2 flex-1">
                                    <Avatar className="h-8 w-8">
                                      <AvatarImage src={profile.avatar_url || undefined} />
                                      <AvatarFallback className="text-xs">
                                        {(profile.display_name || profile.handle).slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                      <p className="text-sm font-medium">
                                        {profile.display_name || profile.handle}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        @{profile.handle}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-2">
                                      <Checkbox
                                        id={`show-avatar-${profile.user_id}`}
                                        checked={selectedAdminToAdd?.userId === profile.user_id && selectedAdminToAdd?.showAvatar}
                                        onCheckedChange={(checked) => 
                                          setSelectedAdminToAdd({userId: profile.user_id, showAvatar: checked as boolean})
                                        }
                                      />
                                      <Label htmlFor={`show-avatar-${profile.user_id}`} className="text-xs cursor-pointer whitespace-nowrap">
                                        Show avatar
                                      </Label>
                                    </div>
                                    <Button
                                      variant="default"
                                      size="sm"
                                      onClick={() => {
                                        const showAvatar = selectedAdminToAdd?.userId === profile.user_id ? selectedAdminToAdd.showAvatar : false;
                                        handleAddCollaborator(profile.user_id, showAvatar);
                                        setAdminSearchQuery("");
                                        setSelectedAdminToAdd(null);
                                      }}
                                    >
                                      <UserPlus className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              </Card>
                            ))}
                          {filteredProfiles.filter(p => 
                            p.user_id !== channel?.user_id && 
                            !collaborators.some(c => c.user_id === p.user_id)
                          ).length === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-4">
                              No users found matching "{adminSearchQuery}"
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Current Channel Admins</Label>
                      {collaborators.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No additional admins yet. You are the only channel admin.</p>
                      ) : (
                        <div className="space-y-2">
                          {collaborators.map((collab) => (
                            <Card key={collab.id}>
                              <CardContent className="p-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                      <AvatarImage src={collab.profiles.avatar_url || undefined} />
                                      <AvatarFallback className="text-xs">
                                        {(collab.profiles.display_name || collab.profiles.handle).slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="font-medium text-sm">
                                        {collab.profiles.display_name || collab.profiles.handle}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        @{collab.profiles.handle}
                                      </p>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveCollaborator(collab.id)}
                                    title="Remove admin access"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {(currentUser?.id === channel?.user_id || isChannelAdmin) && (
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <div>
                      <h3 className="text-xl font-bold mb-2">Channel Collaborators</h3>
                      <p className="text-sm text-muted-foreground">
                        Collaborators are featured on the channel page. They may or may not have admin permissions.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <Label>Add Collaborator</Label>
                        <p className="text-xs text-muted-foreground mb-2">
                          Search by handle or email to find users
                        </p>
                      </div>
                      
                      <Input
                        type="text"
                        placeholder="Search by handle or email..."
                        value={collaboratorSearchQuery}
                        onChange={(e) => setCollaboratorSearchQuery(e.target.value)}
                        className="w-full"
                      />

                      {collaboratorSearchQuery && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto border rounded-lg p-2">
                          {filteredCollaboratorProfiles
                            .filter(p => 
                              p.user_id !== channel?.user_id && 
                              !displayCollaborators.some(c => c.user_id === p.user_id)
                            )
                            .map((profile) => (
                              <Button
                                key={profile.user_id}
                                variant="outline"
                                size="sm"
                                className="justify-start h-auto py-2"
                                onClick={() => {
                                  handleAddDisplayCollaborator(profile.user_id);
                                  setCollaboratorSearchQuery("");
                                }}
                              >
                                <Avatar className="h-6 w-6 mr-2">
                                  <AvatarImage src={profile.avatar_url || undefined} />
                                  <AvatarFallback className="text-xs">
                                    {(profile.display_name || profile.handle).slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="text-left">
                                  <p className="text-sm font-medium">
                                    {profile.display_name || profile.handle}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    @{profile.handle}
                                  </p>
                                </div>
                              </Button>
                            ))}
                          {filteredCollaboratorProfiles.filter(p => 
                            p.user_id !== channel?.user_id && 
                            !displayCollaborators.some(c => c.user_id === p.user_id)
                          ).length === 0 && (
                            <p className="text-sm text-muted-foreground col-span-2 text-center py-4">
                              No users found matching "{collaboratorSearchQuery}"
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Current Collaborators</Label>
                      {displayCollaborators.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No collaborators added yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {displayCollaborators.map((collab) => (
                            <Card key={collab.id}>
                              <CardContent className="p-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                      <AvatarImage src={collab.profiles.avatar_url || undefined} />
                                      <AvatarFallback className="text-xs">
                                        {(collab.profiles.display_name || collab.profiles.handle).slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="font-medium text-sm">
                                        {collab.profiles.display_name || collab.profiles.handle}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        @{collab.profiles.handle}
                                      </p>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveDisplayCollaborator(collab.id)}
                                    title="Remove collaborator"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Channel Dialog */}
      <EditChannelDialog
        open={editingChannel}
        onOpenChange={setEditingChannel}
        channel={channel}
        onChannelUpdated={() => {
          loadChannel();
          loadPosts();
          loadCollaborators();
          loadDisplayCollaborators();
        }}
        collaborators={collaborators}
        allProfiles={allProfiles}
        adminSearchQuery={adminSearchQuery}
        setAdminSearchQuery={setAdminSearchQuery}
        onAddCollaborator={handleAddCollaborator}
        onRemoveCollaborator={handleRemoveCollaborator}
        isOwner={currentUser?.id === channel?.user_id}
        displayCollaborators={displayCollaborators}
        collaboratorSearchQuery={collaboratorSearchQuery}
        setCollaboratorSearchQuery={setCollaboratorSearchQuery}
        onAddDisplayCollaborator={handleAddDisplayCollaborator}
        onRemoveDisplayCollaborator={handleRemoveDisplayCollaborator}
      />

      {/* Create Post Dialog */}
      <CreatePostDialog
        open={creatingPost}
        onOpenChange={setCreatingPost}
        onPostCreated={() => {
          loadPosts();
        }}
        channelId={channelId}
        hideCategories={true}
      />

      {/* Edit Post Dialog */}
      {editingPost && (
        <EditPostDialog
          open={!!editingPost}
          onOpenChange={(open) => !open && setEditingPost(null)}
          post={editingPost}
          onPostUpdated={handleUpdatePost}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingPostId} onOpenChange={(open) => !open && setDeletingPostId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Post</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this post? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingPostId && handleDeletePost(deletingPostId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Video Player */}
      {selectedVideo && selectedVideo.is_360 && (
        <Video360Viewer
          isOpen={true}
          onClose={() => setSelectedVideo(null)}
          videoUrl={selectedVideo.media_url || ''}
          title={selectedVideo.title || ''}
        />
      )}
      
      {selectedVideo && !selectedVideo.is_360 && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="relative w-full max-w-6xl">
            <Button
              variant="ghost"
              size="icon"
              className="absolute -top-12 right-0 text-white hover:bg-white/10"
              onClick={() => setSelectedVideo(null)}
            >
              <X className="h-6 w-6" />
            </Button>
            {(() => {
              const embedUrl = getYouTubeEmbedUrl(selectedVideo.media_url || '');
              const shouldUseIframe = embedUrl || isEmbedUrl(selectedVideo.media_url || '');
              
              return shouldUseIframe ? (
                <iframe
                  src={embedUrl || selectedVideo.media_url || ''}
                  className="w-full aspect-video rounded-lg"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={selectedVideo.title || 'Video'}
                />
              ) : (
                <video
                  src={selectedVideo.media_url || ''}
                  controls
                  autoPlay
                  className="w-full rounded-lg"
                >
                  Your browser does not support the video tag.
                </video>
              );
            })()}
          </div>
        </div>
      )}

      {/* Channel Messages Dialog */}
      {channel && (
        <ChannelMessagesDialog
          channelId={channel.id}
          channelName={channel.name}
          isAdmin={isChannelAdmin}
          open={messagesDialogOpen}
          onOpenChange={setMessagesDialogOpen}
        />
      )}

      {/* Spatial Experience Dialog */}
      <Dialog open={spatialDialogOpen} onOpenChange={setSpatialDialogOpen}>
        <DialogContent 
          className="max-w-[95vw] w-full h-[90vh] p-0"
          data-spatial-dialog
        >
          <div className="relative w-full h-full">
            <Button
              variant="secondary"
              size="icon"
              className="absolute top-4 right-4 z-50 glass-card"
              onClick={toggleFullscreen}
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </Button>
            <iframe
              src={channel?.spatial_url || ''}
              className="w-full h-full border-0 rounded-lg"
              title="Spatial Experience"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; xr-spatial-tracking"
              allowFullScreen
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Minimized Featured Window */}
      {isFeaturedMinimized && channel && (
        <MinimizedFeaturedWindow
          channelName={channel.name}
          onExpand={() => setIsFeaturedMinimized(false)}
          onClose={() => setIsFeaturedMinimized(false)}
        />
      )}
    </div>
  );
};

export default Channel;
