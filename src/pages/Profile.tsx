import { formatDistanceToNow } from 'date-fns';
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import { Heart, MessageCircle, Share, MoreHorizontal, Edit, UserPlus, Camera, MapPin, Link as LinkIcon, Calendar, Play, Music, Video, Zap, Plus, Settings, Trash, X, Globe, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import BannerUploadSection from '@/components/BannerUploadSection';
import AvatarUploadSection from '@/components/AvatarUploadSection';
import { useImageGeneration } from '@/hooks/useImageGeneration';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PhotoAlbums from '@/components/PhotoAlbums';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import UsersTab from '@/components/UsersTab';
import { useToast } from '@/hooks/use-toast';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import CreateProfileDialog from '@/components/CreateProfileDialog';
import CreatePostDialog from '@/components/CreatePostDialog';
import EditPostDialog from '@/components/EditPostDialog';
import Messages from '@/components/Messages';
import FollowButton from '@/components/FollowButton';
import ConnectionButton from '@/components/ConnectionButton';
import ContentViewer from '@/components/ContentViewer';
import ConvertToChannelForm from '@/components/ConvertToChannelForm';

// Mock user data
const user = {
  name: 'Alex Chen',
  handle: 'alexchen',
  bio: 'Digital artist exploring the intersection of consciousness and technology. Creating immersive experiences that blur the line between reality and imagination.',
  avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
  banner: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&h=400&fit=crop',
  location: 'San Francisco, CA',
  website: 'alexchen.art',
  joinDate: 'March 2023',
  verified: true,
  followers: 12400,
  following: 892,
  connections: 156,
  posts: 234
};
const posts = [{
  id: 1,
  type: 'image',
  content: 'Latest holographic art piece exploring digital consciousness',
  media: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=400&fit=crop',
  likes: 234,
  comments: 45,
  timestamp: '2h ago'
}, {
  id: 2,
  type: 'video',
  content: 'Behind the scenes of my latest installation',
  media: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=400&h=400&fit=crop',
  likes: 156,
  comments: 23,
  timestamp: '1d ago'
}];
export default function Profile() {
  const [activeTab, setActiveTab] = useState('posts');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isCreateProfileOpen, setIsCreateProfileOpen] = useState(false);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [isEditPostOpen, setIsEditPostOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    handle: '',
    displayName: '',
    bio: '',
    location: '',
    websiteUrl: ''
  });
  const [profile, setProfile] = useState<any>(null);
  const [userPosts, setUserPosts] = useState<any[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [connectionCount, setConnectionCount] = useState(0);
  const [followingUsers, setFollowingUsers] = useState<any[]>([]);
  const [followerUsers, setFollowerUsers] = useState<any[]>([]);
  const [connectionUsers, setConnectionUsers] = useState<any[]>([]);
  const [connectionMessages, setConnectionMessages] = useState<any[]>([]);
  const [contentViewerOpen, setContentViewerOpen] = useState(false);
  const [selectedContent, setSelectedContent] = useState<{
    url: string;
    type: string;
    title: string;
    is360: boolean;
  } | null>(null);
  const [userChannels, setUserChannels] = useState<any[]>([]);
  const [availableChannels, setAvailableChannels] = useState<any[]>([]);
  const [isAddChannelDialogOpen, setIsAddChannelDialogOpen] = useState(false);
  const {
    toast
  } = useToast();
  const {
    isAdmin
  } = useIsAdmin();
  const navigate = useNavigate();
  const {
    handle
  } = useParams();
  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };
  useEffect(() => {
    // Set up auth listener and check for existing session
    const {
      data: {
        subscription
      }
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    // Check for existing session and load appropriate profile
    supabase.auth.getSession().then(({
      data: {
        session
      }
    }) => {
      setSession(session);
      setUser(session?.user ?? null);

      // Always prioritize handle parameter if present
      if (handle) {
        // Load specific user's profile by handle
        loadProfileByHandle(handle);
      } else if (session?.user) {
        // No handle specified, load current user's own profile
        loadUserProfile(session.user.id);
      } else {
        // No session and no handle - show empty state
        setLoading(false);
      }
    });
    return () => subscription.unsubscribe();
  }, [handle]);
  const loadUserProfile = async (userId: string) => {
    try {
      const {
        data,
        error
      } = await supabase.from('profiles').select('*').eq('user_id', userId).single();
      if (data) {
        setProfile(data);
        await loadUserPosts(userId);
        await loadFollowCounts(userId);
        await loadUserChannels(userId);
        await loadAvailableChannels(userId);
      } else if (error && error.code !== 'PGRST116') {
        console.error('Error loading profile:', error);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  };
  const loadProfileByHandle = async (profileHandle: string) => {
    try {
      const {
        data,
        error
      } = await supabase.from('profiles').select('*').eq('handle', profileHandle).single();
      if (data) {
        setProfile(data);
        await loadUserPosts(data.user_id);
        await loadFollowCounts(data.user_id);
        await loadUserChannels(data.user_id);
        await loadAvailableChannels(data.user_id);
      }
    } catch (error) {
      console.error('Error loading profile by handle:', error);
    } finally {
      setLoading(false);
    }
  };
  const loadProfile = async (userId: string) => {
    const {
      data,
      error
    } = await supabase.from('profiles').select('*').eq('user_id', userId).single();
    if (data) {
      setProfile(data);
    }
  };
  const loadUserPosts = async (userId: string) => {
    const {
      data,
      error
    } = await supabase.from('posts').select('*').eq('author_id', userId).order('display_order', {
      ascending: true,
      nullsFirst: false
    }).order('created_at', {
      ascending: false
    });
    if (data) {
      setUserPosts(data);
    }
  };

  const loadUserChannels = async (userId: string) => {
    try {
      // Get channels owned by user
      const { data: ownedChannels } = await supabase
        .from('channels')
        .select('*, is_owner:user_id')
        .eq('user_id', userId);

      // Get channels where user is a collaborator
      const { data: collaboratorChannels } = await supabase
        .from('channel_collaborators')
        .select('channel_id, channels(*)')
        .eq('user_id', userId);

      const collaboratedChannels = collaboratorChannels?.map(c => ({
        ...c.channels,
        is_owner: false
      })) || [];

      const allUserChannels = [
        ...(ownedChannels?.map(c => ({ ...c, is_owner: true })) || []),
        ...collaboratedChannels
      ];

      setUserChannels(allUserChannels);
    } catch (error) {
      console.error('Error loading user channels:', error);
    }
  };

  const loadAvailableChannels = async (userId: string) => {
    try {
      // Get all channels that user doesn't own or collaborate on
      const { data: allChannels } = await supabase
        .from('channels')
        .select('*')
        .neq('user_id', userId);

      // Get channels where user is already a collaborator
      const { data: userCollabs } = await supabase
        .from('channel_collaborators')
        .select('channel_id')
        .eq('user_id', userId);

      const collabChannelIds = userCollabs?.map(c => c.channel_id) || [];
      
      const available = allChannels?.filter(c => !collabChannelIds.includes(c.id)) || [];
      setAvailableChannels(available);
    } catch (error) {
      console.error('Error loading available channels:', error);
    }
  };

  const handleAddCollaborator = async (channelId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('channel_collaborators')
        .insert({
          channel_id: channelId,
          user_id: user.id
        });

      if (error) throw error;

      toast({
        title: "Added to channel",
        description: "You can now edit this channel"
      });

      await loadUserChannels(user.id);
      await loadAvailableChannels(user.id);
      setIsAddChannelDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Failed to add",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleRemoveCollaborator = async (channelId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('channel_collaborators')
        .delete()
        .eq('channel_id', channelId)
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: "Removed from channel",
        description: "You no longer have edit access"
      });

      await loadUserChannels(user.id);
      await loadAvailableChannels(user.id);
    } catch (error: any) {
      toast({
        title: "Failed to remove",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const loadFollowCounts = async (userId: string) => {
    try {
      // Get follower count and follower IDs
      const {
        data: followers
      } = await supabase.from('follows').select('id, follower_id').eq('following_id', userId);

      // Get following count and following IDs
      const {
        data: following
      } = await supabase.from('follows').select('id, following_id').eq('follower_id', userId);

      // Get connection count and connection IDs
      const {
        data: connections
      } = await supabase.from('connections').select('id, requester_id, recipient_id').eq('status', 'accepted').or(`requester_id.eq.${userId},recipient_id.eq.${userId}`);

      // Get all connection messages (sent and received) for the current user
      const {
        data: messages
      } = await supabase.from('connections').select('*, requester:profiles!connections_requester_id_fkey(user_id, handle, display_name, avatar_url, is_verified), recipient:profiles!connections_recipient_id_fkey(user_id, handle, display_name, avatar_url, is_verified)').or(`requester_id.eq.${userId},recipient_id.eq.${userId}`).not('message', 'is', null).order('created_at', {
        ascending: false
      });
      setFollowerCount(followers?.length || 0);
      setFollowingCount(following?.length || 0);
      setConnectionCount(connections?.length || 0);
      setConnectionMessages(messages || []);

      // Get follower profiles
      if (followers && followers.length > 0) {
        const followerIds = followers.map(f => f.follower_id);
        const {
          data: followerProfiles
        } = await supabase.from('profiles').select('user_id, handle, display_name, avatar_url, bio, is_verified').in('user_id', followerIds);
        setFollowerUsers(followerProfiles || []);
      } else {
        setFollowerUsers([]);
      }

      // Get following profiles
      if (following && following.length > 0) {
        const followingIds = following.map(f => f.following_id);
        const {
          data: followingProfiles
        } = await supabase.from('profiles').select('user_id, handle, display_name, avatar_url, bio, is_verified').in('user_id', followingIds);
        setFollowingUsers(followingProfiles || []);
      } else {
        setFollowingUsers([]);
      }

      // Get connection profiles
      if (connections && connections.length > 0) {
        const connectionIds = connections.map(c => c.requester_id === userId ? c.recipient_id : c.requester_id);
        const {
          data: connectionProfiles
        } = await supabase.from('profiles').select('user_id, handle, display_name, avatar_url, bio, is_verified').in('user_id', connectionIds);
        setConnectionUsers(connectionProfiles || []);
      } else {
        setConnectionUsers([]);
      }
    } catch (error) {
      console.error('Error loading follow counts:', error);
      setFollowerUsers([]);
      setFollowingUsers([]);
      setConnectionUsers([]);
      setConnectionMessages([]);
    }
  };
  const handleProfileCreated = async (newProfile: any) => {
    setProfile(newProfile);
    if (user) {
      await loadUserPosts(user.id);
    }
  };
  const handlePostCreated = () => {
    if (user) {
      loadUserPosts(user.id);
    }
  };
  const handleDeletePost = async (postId: string) => {
    try {
      const {
        error
      } = await supabase.from('posts').delete().eq('id', postId);
      if (error) throw error;
      toast({
        title: "Post deleted",
        description: "Your post has been deleted successfully."
      });

      // Reload posts
      if (user) {
        loadUserPosts(user.id);
      }
    } catch (error: any) {
      console.error('Delete error:', error);
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const handleMovePost = async (postId: string, direction: 'up' | 'down' | 'left' | 'right') => {
    const currentIndex = userPosts.findIndex(p => p.id === postId);
    if (currentIndex === -1) return;
    let targetIndex: number;
    if (direction === 'up' || direction === 'left') {
      targetIndex = currentIndex - 1;
    } else {
      targetIndex = currentIndex + 1;
    }
    if (targetIndex < 0 || targetIndex >= userPosts.length) return;
    const currentPost = userPosts[currentIndex];
    const targetPost = userPosts[targetIndex];

    // Swap display_order values
    const currentOrder = currentPost.display_order ?? currentIndex;
    const targetOrder = targetPost.display_order ?? targetIndex;
    await supabase.from('posts').update({
      display_order: targetOrder
    }).eq('id', currentPost.id);
    await supabase.from('posts').update({
      display_order: currentOrder
    }).eq('id', targetPost.id);
    if (user) {
      await loadUserPosts(user.id);
    }
  };
  const handleEditPost = (post: any) => {
    setEditingPost(post);
    setIsEditPostOpen(true);
  };
  const handleUpdatePost = async (postId: string, updates: any) => {
    try {
      const {
        error
      } = await supabase.from('posts').update(updates).eq('id', postId);
      if (error) throw error;
      toast({
        title: "Post updated",
        description: "Your post has been updated successfully."
      });
      if (user) {
        loadUserPosts(user.id);
      }
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const handleSaveProfile = async () => {
    if (!profile) return;
    try {
      const {
        error
      } = await supabase.from('profiles').update({
        handle: editFormData.handle,
        display_name: editFormData.displayName,
        bio: editFormData.bio,
        location: editFormData.location,
        website_url: editFormData.websiteUrl
      }).eq('id', profile.id);
      if (error) throw error;
      setProfile(prev => prev ? {
        ...prev,
        handle: editFormData.handle,
        display_name: editFormData.displayName,
        bio: editFormData.bio,
        location: editFormData.location,
        website_url: editFormData.websiteUrl
      } : prev);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully."
      });
      setIsEditDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const uploadProfilePicture = async (file: File) => {
    if (!profile) return;
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profile.user_id}/avatar-${Date.now()}.${fileExt}`;
      const {
        data,
        error
      } = await supabase.storage.from('avatars').upload(fileName, file, {
        upsert: true
      });
      if (error) throw error;
      const {
        data: urlData
      } = supabase.storage.from('avatars').getPublicUrl(fileName);

      // Update profile with new avatar URL
      const {
        error: updateError
      } = await supabase.from('profiles').update({
        avatar_url: urlData.publicUrl
      }).eq('id', profile.id);
      if (updateError) {
        console.error('Profile update error:', updateError);
        throw updateError;
      }

      // Update local state immediately
      setProfile(prev => prev ? {
        ...prev,
        avatar_url: urlData.publicUrl
      } : prev);
      toast({
        title: "Profile picture updated!",
        description: "Your new profile picture has been uploaded."
      });
      await loadProfile(profile.user_id);
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const uploadBanner = async (file: File) => {
    if (!profile) return;
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profile.user_id}/banner-${Date.now()}.${fileExt}`;
      const {
        data,
        error
      } = await supabase.storage.from('banners').upload(fileName, file, {
        upsert: true
      });
      if (error) throw error;
      const {
        data: urlData
      } = supabase.storage.from('banners').getPublicUrl(fileName);

      // Update profile with new banner URL
      const {
        error: updateError
      } = await supabase.from('profiles').update({
        banner_url: urlData.publicUrl
      }).eq('id', profile.id);
      if (updateError) {
        console.error('Banner update error:', updateError);
        throw updateError;
      }

      // Update local state immediately
      setProfile(prev => prev ? {
        ...prev,
        banner_url: urlData.publicUrl
      } : prev);
      toast({
        title: "Banner updated!",
        description: "Your new banner has been uploaded."
      });
      await loadProfile(profile.user_id);
    } catch (error: any) {
      toast({
        title: "Banner upload failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const uploadGeneratedBanner = async (blob: Blob) => {
    if (!profile) return;
    try {
      const fileName = `${profile.user_id}/banner-ai-${Date.now()}.png`;
      const {
        data,
        error
      } = await supabase.storage.from('banners').upload(fileName, blob, {
        upsert: true
      });
      if (error) throw error;
      const {
        data: urlData
      } = supabase.storage.from('banners').getPublicUrl(fileName);

      // Update profile with new banner URL
      const {
        error: updateError
      } = await supabase.from('profiles').update({
        banner_url: urlData.publicUrl
      }).eq('id', profile.id);
      if (updateError) {
        console.error('Banner update error:', updateError);
        throw updateError;
      }

      // Update local state immediately
      setProfile(prev => prev ? {
        ...prev,
        banner_url: urlData.publicUrl
      } : prev);
      toast({
        title: "AI Banner generated!",
        description: "Your new AI-generated banner has been uploaded."
      });
      await loadProfile(profile.user_id);
    } catch (error: any) {
      toast({
        title: "Banner upload failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const uploadGeneratedAvatar = async (blob: Blob) => {
    if (!profile) return;
    try {
      const fileName = `${profile.user_id}/avatar-ai-${Date.now()}.png`;
      const {
        data,
        error
      } = await supabase.storage.from('avatars').upload(fileName, blob, {
        upsert: true
      });
      if (error) throw error;
      const {
        data: urlData
      } = supabase.storage.from('avatars').getPublicUrl(fileName);

      // Update profile with new avatar URL
      const {
        error: updateError
      } = await supabase.from('profiles').update({
        avatar_url: urlData.publicUrl
      }).eq('id', profile.id);
      if (updateError) {
        console.error('Avatar update error:', updateError);
        throw updateError;
      }

      // Update local state immediately
      setProfile(prev => prev ? {
        ...prev,
        avatar_url: urlData.publicUrl
      } : prev);
      toast({
        title: "AI Avatar generated!",
        description: "Your new AI-generated avatar has been uploaded."
      });
      await loadProfile(profile.user_id);
    } catch (error: any) {
      toast({
        title: "Avatar upload failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  if (loading) {
    return <div className="max-w-4xl mx-auto">
        <Card className="glass-card glow-hover mb-6">
          <CardContent className="pt-6">
            <div className="animate-pulse">
              <div className="h-48 bg-muted rounded-t-2xl mb-4"></div>
              <div className="flex items-center space-x-4">
                <div className="h-32 w-32 bg-muted rounded-full"></div>
                <div className="space-y-2">
                  <div className="h-6 bg-muted rounded w-48"></div>
                  <div className="h-4 bg-muted rounded w-32"></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>;
  }
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };
  if (!profile) {
    return <div className="max-w-4xl mx-auto text-center py-12">
        <div className="flex justify-center mb-6">
          
        </div>
        {user ?
      // User is authenticated but no profile exists
      <>
            <h2 className="text-2xl font-bold text-gradient mb-4">Complete Your Digital Profile</h2>
            <p className="text-muted-foreground mb-6">Finish setting up your profile to start your digital journey.</p>
            <Button onClick={() => setIsCreateProfileOpen(true)} className="bg-gradient-orb" size="lg">
              <Plus className="h-5 w-5 mr-2" />
              Complete Profile
            </Button>
          </> :
      // No user, show authentication options
      <>
            <h2 className="text-2xl font-bold text-gradient mb-4">Join Digital Self</h2>
            <p className="text-muted-foreground mb-6">Create an account or sign in to access your digital profile.</p>
            <div className="space-y-4">
              <Button onClick={() => navigate('/auth')} className="bg-gradient-orb" size="lg">
                <UserPlus className="h-5 w-5 mr-2" />
                Sign Up / Sign In
              </Button>
            </div>
          </>}
        
        {user && <CreateProfileDialog open={isCreateProfileOpen} onOpenChange={setIsCreateProfileOpen} onProfileCreated={handleProfileCreated} />}
      </div>;
  }
  return <div className="max-w-4xl mx-auto">
      {/* Profile Header */}
      <Card className="glass-card glow-hover mb-6">
        {/* Banner */}
        {user && profile && user.id === profile.user_id ? <BannerUploadSection currentBannerUrl={profile.banner_url || "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&h=400"} onBannerUpload={uploadBanner} onBannerGenerated={uploadGeneratedBanner} className="rounded-t-2xl" /> : <div className="relative h-48 rounded-t-2xl overflow-hidden">
            <img src={profile.banner_url || "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&h=400"} alt="Profile banner" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </div>}

        <CardContent className="pt-0">
          {/* Avatar & Basic Info */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between -mt-16 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end sm:space-x-4">
              {user && profile && user.id === profile.user_id ? (
                <AvatarUploadSection
                  currentAvatarUrl={profile.avatar_url || undefined}
                  onAvatarUpload={uploadProfilePicture}
                  onAvatarGenerated={uploadGeneratedAvatar}
                  size="lg"
                />
              ) : (
                <Avatar className="h-32 w-32 border-4 border-background ring-2 ring-primary/20">
                  <AvatarImage src={profile.avatar_url || undefined} alt={profile.display_name || profile.handle} />
                  <AvatarFallback className="text-xl">
                    {(profile.display_name || profile.handle).split(' ').map((n: string) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
              )}
              
              <div className="mt-8 sm:mt-0 sm:mb-4">
                <div className="flex items-center space-x-2">
                  <h1 className="text-2xl font-bold">{profile.display_name || profile.handle}</h1>
                  {profile.is_verified && <Badge className="bg-primary">✓</Badge>}
                </div>
                <p className="text-muted-foreground">@{profile.handle}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2 mt-4 sm:mt-0 sm:mb-4">
              {user && profile && user.id === profile.user_id && <Dialog open={isEditDialogOpen} onOpenChange={open => {
              setIsEditDialogOpen(open);
              if (open) {
                setEditFormData({
                  handle: profile?.handle || '',
                  displayName: profile?.display_name || '',
                  bio: profile?.bio || '',
                  location: profile?.location || '',
                  websiteUrl: profile?.website_url || ''
                });
              }
            }}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="glass-card border-border/50">
                      <Settings className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="glass-card">
                    <DialogHeader>
                      <DialogTitle>Edit Profile</DialogTitle>
                    </DialogHeader>
                     <div className="space-y-4">
                       <div>
                         <Label htmlFor="handle">Handle</Label>
                         <Input id="handle" placeholder="@yourhandle" value={editFormData.handle} onChange={e => setEditFormData(prev => ({
                      ...prev,
                      handle: e.target.value
                    }))} />
                       </div>
                       <div>
                         <Label htmlFor="name">Display Name</Label>
                         <Input id="name" value={editFormData.displayName} onChange={e => setEditFormData(prev => ({
                      ...prev,
                      displayName: e.target.value
                    }))} />
                       </div>
                      <div>
                        <Label htmlFor="bio">Bio</Label>
                        <Textarea id="bio" value={editFormData.bio} onChange={e => setEditFormData(prev => ({
                      ...prev,
                      bio: e.target.value
                    }))} />
                      </div>
                      <div>
                        <Label htmlFor="location">Location</Label>
                        <Input id="location" value={editFormData.location} onChange={e => setEditFormData(prev => ({
                      ...prev,
                      location: e.target.value
                    }))} />
                      </div>
                      <div>
                        <Label htmlFor="website">Website</Label>
                        <Input id="website" value={editFormData.websiteUrl} onChange={e => setEditFormData(prev => ({
                      ...prev,
                      websiteUrl: e.target.value
                    }))} />
                      </div>
                      <Button className="w-full bg-gradient-orb" onClick={handleSaveProfile}>
                        Save Changes
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>}
              
              {user && profile && user.id !== profile.user_id && <>
                  <FollowButton targetUserId={profile.user_id} currentUser={user} variant="default" className="bg-gradient-orb text-primary-foreground hover:bg-gradient-orb/90" />
                  
                  <ConnectionButton targetUserId={profile.user_id} currentUser={user} variant="outline" className="glass-card border-border/50" />
                  
                  <Button variant="outline" className="glass-card border-border/50">
                    <MessageCircle className="h-4 w-4" />
                  </Button>
                </>}
            </div>
          </div>

          {/* Bio & Details */}
          <div className="mt-6 space-y-4">
            {profile.bio && <p className="text-foreground">{profile.bio}</p>}
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              {profile.location && <div className="flex items-center space-x-1">
                  <MapPin className="h-4 w-4" />
                  <span>{profile.location}</span>
                </div>}
              {profile.website_url && <div className="flex items-center space-x-1">
                  <LinkIcon className="h-4 w-4" />
                  <a href={profile.website_url.startsWith('http') ? profile.website_url : `https://${profile.website_url}`} className="text-primary hover:underline">
                    {profile.website_url}
                  </a>
                </div>}
              <div className="flex items-center space-x-1">
                <Calendar className="h-4 w-4" />
                <span>Joined {new Date(profile.created_at).toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric'
                })}</span>
              </div>
            </div>

            {/* Stats */}
            <div className="flex space-x-6 pt-4 border-t border-border/30">
              <div className="text-center">
                <div className="font-bold text-lg">{formatNumber(userPosts.length)}</div>
                <div className="text-sm text-muted-foreground">Posts</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{formatNumber(followerCount)}</div>
                <div className="text-sm text-muted-foreground">Followers</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{formatNumber(followingCount)}</div>
                <div className="text-sm text-muted-foreground">Following</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{formatNumber(connectionCount)}</div>
                <div className="text-sm text-muted-foreground">Connections</div>
              </div>
            </div>
            
            {/* Create Post Button - only show for profile owner */}
            {user && profile && user.id === profile.user_id && <div className="pt-4 space-y-2">
                <Button onClick={() => setIsCreatePostOpen(true)} className="w-full bg-gradient-orb">
                  <Plus className="h-4 w-4 mr-2" />
                  Create New Post
                </Button>
                
                {/* Admin-only Convert to Channel button for own profile */}
                {isAdmin && <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="w-full glass-card border-border/50">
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
                  </Dialog>}
              </div>}
            
            {/* Admin-only Convert to Channel button for other profiles */}
            {isAdmin && user && profile && user.id !== profile.user_id && <div className="pt-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full glass-card border-border/50">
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
              </div>}
          </div>
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="glass-card w-full justify-start">
          <TabsTrigger value="posts">Posts</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="followers">Followers</TabsTrigger>
          <TabsTrigger value="following">Following</TabsTrigger>
          <TabsTrigger value="connections">Connections</TabsTrigger>
          {user && profile && user.id === profile.user_id && <TabsTrigger value="messages">Messages</TabsTrigger>}
          <TabsTrigger value="channel">Content</TabsTrigger>
          {user && profile && user.id === profile.user_id && <TabsTrigger value="my-channels">My Channels</TabsTrigger>}
        </TabsList>

        <TabsContent value="posts" className="space-y-4 mt-6">
          {userPosts.length > 0 ? userPosts.map((post, index) => <div key={post.id} className="relative">
              {user && profile && (user.id === profile.user_id || isAdmin) && <>
                  <div className="absolute -left-14 top-4 flex flex-col gap-1 z-10">
                    <Button size="icon" variant="outline" className="h-8 w-8 glass-card" onClick={() => handleMovePost(post.id, 'up')} disabled={index === 0}>
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="outline" className="h-8 w-8 glass-card" onClick={() => handleMovePost(post.id, 'down')} disabled={index === userPosts.length - 1}>
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="absolute top-[-2.5rem] left-1/2 -translate-x-1/2 flex gap-1 z-10">
                    <Button size="icon" variant="outline" className="h-8 w-8 glass-card" onClick={() => handleMovePost(post.id, 'left')} disabled={index === 0}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="outline" className="h-8 w-8 glass-card" onClick={() => handleMovePost(post.id, 'right')} disabled={index === userPosts.length - 1}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </>}
              <Card className="glass-card glow-hover">
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={profile.avatar_url || undefined} alt={profile.display_name || profile.handle} />
                      <AvatarFallback>{(profile.display_name || profile.handle).split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold">{profile.display_name || profile.handle}</h4>
                          <p className="text-sm text-muted-foreground">@{profile.handle} • {new Date(post.created_at).toLocaleDateString()}</p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="glass-card border-border/50">
                            {user && profile && (user.id === profile.user_id || isAdmin) && <>
                                <DropdownMenuItem className="cursor-pointer" onClick={() => handleEditPost(post)}>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit Post
                                </DropdownMenuItem>
                                <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive" onClick={() => handleDeletePost(post.id)}>
                                  <Trash className="h-4 w-4 mr-2" />
                                  Delete Post
                                </DropdownMenuItem>
                              </>}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      {post.title && <h3 className="mt-2 font-semibold text-lg">{post.title}</h3>}
                      {post.body && <p className="mt-2 mb-4">{post.body}</p>}
                      {post.media_url && <div className="flex flex-col md:flex-row gap-4 mb-4">
                          <div className="md:w-1/2">
                            <div className="rounded-xl overflow-hidden">
                               {post.type === 'image' || post.type === 'text' ? <img src={post.media_url} alt="Post media" className="w-full aspect-video object-contain bg-black interactive" /> : post.type === 'video' ? post.thumbnail_url ? <div className="relative w-full aspect-video group cursor-pointer" onClick={() => {
                          setSelectedContent({
                            url: post.media_url,
                            type: 'video',
                            title: post.title || 'Video',
                            is360: post.is_360 || false
                          });
                          setContentViewerOpen(true);
                        }}>
                                     <img src={post.thumbnail_url} alt="Video thumbnail" className="w-full h-full object-cover" />
                                     <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                                       <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/10 backdrop-blur-sm p-4 rounded-full">
                                         {post.is_360 ? <Globe className="h-12 w-12 text-white fill-white" /> : <Play className="h-12 w-12 text-white fill-white" />}
                                       </div>
                                     </div>
                                   </div> : <video src={post.media_url} className="w-full aspect-video object-contain bg-black interactive" controls /> : post.type === 'music' ? <div className="w-full aspect-video relative">
                                  {post.thumbnail_url ? <img src={post.thumbnail_url} alt="Music thumbnail" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gradient-orb flex items-center justify-center">
                                      <Music className="h-16 w-16 text-white" />
                                    </div>}
                                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                                    <audio src={post.media_url} controls className="w-full" preload="metadata" />
                                  </div>
                                </div> : null}
                            </div>
                          </div>
                          {(post.title || post.category) && <div className="md:w-1/2 space-y-3">
                              {post.title && <div>
                                  <h5 className="font-medium mb-2">Title</h5>
                                  <p className="text-muted-foreground">{post.title}</p>
                                </div>}
                              {post.category && <div>
                                  <h5 className="font-medium mb-2">Category</h5>
                                  <Badge variant="outline">{post.category}</Badge>
                                </div>}
                              {post.tags && post.tags.length > 0 && <div>
                                  <h5 className="font-medium mb-2">Tags</h5>
                                  <div className="flex flex-wrap gap-1">
                                    {post.tags.map((tag: string, index: number) => <Badge key={index} variant="secondary" className="text-xs">
                                        #{tag}
                                      </Badge>)}
                                  </div>
                                </div>}
                              {(post.price_cents > 0 || post.subscription_required) && <div>
                                  <h5 className="font-medium mb-2">Pricing</h5>
                                  {post.price_cents > 0 && <Badge className="bg-accent text-accent-foreground mr-2">
                                      Pay-per-view: ${(post.price_cents / 100).toFixed(2)}
                                    </Badge>}
                                  {post.subscription_required && <Badge className="bg-secondary text-secondary-foreground">
                                      Subscription Required
                                    </Badge>}
                                </div>}
                            </div>}
                        </div>}
                      {post.category && <Badge variant="outline" className="mb-2">
                          {post.category}
                        </Badge>}
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                        <span>{formatNumber(post.like_count)} likes</span>
                        <span>{formatNumber(post.comment_count)} comments</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>) : <Card className="glass-card text-center py-12">
              <CardContent>
                <p className="text-muted-foreground mb-4">No posts yet</p>
                {user && profile && user.id === profile.user_id && <Button onClick={() => setIsCreatePostOpen(true)} className="bg-gradient-orb">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Post
                  </Button>}
              </CardContent>
            </Card>}
        </TabsContent>

        <TabsContent value="users" className="mt-6">
          <UsersTab currentUser={user} />
        </TabsContent>

        <TabsContent value="followers" className="mt-6">
          {followerUsers.length > 0 ? <div className="space-y-4">
              {followerUsers.map(follower => <Card key={follower.id} className="glass-card glow-hover">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Link to={`/profile/${follower.handle}`}>
                          <Avatar className="h-12 w-12 cursor-pointer">
                            <AvatarImage src={follower.avatar_url} alt={follower.display_name || follower.handle} />
                            <AvatarFallback>
                              {(follower.display_name || follower.handle).split(' ').map((n: string) => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                        </Link>
                        <div>
                          <Link to={`/profile/${follower.handle}`} className="hover:underline">
                            <h4 className="font-semibold">{follower.display_name || follower.handle}</h4>
                          </Link>
                          <p className="text-sm text-muted-foreground">@{follower.handle}</p>
                          {follower.bio && <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{follower.bio}</p>}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <FollowButton targetUserId={follower.user_id} currentUser={user} variant="outline" size="sm" />
                        <ConnectionButton targetUserId={follower.user_id} currentUser={user} variant="ghost" size="sm" />
                      </div>
                    </div>
                  </CardContent>
                </Card>)}
            </div> : <Card className="glass-card text-center py-12">
              <CardContent>
                <p className="text-muted-foreground">No followers yet</p>
                <p className="text-sm text-muted-foreground mt-2">Share your profile to get followers!</p>
              </CardContent>
            </Card>}
        </TabsContent>

        <TabsContent value="following" className="mt-6">
          {followingUsers.length > 0 ? <div className="space-y-4">
              {followingUsers.map(following => <Card key={following.id} className="glass-card glow-hover">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Link to={`/profile/${following.handle}`}>
                          <Avatar className="h-12 w-12 cursor-pointer">
                            <AvatarImage src={following.avatar_url} alt={following.display_name || following.handle} />
                            <AvatarFallback>
                              {(following.display_name || following.handle).split(' ').map((n: string) => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                        </Link>
                        <div>
                          <Link to={`/profile/${following.handle}`} className="hover:underline">
                            <h4 className="font-semibold">{following.display_name || following.handle}</h4>
                          </Link>
                          <p className="text-sm text-muted-foreground">@{following.handle}</p>
                          {following.bio && <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{following.bio}</p>}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <FollowButton targetUserId={following.user_id} currentUser={user} variant="outline" size="sm" />
                        <ConnectionButton targetUserId={following.user_id} currentUser={user} variant="ghost" size="sm" />
                      </div>
                    </div>
                  </CardContent>
                </Card>)}
            </div> : <Card className="glass-card text-center py-12">
              <CardContent>
                <p className="text-muted-foreground">Not following anyone yet</p>
                <p className="text-sm text-muted-foreground mt-2">Discover creators to follow on the Home page!</p>
              </CardContent>
            </Card>}
        </TabsContent>

        <TabsContent value="connections" className="mt-6">
          {connectionUsers.length > 0 ? <div className="space-y-4">
              {connectionUsers.map(connection => <Card key={connection.id} className="glass-card glow-hover">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Link to={`/profile/${connection.handle}`}>
                          <Avatar className="h-12 w-12 cursor-pointer">
                            <AvatarImage src={connection.avatar_url} alt={connection.display_name || connection.handle} />
                            <AvatarFallback>
                              {(connection.display_name || connection.handle).split(' ').map((n: string) => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                        </Link>
                        <div>
                          <Link to={`/profile/${connection.handle}`} className="hover:underline">
                            <h4 className="font-semibold">{connection.display_name || connection.handle}</h4>
                          </Link>
                          <p className="text-sm text-muted-foreground">@{connection.handle}</p>
                          {connection.bio && <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{connection.bio}</p>}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <FollowButton targetUserId={connection.user_id} currentUser={user} variant="outline" size="sm" />
                        <Badge variant="secondary" className="text-xs">
                          Connected
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>)}
            </div> : <Card className="glass-card text-center py-12">
              <CardContent>
                <p className="text-muted-foreground">No connections yet</p>
                <p className="text-sm text-muted-foreground mt-2">Send connection invites to build your network!</p>
              </CardContent>
            </Card>}
        </TabsContent>

        {user && profile && user.id === profile.user_id && <TabsContent value="messages" className="mt-6">
            <Messages user={user} />
          </TabsContent>}

        <TabsContent value="channel" className="space-y-6">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-4 mb-6">
              <Button variant="default" size="lg" className="bg-gradient-orb px-8">
                <Heart className="h-4 w-4 mr-2" />
                Like Channel
              </Button>
              <Button variant="outline" size="lg" className="border-primary/20 hover:bg-primary/10">
                <UserPlus className="h-4 w-4 mr-2" />
                Subscribe
              </Button>
            </div>
            
            

            {/* Channel Content Tabs */}
            <Tabs defaultValue="video" className="w-full">
              <TabsList className="glass-card w-full max-w-md mx-auto mb-6">
                <TabsTrigger value="video" className="flex-1">
                  <Video className="h-4 w-4 mr-2" />
                  Video
                </TabsTrigger>
                <TabsTrigger value="music" className="flex-1">
                  <Music className="h-4 w-4 mr-2" />
                  Music
                </TabsTrigger>
                <TabsTrigger value="immersive" className="flex-1">
                  <Zap className="h-4 w-4 mr-2" />
                  Immersive
                </TabsTrigger>
                <TabsTrigger value="photos" className="flex-1">
                  <Camera className="h-4 w-4 mr-2" />
                  Photos
                </TabsTrigger>
              </TabsList>

              <TabsContent value="video">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {userPosts.filter(post => post.type === 'video' && !post.is_360).map(post => <div key={post.id} className="glass-card rounded-xl overflow-hidden cursor-pointer group" onClick={() => {
                  setSelectedContent({
                    url: post.media_url,
                    type: 'video',
                    title: post.title || post.body || 'Video',
                    is360: false
                  });
                  setContentViewerOpen(true);
                }}>
                      <div className="aspect-video bg-muted relative">
                        {post.thumbnail_url ? <img src={post.thumbnail_url} alt="Video thumbnail" className="w-full h-full object-cover" /> : post.media_url ? <video src={post.media_url} className="w-full h-full object-cover" muted /> : <div className="flex items-center justify-center h-full">
                            <Video className="h-12 w-12 text-primary" />
                          </div>}
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 flex items-center justify-center transition-colors">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/10 backdrop-blur-sm p-4 rounded-full">
                            <Play className="h-8 w-8 text-white" />
                          </div>
                        </div>
                      </div>
                      <div className="p-4">
                        <p className="text-sm font-medium line-clamp-2">{post.title || post.body}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(post.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>)}
                </div>
              </TabsContent>

              <TabsContent value="music">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {userPosts.filter(post => post.type === 'music').map(post => <div key={post.id} className="glass-card rounded-xl overflow-hidden">
                      <div className="aspect-video bg-muted relative">
                        {post.thumbnail_url ? <img src={post.thumbnail_url} alt="Music cover" className="w-full h-full object-cover" /> : <div className="flex items-center justify-center h-full bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-teal-600/20">
                            <Music className="h-12 w-12 text-primary" />
                          </div>}
                        {post.media_url && <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                            <audio src={post.media_url} className="w-full" controls />
                          </div>}
                      </div>
                      <div className="p-4">
                        <p className="text-sm font-medium line-clamp-2">{post.title || post.body}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(post.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>)}
                </div>
              </TabsContent>

              <TabsContent value="immersive">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {userPosts.filter(post => post.is_360).map(post => <div key={post.id} className="glass-card rounded-xl overflow-hidden cursor-pointer group" onClick={() => {
                  setSelectedContent({
                    url: post.media_url,
                    type: post.type,
                    title: post.title || post.body || '360° Content',
                    is360: true
                  });
                  setContentViewerOpen(true);
                }}>
                      <div className="aspect-video bg-muted relative">
                        {post.thumbnail_url ? <img src={post.thumbnail_url} alt="360° thumbnail" className="w-full h-full object-cover" /> : post.media_url ? <video src={post.media_url} className="w-full h-full object-cover" muted /> : <div className="flex items-center justify-center h-full">
                            <Globe className="h-12 w-12 text-primary" />
                          </div>}
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 flex items-center justify-center transition-colors">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/10 backdrop-blur-sm p-4 rounded-full">
                            <Globe className="h-8 w-8 text-white" />
                          </div>
                        </div>
                      </div>
                      <div className="p-4">
                        <p className="text-sm font-medium line-clamp-2">{post.title || post.body}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(post.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>)}
                </div>
              </TabsContent>

              <TabsContent value="photos">
                <PhotoAlbums
                  userId={profile?.user_id}
                  canEdit={user?.id === profile?.user_id}
                />
              </TabsContent>
            </Tabs>
          </div>
        </TabsContent>

        {user && profile && user.id === profile.user_id && <TabsContent value="my-channels" className="space-y-6 mt-6">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <h3 className="text-xl font-semibold">My Channels</h3>
              <Dialog open={isAddChannelDialogOpen} onOpenChange={setIsAddChannelDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-orb">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Channel Access
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-card">
                  <DialogHeader>
                    <DialogTitle>Add Channel Collaborator Access</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 max-h-[400px] overflow-y-auto">
                    {availableChannels.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">
                        No available channels to add
                      </p>
                    ) : (
                      availableChannels.map(channel => (
                        <div key={channel.id} className="flex items-center justify-between p-4 glass-card rounded-lg">
                          <div className="flex items-center space-x-3">
                            {channel.avatar_url && (
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={channel.avatar_url} alt={channel.name} />
                                <AvatarFallback>{channel.name[0]}</AvatarFallback>
                              </Avatar>
                            )}
                            <div>
                              <p className="font-medium">{channel.name}</p>
                              <p className="text-sm text-muted-foreground">{channel.group_name}</p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleAddCollaborator(channel.id)}
                            className="bg-gradient-orb"
                          >
                            Add
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {userChannels.length === 0 ? (
                <div className="text-center py-12">
                  <Video className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">You don't have any channels yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {userChannels.map(channel => (
                    <div key={channel.id} className="flex items-center justify-between p-4 glass-card rounded-lg">
                      <div className="flex items-center space-x-3">
                        {channel.avatar_url && (
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={channel.avatar_url} alt={channel.name} />
                            <AvatarFallback>{channel.name[0]}</AvatarFallback>
                          </Avatar>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <Link to={`/channel/${channel.id}`} className="font-medium hover:text-primary">
                              {channel.name}
                            </Link>
                            {channel.is_owner && (
                              <Badge variant="secondary">Owner</Badge>
                            )}
                            {!channel.is_owner && (
                              <Badge variant="outline">Collaborator</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{channel.group_name}</p>
                          {channel.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                              {channel.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/channel/${channel.id}`)}
                        >
                          View
                        </Button>
                        {!channel.is_owner && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveCollaborator(channel.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>}
      </Tabs>

      {/* Dialogs */}
      <CreateProfileDialog open={isCreateProfileOpen} onOpenChange={setIsCreateProfileOpen} onProfileCreated={handleProfileCreated} />
      
      <CreatePostDialog open={isCreatePostOpen} onOpenChange={setIsCreatePostOpen} onPostCreated={handlePostCreated} uploadedFrom="profile_page" />
      
      <EditPostDialog open={isEditPostOpen} onOpenChange={setIsEditPostOpen} post={editingPost} onPostUpdated={handleUpdatePost} />

      {selectedContent && <ContentViewer isOpen={contentViewerOpen} onClose={() => {
      setContentViewerOpen(false);
      setSelectedContent(null);
    }} contentUrl={selectedContent.url} contentType={selectedContent.type} title={selectedContent.title} is360={selectedContent.is360} />}
    </div>;
}