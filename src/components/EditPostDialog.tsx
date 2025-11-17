import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { X, Upload, Wand2, Film, ChevronsUpDown, Check, Music } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useVideoThumbnail } from '@/hooks/useVideoThumbnail';
import { useImageGeneration } from '@/hooks/useImageGeneration';
import { useMusicGeneration } from '@/hooks/useMusicGeneration';
import VideoThumbnailExtractor from '@/components/VideoThumbnailExtractor';
import YouTubeThumbnailExtractor from '@/components/YouTubeThumbnailExtractor';
import MusicRemixManager from '@/components/MusicRemixManager';
import AlbumThumbnailDialog from '@/components/AlbumThumbnailDialog';
import { cn } from '@/lib/utils';

interface EditPostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post: any;
  onPostUpdated: (postId: string, updates: any) => void;
}

const videoCategories = [
  'Sport',
  'Film',
  'Documentary',
  'Art',
  'Education',
  'Dance',
  'Comedy',
  'Travel',
  'Gaming',
  'Technology',
  'Showreels',
  'Events',
  'Corporate',
  'Podcasts',
  'AI'
];

const musicCategories = [
  'Pop', 'Rock', 'Hip-Hop', 'EDM', 'R&B/Soul', 'Country', 'Latin', 'Reggae', 'Afrobeats', 'Jazz', 'Blues', 'Classical', 'Folk/Acoustic', 'Metal', 'Punk', 'Indie/Alternative'
];

export default function EditPostDialog({ open, onOpenChange, post, onPostUpdated }: EditPostDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    categories: [] as string[],
    tags: [] as string[],
    newTag: ''
  });
  const [newThumbnail, setNewThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [showExtractor, setShowExtractor] = useState(false);
  const [showYouTubeExtractor, setShowYouTubeExtractor] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [generatingAI, setGeneratingAI] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [channels, setChannels] = useState<any[]>([]);
  const [openChannelCombo, setOpenChannelCombo] = useState(false);
  const [musicPrompt, setMusicPrompt] = useState('');
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [muteOriginalAudio, setMuteOriginalAudio] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>();
  const [albums, setAlbums] = useState<Array<{ id: string; title: string }>>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [creatingAlbum, setCreatingAlbum] = useState(false);
  const [albumThumbnailDialogOpen, setAlbumThumbnailDialogOpen] = useState(false);
  const [currentAlbumForThumbnail, setCurrentAlbumForThumbnail] = useState<{ id: string; title: string } | null>(null);
  const [featured, setFeatured] = useState(false);
  const [postToChannelContent, setPostToChannelContent] = useState(false);
  const [postToWatch, setPostToWatch] = useState(false);
  const { toast } = useToast();
  const { extractThumbnailFromVideo } = useVideoThumbnail();
  const { generateThumbnail, generating } = useImageGeneration();
  const { generateMusic, generating: generatingMusic, polling: pollingMusic } = useMusicGeneration();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUserId(user?.id);
    });
  }, []);

  useEffect(() => {
    if (post && open) {
      const postCategories = post.category ? post.category.split(', ').filter(Boolean) : [];
      setFormData({
        title: post.title || '',
        body: post.body || '',
        categories: postCategories,
        tags: post.tags || [],
        newTag: ''
      });
      setSelectedChannelId(post.channel_id || '');
      setSelectedAlbumId(post.album_id || null);
      setNewThumbnail(null);
      setThumbnailPreview(null);
      setMusicUrl(post.soundtrack_url || null);
      setMuteOriginalAudio(post.mute_original_audio || false);
      setMusicPrompt('');
      setNewAlbumName('');
      setFeatured(post.featured || false);
      setPostToChannelContent(post.post_to_channel_content || false);
      setPostToWatch(post.post_to_watch || false);
      loadChannels();
      loadAlbums();
    }
  }, [post, open]);

  const loadChannels = async () => {
    const { data, error } = await supabase
      .from('channels')
      .select('*')
      .order('name');
    
    if (!error && data) {
      setChannels(data);
    }
  };

  const loadAlbums = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data, error } = await supabase
        .from('albums')
        .select('id, title')
        .eq('user_id', user.id)
        .order('title');
      
      if (!error && data) {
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
          channel_id: selectedChannelId || null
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

  const addTag = () => {
    if (formData.newTag.trim() && !formData.tags.includes(formData.newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, prev.newTag.trim()],
        newTag: ''
      }));
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewThumbnail(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExtractThumbnail = async () => {
    if (!post.media_url) return;
    
    try {
      const response = await fetch(post.media_url);
      const blob = await response.blob();
      const file = new File([blob], 'video.mp4', { type: 'video/mp4' });
      setVideoFile(file);
      setShowExtractor(true);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load video for thumbnail extraction",
        variant: "destructive"
      });
    }
  };

  const handleThumbnailSelect = async (blob: Blob) => {
    const file = new File([blob], 'thumbnail.jpg', { type: 'image/jpeg' });
    setNewThumbnail(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setThumbnailPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    setShowExtractor(false);
  };

  const isYouTubeUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.includes('youtube.com') || 
             urlObj.hostname === 'youtu.be' ||
             urlObj.pathname.includes('/embed/');
    } catch {
      return false;
    }
  };

  const getYouTubeVideoId = (url: string): string | null => {
    try {
      const urlObj = new URL(url);
      if (urlObj.hostname.includes('youtube.com') && urlObj.searchParams.has('v')) {
        return urlObj.searchParams.get('v');
      }
      if (urlObj.hostname === 'youtu.be') {
        return urlObj.pathname.slice(1);
      }
      if (urlObj.pathname.includes('/embed/')) {
        const parts = urlObj.pathname.split('/');
        return parts[parts.length - 1];
      }
      return null;
    } catch {
      return null;
    }
  };

  // Automatically fetch YouTube thumbnail when post has YouTube URL
  useEffect(() => {
    const fetchYouTubeThumbnail = async () => {
      // Only auto-fetch if post has YouTube URL and no existing thumbnail
      if (!post || !post.media_url || !isYouTubeUrl(post.media_url) || thumbnailPreview) {
        return;
      }

      const videoId = getYouTubeVideoId(post.media_url);
      if (!videoId) return;

      try {
        // Try to fetch high quality thumbnail
        const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
        
        const response = await fetch(thumbnailUrl);
        if (!response.ok) {
          // Fallback to standard quality
          const fallbackUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
          const fallbackResponse = await fetch(fallbackUrl);
          const blob = await fallbackResponse.blob();
          handleThumbnailSelect(blob);
          return;
        }
        
        const blob = await response.blob();
        handleThumbnailSelect(blob);
      } catch (error) {
        console.error('Failed to fetch YouTube thumbnail:', error);
      }
    };

    fetchYouTubeThumbnail();
  }, [post?.media_url, open]);

  const handleGenerateAIThumbnail = async () => {
    if (!aiPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a description for the AI to generate a thumbnail",
        variant: "destructive"
      });
      return;
    }

    setGeneratingAI(true);
    try {
      const blob = await generateThumbnail(aiPrompt);
      const file = new File([blob], 'ai-thumbnail.png', { type: 'image/png' });
      setNewThumbnail(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setAiPrompt('');
      toast({
        title: "Thumbnail generated",
        description: "AI has generated your thumbnail successfully"
      });
    } catch (error: any) {
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate thumbnail",
        variant: "destructive"
      });
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleGenerateMusic = async () => {
    if (!musicPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a description for the AI to generate music",
        variant: "destructive"
      });
      return;
    }

    const url = await generateMusic(musicPrompt, false);
    if (url) {
      setMusicUrl(url);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let thumbnailUrl = post.thumbnail_url;
      
      // Upload new thumbnail if one was selected
      if (newThumbnail) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');
        
        const fileExt = newThumbnail.name.split('.').pop();
        const fileName = `${user.id}/thumbnail-${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('thumbnails')
          .upload(fileName, newThumbnail, { upsert: true });
        
        if (uploadError) throw uploadError;
        
        const { data: urlData } = supabase.storage
          .from('thumbnails')
          .getPublicUrl(fileName);
        
        thumbnailUrl = urlData.publicUrl;
      }
      
      const updates = {
        title: formData.title,
        body: formData.body,
        category: formData.categories.join(', '),
        tags: formData.tags,
        thumbnail_url: thumbnailUrl,
        channel_id: selectedChannelId || null,
        soundtrack_url: musicUrl,
        mute_original_audio: muteOriginalAudio,
        album_id: post.type === 'music' ? (selectedAlbumId || null) : null,
        featured: featured,
        post_to_channel_content: postToChannelContent,
        post_to_watch: postToWatch
      };

      await onPostUpdated(post.id, updates);
      
      toast({
        title: "Post updated",
        description: "Your post has been updated successfully."
      });
      
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating post:', error);
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!post) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl text-gradient">Edit Post</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Media Preview */}
          {post.media_url && (
            <div className="rounded-xl overflow-hidden bg-black">
              {post.type === 'image' ? (
                <img
                  src={post.media_url}
                  alt="Post media"
                  className="w-full max-h-64 object-contain"
                />
              ) : post.type === 'video' ? (
                <video
                  src={post.media_url}
                  className="w-full max-h-64 object-contain"
                  controls
                />
              ) : (
                <div className="h-32 bg-gradient-orb flex items-center justify-center">
                  <span className="text-white">Audio File</span>
                </div>
              )}
            </div>
          )}

          {/* Thumbnail Replacement for Video/Music */}
          {(post.type === 'video' || post.type === 'music') && (
            <div>
              <Label>Thumbnail</Label>
              <div className="mt-2 space-y-3">
                {/* Current or new thumbnail preview */}
                {(thumbnailPreview || post.thumbnail_url) && (
                  <div className="relative rounded-lg overflow-hidden bg-muted">
                    <img 
                      src={thumbnailPreview || post.thumbnail_url} 
                      alt="Thumbnail" 
                      className="w-full h-auto max-h-48 object-contain"
                    />
                    {thumbnailPreview && (
                      <Badge className="absolute top-2 right-2 bg-primary">New</Badge>
                    )}
                  </div>
                )}
                
                {/* Video Thumbnail Extractor */}
                {showExtractor && videoFile && (
                  <div className="border border-border rounded-lg p-4 space-y-3">
                    <VideoThumbnailExtractor
                      videoFile={videoFile}
                      onThumbnailSelect={handleThumbnailSelect}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowExtractor(false)}
                      className="w-full"
                    >
                      Cancel
                    </Button>
                  </div>
                )}
                
                {/* Thumbnail Options */}
                {!showExtractor && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById('thumbnail-upload-edit')?.click()}
                      className="w-full"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload
                    </Button>
                    
                    {post.type === 'video' && post.media_url && isYouTubeUrl(post.media_url) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowYouTubeExtractor(true)}
                        className="w-full"
                      >
                        <Film className="h-4 w-4 mr-2" />
                        YouTube
                      </Button>
                    )}
                    
                    {post.type === 'video' && post.media_url && !isYouTubeUrl(post.media_url) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleExtractThumbnail}
                        className="w-full"
                      >
                        <Film className="h-4 w-4 mr-2" />
                        Extract
                      </Button>
                    )}
                    
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAiPrompt('')}
                      className="w-full"
                    >
                      <Wand2 className="h-4 w-4 mr-2" />
                      AI Generate
                    </Button>
                  </div>
                )}
                
                {/* AI Generation Input */}
                {aiPrompt !== null && aiPrompt !== undefined && !showExtractor && (
                  <div className="space-y-2 border border-border rounded-lg p-4">
                    <Label>AI {post.type === 'music' ? 'Thumbnail' : 'Thumbnail'} Prompt</Label>
                    <Textarea
                      placeholder="Describe the thumbnail you want to generate..."
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      className="h-20"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={handleGenerateAIThumbnail}
                        disabled={generatingAI || !aiPrompt.trim()}
                        className="flex-1"
                      >
                        <Wand2 className="h-4 w-4 mr-2" />
                        {generatingAI ? 'Generating...' : 'Generate'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setAiPrompt('')}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
                
                <input
                  id="thumbnail-upload-edit"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleThumbnailChange}
                />
              </div>
            </div>
          )}

          {/* Title */}
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="Enter post title..."
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="body">Description</Label>
            <Textarea
              id="body"
              placeholder="Tell us about your content..."
              value={formData.body}
              onChange={(e) => setFormData({...formData, body: e.target.value})}
              className="h-24"
            />
          </div>

          {/* AI Music Generation for Videos */}
          {post.type === 'video' && (
            <div className="space-y-4 p-4 glass-card border border-border/50 rounded-lg">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">AI Soundtrack</Label>
                <Music className="h-4 w-4 text-primary" />
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="music-prompt">Generate AI Music</Label>
                  <div className="flex gap-2 mt-2">
                    <Input
                      id="music-prompt"
                      placeholder="e.g., upbeat electronic, calm piano..."
                      value={musicPrompt}
                      onChange={(e) => setMusicPrompt(e.target.value)}
                    />
                    <Button
                      type="button"
                      onClick={handleGenerateMusic}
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
                        id="mute-audio"
                        checked={muteOriginalAudio}
                        onCheckedChange={setMuteOriginalAudio}
                      />
                      <Label htmlFor="mute-audio" className="cursor-pointer text-sm">
                        Mute original video audio and replace with AI soundtrack
                      </Label>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* AI Music Remixes for Music Posts */}
          {post.type === 'music' && (
            <div className="space-y-4 p-4 glass-card border border-border/50 rounded-lg">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">AI Remixes</Label>
                <Music className="h-4 w-4 text-primary" />
              </div>
              <MusicRemixManager 
                postId={post.id}
                authorId={post.author_id}
                currentUserId={currentUserId}
                originalAudioUrl={post.soundtrack_url || post.media_url || ''}
              />
            </div>
          )}

          {/* Categories */}
          <div>
            <Label htmlFor="category">Categories (select multiple)</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 p-4 glass-card border border-border/50 rounded-lg max-h-48 overflow-y-auto">
              {(post.type === 'music' ? musicCategories : videoCategories).map((category) => (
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

          {/* Channel Assignment */}
          <div>
            <Label>Assign to Channel (Optional)</Label>
            <Popover open={openChannelCombo} onOpenChange={setOpenChannelCombo}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={openChannelCombo}
                  className="w-full justify-between"
                >
                  {selectedChannelId 
                    ? channels.find(ch => ch.id === selectedChannelId)?.name || "Select channel..."
                    : "Select channel..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0">
                <Command>
                  <CommandInput placeholder="Search channels..." />
                  <CommandEmpty>No channels found.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      value=""
                      onSelect={() => {
                        setSelectedChannelId('');
                        setOpenChannelCombo(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          !selectedChannelId ? "opacity-100" : "opacity-0"
                        )}
                      />
                      None
                    </CommandItem>
                    {channels.map((channel) => (
                      <CommandItem
                        key={channel.id}
                        value={channel.name}
                        onSelect={() => {
                          setSelectedChannelId(channel.id);
                          setOpenChannelCombo(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            selectedChannelId === channel.id ? "opacity-100" : "opacity-0"
                          )}
                        />
                        {channel.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Album Selection for Music Posts */}
          {post.type === 'music' && (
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
          )}

          {/* Content Distribution (only show if channel is selected) */}
          {selectedChannelId && (
            <div className="space-y-3 p-4 glass-card border border-border/50 rounded-lg">
              <Label className="text-sm font-semibold">Where should this content appear?</Label>
              <p className="text-xs text-muted-foreground mb-3">
                Control which pages display this content
              </p>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="featured"
                  checked={featured}
                  onCheckedChange={(checked) => setFeatured(checked as boolean)}
                />
                <Label htmlFor="featured" className="cursor-pointer text-sm font-normal">
                  Featured page
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="post-to-channel-content"
                  checked={postToChannelContent}
                  onCheckedChange={(checked) => setPostToChannelContent(checked as boolean)}
                />
                <Label htmlFor="post-to-channel-content" className="cursor-pointer text-sm font-normal">
                  Channel content page
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="post-to-watch"
                  checked={postToWatch}
                  onCheckedChange={(checked) => setPostToWatch(checked as boolean)}
                />
                <Label htmlFor="post-to-watch" className="cursor-pointer text-sm font-normal">
                  Watch page
                </Label>
              </div>
            </div>
          )}

          {/* Tags */}
          <div>
            <Label htmlFor="tags">Tags</Label>
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="Add a tag"
                value={formData.newTag}
                onChange={(e) => setFormData({...formData, newTag: e.target.value})}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <Button type="button" onClick={addTag} variant="outline">
                Add
              </Button>
            </div>
            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    #{tag}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => removeTag(tag)}
                    />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <Button 
            type="submit" 
            className="w-full bg-gradient-orb" 
            disabled={loading}
          >
            {loading ? 'Updating Post...' : 'Update Post'}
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

      {/* YouTube Thumbnail Extractor */}
      {post.media_url && isYouTubeUrl(post.media_url) && (
        <YouTubeThumbnailExtractor
          videoUrl={post.media_url}
          open={showYouTubeExtractor}
          onOpenChange={setShowYouTubeExtractor}
          onThumbnailCapture={handleThumbnailSelect}
        />
      )}
    </Dialog>
  );
}