import { useState, useEffect } from 'react';
import { Image, Video, Music, Type, Upload, X, ChevronDown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMusicGeneration } from '@/hooks/useMusicGeneration';
import { useImageGeneration } from '@/hooks/useImageGeneration';
import VideoThumbnailExtractor from '@/components/VideoThumbnailExtractor';
import AlbumThumbnailDialog from '@/components/AlbumThumbnailDialog';

interface CreatePostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPostCreated: () => void;
  uploadedFrom?: 'create_page' | 'profile_page';
  channelId?: string;
  hideCategories?: boolean;
}

const videoCategories = [
  'Sport', 'Music', 'Nightclub', 'Film', 'Documentary', 'Art', 'Education', 'Dance', 'Comedy', 'Travel', 'Gaming', 'Technology', 'Showreels', 'Events', 'Corporate', 'Podcasts', 'AI'
];

const musicCategories = [
  'Music', 'Nightclub', 'Pop', 'Rock', 'Hip-Hop', 'EDM', 'R&B/Soul', 'Country', 'Latin', 'Reggae', 'Afrobeats', 'Jazz', 'Blues', 'Classical', 'Folk/Acoustic', 'Metal', 'Punk', 'Indie/Alternative'
];

export default function CreatePostDialog({ open, onOpenChange, onPostCreated, uploadedFrom = 'create_page', channelId, hideCategories = false }: CreatePostDialogProps) {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('text');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [mediaDuration, setMediaDuration] = useState<number | null>(null);
  const [isAIInfoOpen, setIsAIInfoOpen] = useState(false);
  const [channels, setChannels] = useState<Array<{ id: string; name: string }>>([]);
  const [albums, setAlbums] = useState<Array<{ id: string; title: string }>>([]);
  const [musicPrompt, setMusicPrompt] = useState('');
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [muteOriginalAudio, setMuteOriginalAudio] = useState(false);
  const [remixPrompt, setRemixPrompt] = useState('');
  const [aiThumbnailPrompt, setAiThumbnailPrompt] = useState('');
  const [newAlbumName, setNewAlbumName] = useState('');
  const [creatingAlbum, setCreatingAlbum] = useState(false);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [albumThumbnailDialogOpen, setAlbumThumbnailDialogOpen] = useState(false);
  const [currentAlbumForThumbnail, setCurrentAlbumForThumbnail] = useState<{ id: string; title: string } | null>(null);
  const { toast } = useToast();
  const { generateMusic, generating: generatingMusic, polling: pollingMusic } = useMusicGeneration();
  const { generateImage, generating: generatingThumbnail } = useImageGeneration();

  // Load user's channels and albums
  const loadChannels = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from('channels')
        .select('id, name')
        .eq('user_id', user.id)
        .order('name');
      
      if (data) {
        setChannels(data);
      }
    }
  };

  const loadAlbums = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from('albums')
        .select('id, title')
        .eq('user_id', user.id)
        .order('title');
      
      if (data) {
        setAlbums(data);
      }
    }
  };

  const handleCreateAlbum = async () => {
    if (!newAlbumName.trim()) {
      toast({
        title: "Album name required",
        description: "Please enter a name for the album",
        variant: "destructive"
      });
      return;
    }

    setCreatingAlbum(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('albums')
        .insert({
          title: newAlbumName.trim(),
          user_id: user.id,
          channel_id: formData.channel_id
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Album created",
        description: "Your new album has been created"
      });

      setSelectedAlbumId(data.id);
      setNewAlbumName('');
      await loadAlbums();
    } catch (error: any) {
      toast({
        title: "Failed to create album",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setCreatingAlbum(false);
    }
  };

  // Load channels and albums when dialog opens
  useEffect(() => {
    if (open) {
      loadChannels();
      loadAlbums();
    }
  }, [open]);

  const [formData, setFormData] = useState({
    title: '',
    body: '',
    categories: [] as string[],
    tags: '',
    embedUrl: '',
    visibility: 'public',
    is360: false,
    ai_generated: false,
    channel_id: channelId || null as string | null,
    post_to_channel_feed: true,
    post_to_platform_feed: true,
    post_to_channel_content: false,
    post_to_watch: false,
    featured: false
  });

  // Update channel_id when channelId prop changes
  useEffect(() => {
    if (channelId) {
      setFormData(prev => ({ ...prev, channel_id: channelId }));
    }
  }, [channelId]);

  const extractMediaDuration = (file: File): Promise<number> => {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const mediaElement = file.type.startsWith('video/') 
        ? document.createElement('video')
        : document.createElement('audio');
      
      mediaElement.preload = 'metadata';
      mediaElement.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        const duration = Math.floor(mediaElement.duration);
        resolve(duration);
      };
      mediaElement.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load media'));
      };
      mediaElement.src = url;
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMediaFile(file);
      
      // Extract duration for video and audio files
      if (file.type.startsWith('video/') || file.type.startsWith('audio/')) {
        try {
          const duration = await extractMediaDuration(file);
          setMediaDuration(duration);
        } catch (error) {
          console.error('Failed to extract duration:', error);
          setMediaDuration(null);
        }
      } else {
        setMediaDuration(null);
      }
      
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        const reader = new FileReader();
        reader.onload = (e) => setMediaPreview(e.target?.result as string);
        reader.readAsDataURL(file);
      } else {
        setMediaPreview(null);
      }
    }
  };

  const removeMedia = () => {
    setMediaFile(null);
    setMediaPreview(null);
    setThumbnailFile(null);
    setMediaDuration(null);
  };

  const handleThumbnailSelect = (file: File) => {
    setThumbnailFile(file);
  };

  const removeThumbnail = () => {
    setThumbnailFile(null);
  };

  const handleGenerateAIThumbnail = async () => {
    if (!aiThumbnailPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a description for the AI thumbnail",
        variant: "destructive"
      });
      return;
    }

    try {
      const type = activeTab === 'music' ? 'thumbnail' : 'thumbnail';
      const blob = await generateImage(aiThumbnailPrompt, type);
      const file = new File([blob], `ai-thumbnail-${Date.now()}.png`, { type: 'image/png' });
      setThumbnailFile(file);
      setAiThumbnailPrompt('');
    } catch (error) {
      console.error('Error generating AI thumbnail:', error);
    }
  };

  const uploadMedia = async (file: File) => {
    // Try to get authenticated user first
    const { data: { user: authUser } } = await supabase.auth.getUser();
    let userId = authUser?.id;
    
    // If no authenticated user, try to get demo profile
    if (!userId) {
      const { data: demoProfile } = await supabase
        .from('profiles')
        .select('user_id')
        .limit(1)
        .maybeSingle();
      
      if (demoProfile) {
        userId = demoProfile.user_id;
      } else {
        throw new Error('No profile found. Please create a profile first.');
      }
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/post-${Date.now()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
      .from('posts-media')
      .upload(fileName, file);
    
    if (error) throw error;
    
    const { data: urlData } = supabase.storage
      .from('posts-media')
      .getPublicUrl(fileName);
    
    return urlData.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Try to get authenticated user first
      const { data: { user } } = await supabase.auth.getUser();
      let authorId = user?.id;
      
      // If no authenticated user, try to get demo profile
      if (!authorId) {
        const { data: demoProfile } = await supabase
          .from('profiles')
          .select('user_id')
          .limit(1)
          .maybeSingle();
        
        if (demoProfile) {
          authorId = demoProfile.user_id;
        } else {
          throw new Error('No profile found. Please create a profile first.');
        }
      }

      let mediaUrl = null;
      let thumbnailUrl = null;
      
      if (mediaFile) {
        mediaUrl = await uploadMedia(mediaFile);
      }
      
      if (thumbnailFile) {
        thumbnailUrl = await uploadMedia(thumbnailFile);
      }

      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      // Determine content type based on media file or activeTab
      let contentType = 'text';
      let finalMediaUrl = mediaUrl;
      
      // If AI music was generated and no file uploaded, use AI music
      if (activeTab === 'music' && !mediaFile && musicUrl) {
        finalMediaUrl = musicUrl;
        contentType = 'music';
      } else if (mediaFile) {
        if (mediaFile.type.startsWith('video/')) {
          contentType = 'video';
        } else if (mediaFile.type.startsWith('audio/')) {
          contentType = 'music';
        } else if (mediaFile.type.startsWith('image/')) {
          contentType = 'image';
        }
      } else if (activeTab !== 'text') {
        contentType = activeTab;
      }

      // If this is featured content, get the next display_order
      let displayOrder = null;
      if (formData.featured && formData.channel_id) {
        const { data: featuredPosts, error: queryError } = await supabase
          .from("posts")
          .select("display_order")
          .eq("channel_id", formData.channel_id)
          .eq("featured", true)
          .order("display_order", { ascending: false, nullsFirst: false })
          .limit(1);
        
        if (!queryError && featuredPosts && featuredPosts.length > 0 && featuredPosts[0].display_order) {
          displayOrder = featuredPosts[0].display_order + 1;
        } else if (!queryError) {
          displayOrder = 1;
        }
      }

      const { error } = await supabase
        .from('posts')
        .insert({
          author_id: authorId,
          type: activeTab,
          title: formData.title,
          body: formData.body,
          media_url: finalMediaUrl,
          thumbnail_url: thumbnailUrl,
          embed_url: formData.embedUrl || null,
          category: formData.categories.join(', '),
          tags: tagsArray,
          visibility: formData.visibility,
          content_type: contentType,
          is_360: formData.is360,
          ai_generated: musicUrl && !mediaFile ? true : formData.ai_generated,
          channel_id: formData.channel_id,
          uploaded_from: uploadedFrom,
          post_to_channel_feed: formData.post_to_channel_feed,
          post_to_platform_feed: formData.post_to_platform_feed,
          post_to_channel_content: formData.post_to_channel_content,
          post_to_watch: formData.post_to_watch,
          featured: formData.featured,
          display_order: displayOrder,
          soundtrack_url: activeTab === 'video' ? musicUrl : null,
          mute_original_audio: activeTab === 'video' ? muteOriginalAudio : false,
          album_id: activeTab === 'music' ? selectedAlbumId : null,
          duration_seconds: mediaDuration
        });

      if (error) throw error;

      toast({
        title: "Post created successfully!",
        description: "Your post is now live on your profile."
      });

      // Reset form
      setFormData({
        title: '',
        body: '',
        categories: [],
        tags: '',
        embedUrl: '',
        visibility: 'public',
        is360: false,
        ai_generated: false,
        channel_id: null,
        post_to_channel_feed: true,
        post_to_platform_feed: true,
        post_to_channel_content: false,
        post_to_watch: false,
        featured: false
      });
      setMediaFile(null);
      setMediaPreview(null);
      setThumbnailFile(null);
      setMediaDuration(null);
      setMusicUrl(null);
      setMusicPrompt('');
      setMuteOriginalAudio(false);
      setRemixPrompt('');
      setActiveTab('text');
      setSelectedAlbumId(null);
      setNewAlbumName('');
      
      onPostCreated();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error creating post",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl text-gradient">Create New Post</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs value={activeTab} onValueChange={(value) => {
            setActiveTab(value);
            // Clear categories and 360 when switching tabs
            setFormData({...formData, categories: [], is360: false, ai_generated: false});
          }}>
            <TabsList className="glass-card w-full">
              <TabsTrigger value="text" className="flex items-center space-x-2">
                <Type className="h-4 w-4" />
                <span>Text</span>
              </TabsTrigger>
              <TabsTrigger value="image" className="flex items-center space-x-2">
                <Image className="h-4 w-4" />
                <span>Image</span>
              </TabsTrigger>
              <TabsTrigger value="video" className="flex items-center space-x-2">
                <Video className="h-4 w-4" />
                <span>Video</span>
              </TabsTrigger>
              <TabsTrigger value="music" className="flex items-center space-x-2">
                <Music className="h-4 w-4" />
                <span>Music</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="text" className="space-y-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Give your post a title"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  required
                />
              </div>
              <div>
                <Label htmlFor="body">What's on your mind?</Label>
                <Textarea
                  id="body"
                  placeholder="Share your thoughts..."
                  value={formData.body}
                  onChange={(e) => setFormData({...formData, body: e.target.value})}
                  className="h-32"
                  required
                />
              </div>
              
              {/* Optional Media Upload for Text Posts */}
              <div>
                <Label>Add Media (Optional)</Label>
                <div className="border-2 border-dashed border-border rounded-xl p-4 text-center">
                  {mediaPreview ? (
                    <div className="relative">
                      {mediaFile?.type.startsWith('image/') ? (
                        <img src={mediaPreview} alt="Preview" className="max-h-32 w-auto mx-auto rounded-lg object-contain" />
                      ) : (
                        <div className="flex items-center justify-between p-2 bg-muted rounded">
                          <span className="text-sm">{mediaFile?.name}</span>
                        </div>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="absolute top-2 right-2"
                        onClick={removeMedia}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground mb-2">Upload image or video</p>
                      <Button type="button" size="sm" onClick={() => document.getElementById('text-media-upload')?.click()}>
                        Choose File
                      </Button>
                      <input
                        id="text-media-upload"
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="image" className="space-y-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Give your image a title"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="body">Caption</Label>
                <Textarea
                  id="body"
                  placeholder="Add a caption to your image..."
                  value={formData.body}
                  onChange={(e) => setFormData({...formData, body: e.target.value})}
                  className="h-24"
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is360-image"
                  checked={formData.is360}
                  onCheckedChange={(checked) => setFormData({...formData, is360: checked as boolean})}
                />
                <Label htmlFor="is360-image" className="cursor-pointer">
                  This is 360° (Equirectangular format)
                </Label>
              </div>
              
              {/* File Upload */}
              <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
                {mediaPreview ? (
                  <div className="relative">
                    <img src={mediaPreview} alt="Preview" className="max-h-48 w-auto mx-auto rounded-lg object-contain" />
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="absolute top-2 right-2"
                      onClick={removeMedia}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div>
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-muted-foreground mb-2">Upload an image</p>
                    <Button type="button" onClick={() => document.getElementById('image-upload')?.click()}>
                      Choose Image
                    </Button>
                    <input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="video" className="space-y-4">
              <div>
                <Label htmlFor="title">Video Title</Label>
                <Input
                  id="title"
                  placeholder="Give your video a title"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="body">Video Description</Label>
                <Textarea
                  id="body"
                  placeholder="Describe your video..."
                  value={formData.body}
                  onChange={(e) => setFormData({...formData, body: e.target.value})}
                  className="h-24"
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is360-video"
                  checked={formData.is360}
                  onCheckedChange={(checked) => setFormData({...formData, is360: checked as boolean})}
                />
                <Label htmlFor="is360-video" className="cursor-pointer">
                  This is 360° (Equirectangular format)
                </Label>
              </div>
              
              {/* File Upload or Embed */}
              <div className="space-y-4">
                <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
                  {mediaFile ? (
                    <div className="flex items-center justify-between p-2 bg-muted rounded">
                      <span className="text-sm">{mediaFile.name}</span>
                      <Button type="button" size="icon" variant="ghost" onClick={removeMedia}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <Video className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-muted-foreground mb-2">Upload a video</p>
                      <Button type="button" onClick={() => document.getElementById('video-upload')?.click()}>
                        Choose Video
                      </Button>
                      <input
                        id="video-upload"
                        type="file"
                        accept="video/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </div>
                  )}
                </div>
                
                <div className="text-center text-muted-foreground">or</div>
                
                <div>
                  <Label htmlFor="embedUrl">Embed URL (YouTube, Vimeo, etc.)</Label>
                  <Input
                    id="embedUrl"
                    placeholder="https://youtube.com/watch?v=..."
                    value={formData.embedUrl}
                    onChange={(e) => setFormData({...formData, embedUrl: e.target.value})}
                  />
                </div>
              </div>
              
              {/* Video Thumbnail Options */}
              {mediaFile && mediaFile.type.startsWith('video/') && (
                <div className="space-y-4">
                  <VideoThumbnailExtractor
                    videoFile={mediaFile}
                    onThumbnailSelect={handleThumbnailSelect}
                    selectedThumbnail={thumbnailFile || undefined}
                    onRemoveThumbnail={removeThumbnail}
                  />
                  
                  {/* AI Thumbnail Generation */}
                  <div className="space-y-3 p-4 glass-card border border-border/50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-semibold">AI Thumbnail</Label>
                      <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Describe the thumbnail you want to generate..."
                        value={aiThumbnailPrompt}
                        onChange={(e) => setAiThumbnailPrompt(e.target.value)}
                      />
                      <Button
                        type="button"
                        onClick={handleGenerateAIThumbnail}
                        disabled={generatingThumbnail}
                      >
                        {generatingThumbnail ? 'Generating...' : 'Generate'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* AI Music Generation for Videos */}
              {mediaFile && mediaFile.type.startsWith('video/') && (
                <div className="space-y-4 p-4 glass-card border border-border/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">AI Soundtrack</Label>
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="music-prompt-video">Generate AI Music</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          id="music-prompt-video"
                          placeholder="e.g., upbeat electronic, calm piano..."
                          value={musicPrompt}
                          onChange={(e) => setMusicPrompt(e.target.value)}
                        />
                        <Button
                          type="button"
                          onClick={async () => {
                            const url = await generateMusic(musicPrompt, false);
                            if (url) setMusicUrl(url);
                          }}
                          disabled={generatingMusic || pollingMusic}
                        >
                          {generatingMusic || pollingMusic ? 'Generating...' : 'Generate'}
                        </Button>
                      </div>
                    </div>
                    
                    {musicUrl && (
                      <>
                        <div className="p-3 bg-muted rounded-lg">
                          <audio src={musicUrl} controls className="w-full" />
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="mute-video-audio"
                            checked={muteOriginalAudio}
                            onCheckedChange={setMuteOriginalAudio}
                          />
                          <Label htmlFor="mute-video-audio" className="cursor-pointer text-sm">
                            Mute original video audio and replace with AI soundtrack
                          </Label>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="music" className="space-y-4">
              <div>
                <Label htmlFor="title">Track Title</Label>
                <Input
                  id="title"
                  placeholder="Give your track a title"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="body">Track Description</Label>
                <Textarea
                  id="body"
                  placeholder="Tell us about your music..."
                  value={formData.body}
                  onChange={(e) => setFormData({...formData, body: e.target.value})}
                  className="h-24"
                />
              </div>
              
              <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
                {mediaFile ? (
                  <div className="flex items-center justify-between p-2 bg-muted rounded">
                    <span className="text-sm">{mediaFile.name}</span>
                    <Button type="button" size="icon" variant="ghost" onClick={removeMedia}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div>
                    <Music className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-muted-foreground mb-2">Upload music file</p>
                    <Button type="button" onClick={() => document.getElementById('music-upload')?.click()}>
                      Choose Music
                    </Button>
                    <input
                      id="music-upload"
                      type="file"
                      accept="audio/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                )}
              </div>

              {/* AI Music Generation for Music Tab */}
              <div className="space-y-4 p-4 glass-card border border-border/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold">AI Music Generation</Label>
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="music-prompt">Generate AI Music Track</Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        id="music-prompt"
                        placeholder="e.g., an acoustic blues song about shoreditch..."
                        value={musicPrompt}
                        onChange={(e) => setMusicPrompt(e.target.value)}
                      />
                      <Button
                        type="button"
                        onClick={async () => {
                          const url = await generateMusic(musicPrompt, false);
                          if (url) setMusicUrl(url);
                        }}
                        disabled={generatingMusic || pollingMusic}
                      >
                        {generatingMusic || pollingMusic ? 'Generating...' : 'Generate'}
                      </Button>
                    </div>
                  </div>
                  
                  {musicUrl && (
                    <div className="p-3 bg-muted rounded-lg">
                      <audio src={musicUrl} controls className="w-full" />
                      <p className="text-xs text-muted-foreground mt-2">
                        This AI-generated track will be uploaded. You can create remixes after posting.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* AI Remix Info for Uploaded Music */}
              {mediaFile && mediaFile.type.startsWith('audio/') && (
                <div className="space-y-3 p-4 glass-card border border-border/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">AI Remixes</Label>
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    After uploading, you can create up to 3 AI remixes of your track on the Watch page
                  </p>
                </div>
              )}
              
              {/* Music Thumbnail Upload */}
              {mediaFile && mediaFile.type.startsWith('audio/') && (
                <div className="space-y-4">
                  <div>
                    <Label>Thumbnail</Label>
                    <div className="border-2 border-dashed border-border rounded-xl p-6 text-center mt-2">
                      {thumbnailFile ? (
                        <div className="relative">
                          <img 
                            src={URL.createObjectURL(thumbnailFile)} 
                            alt="Thumbnail preview" 
                            className="max-h-48 w-auto mx-auto rounded-lg object-contain" 
                          />
                          <Button
                            type="button"
                            size="icon"
                            variant="destructive"
                            className="absolute top-2 right-2"
                            onClick={removeThumbnail}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div>
                          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-muted-foreground mb-2">Upload cover art for your music</p>
                          <Button type="button" onClick={() => document.getElementById('music-thumbnail-upload')?.click()}>
                            Choose Thumbnail
                          </Button>
                          <input
                            id="music-thumbnail-upload"
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleThumbnailSelect(file);
                            }}
                            className="hidden"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  
              {/* AI Thumbnail Generation */}
                  <div className="space-y-3 p-4 glass-card border border-border/50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-semibold">AI Thumbnail</Label>
                      <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Describe the thumbnail you want to generate..."
                        value={aiThumbnailPrompt}
                        onChange={(e) => setAiThumbnailPrompt(e.target.value)}
                      />
                      <Button
                        type="button"
                        onClick={handleGenerateAIThumbnail}
                        disabled={generatingThumbnail}
                      >
                        {generatingThumbnail ? 'Generating...' : 'Generate'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Album Selection for Music */}
              <div className="space-y-4 p-4 glass-card border border-border/50 rounded-lg">
                <Label className="text-sm font-semibold">Album</Label>
                <Select value={selectedAlbumId || undefined} onValueChange={setSelectedAlbumId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select album (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {albums.map((album) => (
                      <SelectItem key={album.id} value={album.id}>
                        {album.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedAlbumId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const album = albums.find(a => a.id === selectedAlbumId);
                      if (album) {
                        setCurrentAlbumForThumbnail({ id: album.id, title: album.title });
                        setAlbumThumbnailDialogOpen(true);
                      }
                    }}
                    className="w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Set Album Thumbnail
                  </Button>
                )}

                <div className="space-y-2">
                  <Label>Or create new album</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="New album name"
                      value={newAlbumName}
                      onChange={(e) => setNewAlbumName(e.target.value)}
                    />
                    <Button
                      type="button"
                      onClick={async () => {
                        await handleCreateAlbum();
                        // After creating, open thumbnail dialog
                        if (selectedAlbumId) {
                          const album = albums.find(a => a.id === selectedAlbumId);
                          if (album) {
                            setCurrentAlbumForThumbnail({ id: album.id, title: album.title });
                            setAlbumThumbnailDialogOpen(true);
                          }
                        }
                      }}
                      disabled={creatingAlbum || !newAlbumName.trim()}
                    >
                      {creatingAlbum ? 'Creating...' : 'Create'}
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Channel Selection */}
          {!channelId && (
            <div>
              <Label>Channel (Optional)</Label>
              <Select value={formData.channel_id || undefined} onValueChange={(value) => setFormData({...formData, channel_id: value})}>
                <SelectTrigger className="glass-card border-border/50">
                  <SelectValue placeholder="Select channel (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {channels.map((channel) => (
                    <SelectItem key={channel.id} value={channel.id}>
                      {channel.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Category and Tags */}
          {!hideCategories && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="category">Categories (select multiple)</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 p-4 glass-card border border-border/50 rounded-lg max-h-48 overflow-y-auto">
                  {(activeTab === 'music' ? musicCategories : videoCategories).map((category) => (
                    <label key={category} className="flex items-center space-x-2 cursor-pointer hover:bg-accent/10 p-2 rounded">
                      <input
                        type="checkbox"
                        checked={formData.categories.includes(category)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({...formData, categories: [...formData.categories, category]});
                          } else {
                            setFormData({...formData, categories: formData.categories.filter(c => c !== category)});
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{category}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="tags">Tags</Label>
                <Input
                  id="tags"
                  placeholder="tag1, tag2, tag3"
                  value={formData.tags}
                  onChange={(e) => setFormData({...formData, tags: e.target.value})}
                />
              </div>
            </div>
          )}

          {/* Post Distribution Options */}
          <div className="space-y-3 p-4 glass-card border border-border/50 rounded-lg">
            <Label className="text-sm font-semibold">Post Distribution</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="post-to-channel-feed"
                  checked={formData.post_to_channel_feed}
                  onCheckedChange={(checked) => setFormData({...formData, post_to_channel_feed: checked as boolean})}
                />
                <Label htmlFor="post-to-channel-feed" className="cursor-pointer text-sm font-normal">
                  Post to channel feed
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="post-to-platform-feed"
                  checked={formData.post_to_platform_feed}
                  onCheckedChange={(checked) => setFormData({...formData, post_to_platform_feed: checked as boolean})}
                />
                <Label htmlFor="post-to-platform-feed" className="cursor-pointer text-sm font-normal">
                  Post to platform feed
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="featured"
                  checked={formData.featured}
                  onCheckedChange={(checked) => setFormData({...formData, featured: checked as boolean})}
                />
                <Label htmlFor="featured" className="cursor-pointer text-sm font-normal">
                  Add to featured page
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="post-to-channel-content"
                  checked={formData.post_to_channel_content}
                  onCheckedChange={(checked) => setFormData({...formData, post_to_channel_content: checked as boolean})}
                />
                <Label htmlFor="post-to-channel-content" className="cursor-pointer text-sm font-normal">
                  Post to channel (content tab)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="post-to-watch"
                  checked={formData.post_to_watch}
                  onCheckedChange={(checked) => setFormData({...formData, post_to_watch: checked as boolean})}
                />
                <Label htmlFor="post-to-watch" className="cursor-pointer text-sm font-normal">
                  Post to watch page
                </Label>
              </div>
            </div>
          </div>

          {/* AI Generated Content */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="ai-generated"
                checked={formData.ai_generated}
                onCheckedChange={(checked) => setFormData({...formData, ai_generated: checked as boolean})}
              />
              <Label htmlFor="ai-generated" className="cursor-pointer">
                This content is made using AI
              </Label>
            </div>
            
            <Collapsible open={isAIInfoOpen} onOpenChange={setIsAIInfoOpen}>
              <CollapsibleTrigger className="flex items-center space-x-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <span>More Info</span>
                <ChevronDown className={`h-3 w-3 transition-transform ${isAIInfoOpen ? 'rotate-180' : ''}`} />
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 p-3 glass-card border border-border/50 rounded-lg text-sm text-muted-foreground">
                <p>
                  We embrace the experimental creativity that comes with AI while recognising the importance of process and attribution. 
                  As the line between human-led and AI-generated content shifts, we ask you to mark work made predominantly through direct AI prompting. 
                  This helps foster trust, give audiences context, and support the evolving dialogue around how creativity is made.
                </p>
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* Visibility */}
          <div>
            <Label htmlFor="visibility">Visibility</Label>
            <Select value={formData.visibility} onValueChange={(value) => setFormData({...formData, visibility: value})}>
              <SelectTrigger className="glass-card border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="public">Public - Anyone can see</SelectItem>
                <SelectItem value="followers">Followers only</SelectItem>
                <SelectItem value="connections">Connections only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button 
            type="submit" 
            className="w-full bg-gradient-orb" 
            disabled={loading || (!formData.title && !formData.body && !mediaFile && !formData.embedUrl)}
          >
            {loading ? 'Creating Post...' : 'Create Post'}
          </Button>
        </form>
      </DialogContent>

      {currentAlbumForThumbnail && (
        <AlbumThumbnailDialog
          open={albumThumbnailDialogOpen}
          onOpenChange={setAlbumThumbnailDialogOpen}
          albumId={currentAlbumForThumbnail.id}
          albumTitle={currentAlbumForThumbnail.title}
          onThumbnailUpdated={() => {
            toast({
              title: "Album thumbnail updated",
              description: "The album thumbnail has been set successfully"
            });
          }}
        />
      )}
    </Dialog>
  );
}