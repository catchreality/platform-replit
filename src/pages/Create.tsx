import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Upload, Video, Music, Radio, Calendar, DollarSign, Eye, Lock, Users, X, ImageIcon, Wand2, Zap, ChevronDown, Plus, ArrowLeft, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useToast } from '@/hooks/use-toast';
import { useImageGeneration } from '@/hooks/useImageGeneration';
import { useImageProcessor } from '@/hooks/useImageProcessor';
import { useMusicGeneration } from '@/hooks/useMusicGeneration';
import { supabase } from '@/integrations/supabase/client';
import LiveStreamSetup from '@/components/LiveStreamSetup';
import VideoThumbnailExtractor from '@/components/VideoThumbnailExtractor';
import { CreateChannelDialog } from '@/components/CreateChannelDialog';
import AlbumThumbnailDialog from '@/components/AlbumThumbnailDialog';

const categories = [
  'Sport', 'Music', 'Nightclub', 'Film', 'Documentary', 'Art', 'Education', 'Dance', 'Comedy', 'Travel', 'Gaming', 'Technology', 'Showreels', 'Events', 'Corporate', 'Podcasts', 'AI'
];

export default function Create() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('video');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadedChannelId, setUploadedChannelId] = useState<string | null>(null);
  
  // Load user's channels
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

  // Load user's albums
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

  // Create new album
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
      
      // Open thumbnail dialog
      setCurrentAlbumForThumbnail({ id: data.id, title: data.title });
      setAlbumThumbnailDialogOpen(true);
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
  
  // Load channels and albums on mount and check for featured state
  useEffect(() => {
    loadChannels();
    loadAlbums();
    
    // Check if navigated from Featured tab
    const state = location.state as { featured?: boolean; channelId?: string } | null;
    if (state?.featured && state?.channelId) {
      // Set form data for featured upload - use setTimeout to ensure channels are loaded first
      setTimeout(() => {
        setFormData(prev => ({
          ...prev,
          featured: true,
          featured_only: true,
          channel_id: state.channelId!
        }));
        setUploadedChannelId(state.channelId!);
      }, 100);
    }
  }, [location]);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [isLiveStreamDialogOpen, setIsLiveStreamDialogOpen] = useState(false);
  const [isCreateChannelDialogOpen, setIsCreateChannelDialogOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [filePreviews, setFilePreviews] = useState<Record<string, string>>({});
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>('');
  const [thumbnailPrompt, setThumbnailPrompt] = useState('');
  const [musicPrompt, setMusicPrompt] = useState('');
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicInstrumental, setMusicInstrumental] = useState(false);
  const [muteOriginalAudio, setMuteOriginalAudio] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    categories: [] as string[],
    tags: '',
    visibility: 'public',
    monetization: 'free',
    price: '',
    subscriptionPrice: '',
    is360: false,
    ai_generated: false,
    allow_advertising: false,
    channel_id: null as string | null,
    videoUrl: '',
    featured: false,
    featured_only: true,
    bankDetails: {
      account_holder_name: '',
      account_number: '',
      sort_code: '',
      bank_name: ''
    }
  });
  const [channels, setChannels] = useState<Array<{ id: string; name: string }>>([]);
  const [albums, setAlbums] = useState<Array<{ id: string; title: string }>>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [creatingAlbum, setCreatingAlbum] = useState(false);
  const [albumThumbnailDialogOpen, setAlbumThumbnailDialogOpen] = useState(false);
  const [currentAlbumForThumbnail, setCurrentAlbumForThumbnail] = useState<{ id: string; title: string } | null>(null);
  const [isBankDetailsOpen, setIsBankDetailsOpen] = useState(false);
  
  const { uploadFile, uploading } = useFileUpload();
  const { generateThumbnail, generating } = useImageGeneration();
  const { createThumbnailFromBlob } = useImageProcessor();
  const { generateMusic, generating: generatingMusic, polling: pollingMusic } = useMusicGeneration();
  const { toast } = useToast();

  const handleFileSelect = (type: string, file: File) => {
    setSelectedFiles(prev => ({ ...prev, [type]: file }));
    
    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFilePreviews(prev => ({ ...prev, [type]: e.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeFile = (type: string) => {
    setSelectedFiles(prev => {
      const newFiles = { ...prev };
      delete newFiles[type];
      return newFiles;
    });
    setFilePreviews(prev => {
      const newPreviews = { ...prev };
      delete newPreviews[type];
      return newPreviews;
    });
  };

  const handleThumbnailSelect = (file: File) => {
    setThumbnailFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setThumbnailPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeThumbnail = () => {
    setThumbnailFile(null);
    setThumbnailPreview('');
  };

  const handleGenerateThumbnail = async () => {
    if (!thumbnailPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a description for the thumbnail",
        variant: "destructive"
      });
      return;
    }

    try {
      const blob = await generateThumbnail(thumbnailPrompt);
      const file = await createThumbnailFromBlob(blob);
      handleThumbnailSelect(file);
    } catch (error) {
      // Error is already handled in the hook
    }
  };

  const handleGenerateMusic = async () => {
    if (!musicPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please describe the music you want to generate",
        variant: "destructive"
      });
      return;
    }

    try {
      const audioUrl = await generateMusic(musicPrompt, musicInstrumental);
      if (audioUrl) {
        setMusicUrl(audioUrl);
      }
    } catch (error) {
      // Error is already handled in the hook
    }
  };

  const removeGeneratedMusic = () => {
    setMusicUrl(null);
    setMusicPrompt('');
  };

  const handleUpload = async (type: 'video' | 'music') => {
    const file = selectedFiles[type];
    const videoUrl = type === 'video' ? formData.videoUrl : '';
    
    if (!file && !videoUrl) {
      toast({
        title: "No file or URL provided",
        description: "Please select a file to upload or enter a video URL",
        variant: "destructive"
      });
      return;
    }

    try {
      let mediaUrl = '';
      
      // Upload file if provided
      if (file) {
        const bucket = type === 'video' ? 'videos' : 'posts-media';
        const allowedTypes = type === 'video' ? ['video/'] : ['audio/'];
        const maxSize = type === 'video' ? 2000 : 200; // MB
        
        const result = await uploadFile(file, {
          bucket,
          folder: type,
          allowedTypes,
          maxSize
        });
        mediaUrl = result.url;
      } else if (videoUrl) {
        // Use provided URL
        mediaUrl = videoUrl;
      }

      // Upload thumbnail if available
      let thumbnailUrl = null;
      if (thumbnailFile) {
        try {
          const thumbnailResult = await uploadFile(thumbnailFile, {
            bucket: 'posts-media',
            folder: 'thumbnails',
            allowedTypes: ['image/'],
            maxSize: 10 // MB
          });
          thumbnailUrl = thumbnailResult.url;
        } catch (thumbnailError) {
          console.warn('Thumbnail upload failed:', thumbnailError);
          toast({
            title: "Thumbnail upload failed",
            description: "Content uploaded successfully but thumbnail failed to upload",
            variant: "destructive"
          });
        }
      }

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

      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      // Determine media type and content type
      let mediaType = 'other';
      let contentType = 'video'; // default for Create page uploads
      
      if (file) {
        if (file.type.startsWith('video/')) {
          mediaType = 'video';
          contentType = 'video';
        } else if (file.type.startsWith('audio/')) {
          mediaType = 'music';
          contentType = 'music';
        }
      } else if (videoUrl) {
        // Assume video if URL is provided
        mediaType = 'video';
        contentType = 'video';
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
          type: mediaType,
          title: formData.title,
          body: formData.description,
          media_url: mediaUrl,
          thumbnail_url: thumbnailUrl,
          category: formData.categories.join(', '),
          tags: tagsArray,
          visibility: formData.visibility,
          price_cents: formData.monetization === 'payperstream' ? Math.round(parseFloat(formData.price || '0') * 100) : 0,
          subscription_required: formData.monetization === 'subscription',
          content_type: contentType,
          is_360: formData.is360,
          ai_generated: formData.ai_generated,
          allow_advertising: formData.allow_advertising,
          channel_id: formData.channel_id,
          uploaded_from: 'create_page',
          soundtrack_url: musicUrl,
          mute_original_audio: muteOriginalAudio,
          featured: formData.featured || formData.featured_only,
          featured_only: formData.featured_only,
          post_to_channel_feed: formData.featured,
          post_to_platform_feed: formData.featured,
          post_to_channel_content: formData.featured,
          post_to_watch: formData.featured,
          display_order: displayOrder,
          album_id: type === 'music' ? selectedAlbumId : null
        });

      if (error) throw error;

      // Upload bank details if provided and monetization is enabled
      if (formData.monetization !== 'free' && 
          (formData.bankDetails.account_holder_name || formData.bankDetails.account_number)) {
        try {
          const { error: bankError } = await supabase
            .from('user_bank_details' as any)
            .upsert({
              user_id: authorId,
              account_holder_name: formData.bankDetails.account_holder_name,
              account_number: formData.bankDetails.account_number,
              sort_code: formData.bankDetails.sort_code,
              bank_name: formData.bankDetails.bank_name
            }, {
              onConflict: 'user_id'
            });
          
          if (bankError) console.warn('Bank details save failed:', bankError);
        } catch (bankError) {
          console.warn('Bank details save error:', bankError);
        }
      }

      // Track successful upload
      setUploadSuccess(true);
      if (formData.channel_id) {
        setUploadedChannelId(formData.channel_id);
      }

      toast({
        title: "Upload successful!",
        description: `Your ${type} has been uploaded and posted.`
      });

      // Reset form
      setFormData({
        title: '',
        description: '',
        categories: [],
        tags: '',
        visibility: 'public',
        monetization: 'free',
        price: '',
        subscriptionPrice: '',
        is360: false,
        ai_generated: false,
        allow_advertising: false,
        channel_id: null,
        videoUrl: '',
        featured: false,
        featured_only: false,
        bankDetails: {
          account_holder_name: '',
          account_number: '',
          sort_code: '',
          bank_name: ''
        }
      });
      setThumbnailFile(null);
      setThumbnailPreview('');
      setThumbnailPrompt('');
      setMusicUrl(null);
      setMusicPrompt('');
      setMuteOriginalAudio(false);
      setIsBankDetailsOpen(false);
      setSelectedAlbumId(null);
      setNewAlbumName('');
      removeFile(type);
      
      // Scroll to bottom to show return button
      setTimeout(() => {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      }, 100);

    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gradient mb-2">
              Create
            </h1>
            <p className="text-muted-foreground">
              Share your creativity with the world
            </p>
          </div>
          <Button
            onClick={() => setIsCreateChannelDialogOpen(true)}
            className="bg-gradient-orb"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Channel
          </Button>
        </div>
      </div>

      <CreateChannelDialog
        open={isCreateChannelDialogOpen}
        onOpenChange={setIsCreateChannelDialogOpen}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="glass-card w-full">
          <TabsTrigger value="video" className="flex items-center space-x-2">
            <Video className="h-4 w-4" />
            <span>Upload Video</span>
          </TabsTrigger>
          <TabsTrigger value="music" className="flex items-center space-x-2">
            <Music className="h-4 w-4" />
            <span>Upload Music</span>
          </TabsTrigger>
          <TabsTrigger value="livestream" className="flex items-center space-x-2">
            <Radio className="h-4 w-4" />
            <span>Live Stream</span>
          </TabsTrigger>
        </TabsList>

        {/* Video Upload */}
        <TabsContent value="video" className="space-y-6 mt-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Video className="h-5 w-5 text-primary" />
                <span>Upload Video</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* File Upload or URL */}
              <Tabs defaultValue="file" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="file">Upload File</TabsTrigger>
                  <TabsTrigger value="url">Video URL</TabsTrigger>
                </TabsList>
                
                <TabsContent value="file">
                  <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center hover:border-primary transition-colors">
                    {selectedFiles.video ? (
                      <div className="relative">
                        {filePreviews.video && (
                          <video 
                            src={filePreviews.video} 
                            className="max-h-48 mx-auto rounded-lg mb-4" 
                            controls
                          />
                        )}
                        <div className="flex items-center justify-between bg-muted rounded-lg p-3 mb-4">
                          <span className="text-sm font-medium">{selectedFiles.video.name}</span>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => removeFile('video')}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div 
                        className="cursor-pointer group"
                        onClick={() => document.getElementById('video-file-input')?.click()}
                      >
                        <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground group-hover:text-primary transition-colors" />
                        <h3 className="text-lg font-semibold mb-2">Drop your video here</h3>
                        <p className="text-muted-foreground mb-4">or click to browse files</p>
                        <Button className="bg-gradient-orb" type="button">
                          Choose File
                        </Button>
                        <input
                          id="video-file-input"
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleFileSelect('video', file);
                            }
                          }}
                        />
                        <p className="text-xs text-muted-foreground mt-2">
                          Supported formats: MP4, MOV, AVI • Max size: 2GB
                        </p>
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="url">
                  <div className="border-2 border-dashed border-border rounded-2xl p-8">
                    <div className="space-y-4">
                      <Label htmlFor="video-url">Video URL</Label>
                      <Input
                        id="video-url"
                        placeholder="https://example.com/video.mp4"
                        value={formData.videoUrl || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, videoUrl: e.target.value }))}
                      />
                      <p className="text-xs text-muted-foreground">
                        Enter a direct URL to a video file
                      </p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              {/* Video Thumbnail Options */}
              {selectedFiles.video && (
                <VideoThumbnailExtractor
                  videoFile={selectedFiles.video}
                  onThumbnailSelect={handleThumbnailSelect}
                  selectedThumbnail={thumbnailFile || undefined}
                  onRemoveThumbnail={removeThumbnail}
                />
              )}

              {/* Thumbnail Upload */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <ImageIcon className="h-5 w-5 text-accent" />
                    <span>Custom Thumbnail</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {thumbnailFile ? (
                    <div className="relative">
                      <AspectRatio ratio={16 / 9} className="mb-4">
                        <img 
                          src={thumbnailPreview} 
                          alt="Thumbnail preview"
                          className="w-full h-full object-contain rounded-lg bg-muted" 
                        />
                      </AspectRatio>
                      <div className="flex items-center justify-between bg-muted rounded-lg p-3 mb-4">
                        <span className="text-sm font-medium">{thumbnailFile.name}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={removeThumbnail}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Upload thumbnail */}
                      <div 
                        className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary transition-colors cursor-pointer group"
                        onClick={() => document.getElementById('thumbnail-file-input')?.click()}
                      >
                        <ImageIcon className="h-8 w-8 mx-auto mb-3 text-muted-foreground group-hover:text-primary transition-colors" />
                        <h4 className="text-lg font-medium mb-2">Upload Custom Thumbnail</h4>
                        <p className="text-muted-foreground mb-3">Choose an existing image</p>
                        <Button variant="outline" type="button" className="glass-card">
                          Browse Files
                        </Button>
                        <input
                          id="thumbnail-file-input"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleThumbnailSelect(file);
                            }
                          }}
                        />
                        <p className="text-xs text-muted-foreground mt-2">
                          Any image format • Auto-converted to optimal thumbnail
                        </p>
                      </div>

                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t border-border/30" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-card px-2 text-muted-foreground">Or</span>
                        </div>
                      </div>

                      {/* AI Generate thumbnail */}
                      <div className="space-y-3">
                        <h4 className="text-lg font-medium flex items-center space-x-2">
                          <Wand2 className="h-5 w-5 text-secondary" />
                          <span>Generate with AI</span>
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          Describe your content and AI will create a custom thumbnail
                        </p>
                        <div className="flex space-x-2">
                          <Input
                            placeholder="Describe your thumbnail (e.g., 'energetic gaming content with neon colors')"
                            value={thumbnailPrompt}
                            onChange={(e) => setThumbnailPrompt(e.target.value)}
                            className="flex-1"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !generating) {
                                handleGenerateThumbnail();
                              }
                            }}
                          />
                          <Button 
                            onClick={handleGenerateThumbnail}
                            disabled={generating || !thumbnailPrompt.trim()}
                            className="bg-gradient-orb"
                          >
                            {generating ? 'Generating...' : 'Generate'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* AI Music Soundtrack */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <Music className="h-5 w-5 text-accent" />
                    <span>AI Music Soundtrack</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {musicUrl ? (
                    <div className="space-y-4">
                      <div className="bg-muted rounded-lg p-4">
                        <audio src={musicUrl} controls className="w-full" />
                      </div>
                      <div className="flex items-center space-x-2 mb-3">
                        <Switch
                          id="mute-original"
                          checked={muteOriginalAudio}
                          onCheckedChange={setMuteOriginalAudio}
                        />
                        <Label htmlFor="mute-original" className="text-sm cursor-pointer">
                          Mute original video audio and replace with AI soundtrack
                        </Label>
                      </div>
                      <div className="flex items-center justify-between bg-muted rounded-lg p-3">
                        <span className="text-sm font-medium">AI Generated Soundtrack</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={removeGeneratedMusic}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2">
                        <Wand2 className="h-5 w-5 text-secondary" />
                        <h4 className="text-lg font-medium">Generate Music with AI</h4>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Describe the mood and style of music for your video
                      </p>
                      <div className="space-y-3">
                        <Input
                          placeholder="e.g., 'upbeat electronic music with energetic drums'"
                          value={musicPrompt}
                          onChange={(e) => setMusicPrompt(e.target.value)}
                          className="flex-1"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !generatingMusic && !pollingMusic) {
                              handleGenerateMusic();
                            }
                          }}
                        />
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="instrumental"
                            checked={musicInstrumental}
                            onCheckedChange={setMusicInstrumental}
                          />
                          <Label htmlFor="instrumental" className="text-sm cursor-pointer">
                            Instrumental (no vocals)
                          </Label>
                        </div>
                        <Button 
                          onClick={handleGenerateMusic}
                          disabled={generatingMusic || pollingMusic || !musicPrompt.trim()}
                          className="bg-gradient-orb w-full"
                        >
                          {generatingMusic || pollingMusic ? (
                            <>
                              <Zap className="h-4 w-4 mr-2 animate-pulse" />
                              {generatingMusic ? 'Starting...' : 'Generating music...'}
                            </>
                          ) : (
                            <>
                              <Music className="h-4 w-4 mr-2" />
                              Generate Music
                            </>
                          )}
                        </Button>
                        <p className="text-xs text-muted-foreground">
                          Note: Music generation may take 1-3 minutes
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Video Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="video-title">Title</Label>
                    <Input 
                      id="video-title" 
                      placeholder="Give your video a catchy title"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                    />
                  </div>
                  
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

                  <div>
                    <Label htmlFor="video-category">Categories (select multiple)</Label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 p-4 glass-card border border-border/50 rounded-lg max-h-48 overflow-y-auto">
                      {categories.map((category) => (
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
                    <Label htmlFor="video-tags">Tags</Label>
                    <Input 
                      id="video-tags" 
                      placeholder="Add tags separated by commas"
                      value={formData.tags}
                      onChange={(e) => setFormData({...formData, tags: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="video-description">Description</Label>
                    <Textarea 
                      id="video-description" 
                      placeholder="Describe your video..."
                      className="h-32"
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              {/* Video Options */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="video-is360"
                    checked={formData.is360}
                    onCheckedChange={(checked) => setFormData({...formData, is360: checked as boolean})}
                  />
                  <Label htmlFor="video-is360" className="cursor-pointer">
                    This is 360° video (Equirectangular format)
                  </Label>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="video-ai-generated"
                      checked={formData.ai_generated}
                      onCheckedChange={(checked) => setFormData({...formData, ai_generated: checked as boolean})}
                    />
                    <Label htmlFor="video-ai-generated" className="cursor-pointer">
                      This content was AI generated
                    </Label>
                  </div>
                  
                  <Collapsible>
                    <CollapsibleTrigger className="flex items-center space-x-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
                      <ChevronDown className="h-4 w-4" />
                      <span>More Info</span>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                        We embrace the experimental creativity that comes with AI while recognising the importance of process and attribution. As the line between human-led and AI-generated content shifts, we ask you to mark work made predominantly through direct AI prompting. This helps foster trust, give audiences context, and support the evolving dialogue around how creativity is made.
                      </p>
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              </div>

              {/* Monetization */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <DollarSign className="h-5 w-5 text-accent" />
                    <span>Monetization</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Free Content</Label>
                      <p className="text-sm text-muted-foreground">Anyone can watch</p>
                    </div>
                    <Switch 
                      checked={formData.monetization === 'free'}
                      onCheckedChange={(checked) => checked && setFormData({...formData, monetization: 'free', price: '', subscriptionPrice: ''})}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Pay-per-view</Label>
                      <p className="text-sm text-muted-foreground">Charge viewers to watch</p>
                    </div>
                    <Switch 
                      checked={formData.monetization === 'payperstream'}
                      onCheckedChange={(checked) => checked && setFormData({...formData, monetization: 'payperstream'})}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Subscription Required</Label>
                      <p className="text-sm text-muted-foreground">Only subscribers can watch</p>
                    </div>
                    <Switch 
                      checked={formData.monetization === 'subscription'}
                      onCheckedChange={(checked) => checked && setFormData({...formData, monetization: 'subscription'})}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Allow Advertising</Label>
                      <p className="text-sm text-muted-foreground">Enable ads on this content</p>
                    </div>
                    <Switch 
                      checked={formData.allow_advertising}
                      onCheckedChange={(checked) => setFormData({...formData, allow_advertising: checked as boolean})}
                    />
                  </div>

                  {formData.monetization !== 'free' && (
                    <div className="grid grid-cols-1 gap-4 border-t border-border/30 pt-4">
                      {formData.monetization === 'payperstream' && (
                        <div>
                          <Label htmlFor="ppv-price">Pay-per-view Price ($)</Label>
                          <Input 
                            id="ppv-price" 
                            type="number" 
                            placeholder="2.99" 
                            step="0.01"
                            value={formData.price}
                            onChange={(e) => setFormData({...formData, price: e.target.value})}
                          />
                        </div>
                      )}
                      {formData.monetization === 'subscription' && (
                        <div>
                          <Label htmlFor="sub-price">Monthly Subscription Price ($)</Label>
                          <Input 
                            id="sub-price" 
                            type="number" 
                            placeholder="9.99" 
                            step="0.01"
                            value={formData.subscriptionPrice || ''}
                            onChange={(e) => setFormData({...formData, subscriptionPrice: e.target.value})}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <Collapsible open={isBankDetailsOpen} onOpenChange={setIsBankDetailsOpen} className="border-t border-border/30 pt-4">
                    <CollapsibleTrigger asChild>
                      <Button variant="outline" className="w-full justify-between glass-card border-border/50">
                        <span>Bank Details for Payments</span>
                        <span className="text-xs text-muted-foreground">
                          {isBankDetailsOpen ? 'Hide' : 'Show'}
                        </span>
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-4 mt-4">
                          <div>
                            <Label htmlFor="account-holder">Account Holder Name</Label>
                            <Input 
                              id="account-holder" 
                              placeholder="John Doe"
                              value={formData.bankDetails.account_holder_name}
                              onChange={(e) => setFormData({
                                ...formData, 
                                bankDetails: {...formData.bankDetails, account_holder_name: e.target.value}
                              })}
                            />
                          </div>
                          <div>
                            <Label htmlFor="account-number">Account Number</Label>
                            <Input 
                              id="account-number" 
                              placeholder="12345678"
                              value={formData.bankDetails.account_number}
                              onChange={(e) => setFormData({
                                ...formData, 
                                bankDetails: {...formData.bankDetails, account_number: e.target.value}
                              })}
                            />
                          </div>
                          <div>
                            <Label htmlFor="sort-code">Sort Code</Label>
                            <Input 
                              id="sort-code" 
                              placeholder="12-34-56"
                              value={formData.bankDetails.sort_code}
                              onChange={(e) => setFormData({
                                ...formData, 
                                bankDetails: {...formData.bankDetails, sort_code: e.target.value}
                              })}
                            />
                          </div>
                          <div>
                            <Label htmlFor="bank-name">Bank Name (Optional)</Label>
                            <Input 
                              id="bank-name" 
                              placeholder="Bank of Example"
                              value={formData.bankDetails.bank_name}
                              onChange={(e) => setFormData({
                                ...formData, 
                                bankDetails: {...formData.bankDetails, bank_name: e.target.value}
                              })}
                            />
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                </CardContent>
              </Card>

              {/* Privacy & Scheduling */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <Eye className="h-5 w-5 text-secondary" />
                    <span>Privacy & Publishing</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Visibility</Label>
                    <Select value={formData.visibility} onValueChange={(value) => setFormData({...formData, visibility: value})}>
                      <SelectTrigger className="glass-card border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">
                          <div className="flex items-center space-x-2">
                            <Users className="h-4 w-4" />
                            <span>Public - Anyone can see</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="followers">
                          <div className="flex items-center space-x-2">
                            <Eye className="h-4 w-4" />
                            <span>Followers only</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="private">
                          <div className="flex items-center space-x-2">
                            <Lock className="h-4 w-4" />
                            <span>Private - Only you</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Channel (Optional)</Label>
                    <Select 
                      value={formData.channel_id || 'none'} 
                      onValueChange={(value) => setFormData({...formData, channel_id: value === 'none' ? null : value})}
                    >
                      <SelectTrigger className="glass-card border-border/50">
                        <SelectValue placeholder="Select a channel" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Channel</SelectItem>
                        {channels.map((channel) => (
                          <SelectItem key={channel.id} value={channel.id}>
                            {channel.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">
                      Post this content to a specific channel
                    </p>
                  </div>

                  {formData.channel_id && (
                    <div className="border-t border-border/30 pt-4 space-y-3">
                      {location.state && (location.state as any).featured && (
                        <div className="mb-4 p-3 rounded-lg bg-primary/10 border border-primary/20">
                          <div className="flex items-center gap-2 text-primary">
                            <Star className="h-4 w-4" />
                            <p className="text-sm font-semibold">Uploading to Featured Section</p>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            This content will appear in your channel's Featured tab
                          </p>
                        </div>
                      )}
                      
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="featured-only"
                          checked={formData.featured_only}
                          onCheckedChange={(checked) => setFormData({
                            ...formData, 
                            featured_only: checked as boolean
                          })}
                        />
                        <Label htmlFor="featured-only" className="cursor-pointer">
                          Featured only (content only appears on featured page)
                        </Label>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="featured"
                          checked={formData.featured}
                          onCheckedChange={(checked) => setFormData({
                            ...formData, 
                            featured: checked as boolean
                          })}
                        />
                        <Label htmlFor="featured" className="cursor-pointer">
                          Feature this content on channel (also show on channel content & watch page)
                        </Label>
                      </div>
                      <p className="text-xs text-muted-foreground ml-6">
                        Featured content appears in the channel's Featured tab, perfect for highlighting special events or launches
                      </p>
                    </div>
                  )}

                  <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="w-full glass-card border-border/50">
                        <Calendar className="h-4 w-4 mr-2" />
                        Schedule for Later
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="glass-card">
                      <DialogHeader>
                        <DialogTitle>Schedule Video</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Publish Date</Label>
                          <Input type="date" />
                        </div>
                        <div>
                          <Label>Publish Time</Label>
                          <Input type="time" />
                        </div>
                        <Button className="w-full bg-gradient-orb">
                          Schedule Video
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>

              {/* Upload Button */}
              <div className="flex justify-end space-x-4">
                <Button variant="outline" className="glass-card border-border/50">
                  Save Draft
                </Button>
                <Button 
                  className="bg-gradient-orb" 
                  onClick={() => handleUpload('video')}
                  disabled={(!selectedFiles.video && !formData.videoUrl) || uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload Video'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Music Upload */}
        <TabsContent value="music" className="space-y-6 mt-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Music className="h-5 w-5 text-primary" />
                <span>Upload Music</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* File Upload */}
              <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center hover:border-primary transition-colors">
                {selectedFiles.music ? (
                  <div className="relative">
                    <div className="flex items-center justify-between bg-muted rounded-lg p-3 mb-4">
                      <span className="text-sm font-medium">{selectedFiles.music.name}</span>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => removeFile('music')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div 
                    className="cursor-pointer group"
                    onClick={() => document.getElementById('music-file-input')?.click()}
                  >
                    <Music className="h-12 w-12 mx-auto mb-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    <h3 className="text-lg font-semibold mb-2">Drop your music file here</h3>
                    <p className="text-muted-foreground mb-4">or click to browse files</p>
                    <Button className="bg-gradient-orb" type="button">
                      Choose File
                    </Button>
                    <input
                      id="music-file-input"
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleFileSelect('music', file);
                        }
                      }}
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Supported formats: MP3, WAV, FLAC • Max size: 200MB
                    </p>
                  </div>
                )}
              </div>

              {/* Thumbnail Upload for Music */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <ImageIcon className="h-5 w-5 text-accent" />
                    <span>Album Art / Thumbnail</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {thumbnailFile ? (
                    <div className="relative">
                      <AspectRatio ratio={16 / 9} className="mb-4">
                        <img 
                          src={thumbnailPreview} 
                          alt="Album art preview"
                          className="w-full h-full object-contain rounded-lg bg-muted" 
                        />
                      </AspectRatio>
                      <div className="flex items-center justify-between bg-muted rounded-lg p-3 mb-4">
                        <span className="text-sm font-medium">{thumbnailFile.name}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={removeThumbnail}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Upload album art */}
                      <div 
                        className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary transition-colors cursor-pointer group"
                        onClick={() => document.getElementById('music-thumbnail-file-input')?.click()}
                      >
                        <ImageIcon className="h-8 w-8 mx-auto mb-3 text-muted-foreground group-hover:text-primary transition-colors" />
                        <h4 className="text-lg font-medium mb-2">Upload Album Art</h4>
                        <p className="text-muted-foreground mb-3">Choose an existing image</p>
                        <Button variant="outline" type="button" className="glass-card">
                          Browse Files
                        </Button>
                        <input
                          id="music-thumbnail-file-input"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleThumbnailSelect(file);
                            }
                          }}
                        />
                        <p className="text-xs text-muted-foreground mt-2">
                          Any image format • Auto-converted to optimal album art
                        </p>
                      </div>

                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t border-border/30" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-card px-2 text-muted-foreground">Or</span>
                        </div>
                      </div>

                      {/* AI Generate album art */}
                      <div className="space-y-3">
                        <h4 className="text-lg font-medium flex items-center space-x-2">
                          <Wand2 className="h-5 w-5 text-secondary" />
                          <span>Generate with AI</span>
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          Describe your music and AI will create custom album art
                        </p>
                        <div className="flex space-x-2">
                          <Input
                            placeholder="Describe your album art (e.g., 'dreamy synthwave with neon city skyline')"
                            value={thumbnailPrompt}
                            onChange={(e) => setThumbnailPrompt(e.target.value)}
                            className="flex-1"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !generating) {
                                handleGenerateThumbnail();
                              }
                            }}
                          />
                          <Button 
                            onClick={handleGenerateThumbnail}
                            disabled={generating || !thumbnailPrompt.trim()}
                            className="bg-gradient-orb"
                          >
                            {generating ? 'Generating...' : 'Generate'}
                          </Button>
                        </div>
                      </div>

                      {/* AI Remix Track */}
                      <div className="space-y-3 mt-6">
                        <h4 className="text-lg font-medium flex items-center space-x-2">
                          <Zap className="h-5 w-5 text-accent" />
                          <span>Remix Your Track</span>
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          Upload your track and AI will create unique remixes in different styles
                        </p>
                        <div className="flex space-x-2">
                          <Input
                            placeholder="Describe remix style (e.g., 'jazz fusion', 'electronic dance', 'lo-fi chill')"
                            className="flex-1"
                          />
                          <Button 
                            disabled={!selectedFiles.music}
                            className="bg-gradient-to-r from-accent to-secondary"
                          >
                            <Zap className="h-4 w-4 mr-2" />
                            Remix Track
                          </Button>
                        </div>
                        {!selectedFiles.music && (
                          <p className="text-xs text-muted-foreground">
                            Upload an audio file first to enable AI remixing
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Music Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="music-title">Track Title</Label>
                    <Input 
                      id="music-title" 
                      placeholder="Enter track title"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                    />
                  </div>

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

                  <div>
                    <Label htmlFor="music-category">Categories (select multiple)</Label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 p-4 glass-card border border-border/50 rounded-lg max-h-48 overflow-y-auto">
                      {categories.map((category) => (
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
                    <Label htmlFor="music-tags">Tags</Label>
                    <Input 
                      id="music-tags" 
                      placeholder="Add tags separated by commas"
                      value={formData.tags}
                      onChange={(e) => setFormData({...formData, tags: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="music-description">Description</Label>
                    <Textarea 
                      id="music-description" 
                      placeholder="Tell us about your track..."
                      className="h-32"
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              {/* Album Selection */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <Music className="h-5 w-5 text-primary" />
                    <span>Album</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Select Album (Optional)</Label>
                    <Select value={selectedAlbumId || undefined} onValueChange={setSelectedAlbumId}>
                      <SelectTrigger className="glass-card border-border/50">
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
                  </div>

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
                      className="w-full glass-card border-border/50"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Set Album Thumbnail
                    </Button>
                  )}

                  <div className="border-t border-border/30 pt-4">
                    <Label>Or create new album</Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        placeholder="New album name"
                        value={newAlbumName}
                        onChange={(e) => setNewAlbumName(e.target.value)}
                      />
                      <Button
                        type="button"
                        onClick={handleCreateAlbum}
                        disabled={creatingAlbum || !newAlbumName.trim()}
                        className="bg-gradient-orb"
                      >
                        {creatingAlbum ? 'Creating...' : 'Create'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Music Options */}
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="music-ai-generated"
                      checked={formData.ai_generated}
                      onCheckedChange={(checked) => setFormData({...formData, ai_generated: checked as boolean})}
                    />
                    <Label htmlFor="music-ai-generated" className="cursor-pointer">
                      This content was AI generated
                    </Label>
                  </div>
                  
                  <Collapsible>
                    <CollapsibleTrigger className="flex items-center space-x-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
                      <ChevronDown className="h-4 w-4" />
                      <span>More Info</span>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                        We embrace the experimental creativity that comes with AI while recognising the importance of process and attribution. As the line between human-led and AI-generated content shifts, we ask you to mark work made predominantly through direct AI prompting. This helps foster trust, give audiences context, and support the evolving dialogue around how creativity is made.
                      </p>
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              </div>

              {/* Monetization */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <DollarSign className="h-5 w-5 text-accent" />
                    <span>Monetization</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Free Content</Label>
                      <p className="text-sm text-muted-foreground">Anyone can listen</p>
                    </div>
                    <Switch 
                      checked={formData.monetization === 'free'}
                      onCheckedChange={(checked) => checked && setFormData({...formData, monetization: 'free', price: '', subscriptionPrice: ''})}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Pay-per-stream</Label>
                      <p className="text-sm text-muted-foreground">Charge listeners to stream</p>
                    </div>
                    <Switch 
                      checked={formData.monetization === 'payperstream'}
                      onCheckedChange={(checked) => checked && setFormData({...formData, monetization: 'payperstream'})}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Subscription Required</Label>
                      <p className="text-sm text-muted-foreground">Only subscribers can listen</p>
                    </div>
                    <Switch 
                      checked={formData.monetization === 'subscription'}
                      onCheckedChange={(checked) => checked && setFormData({...formData, monetization: 'subscription'})}
                    />
                  </div>

                  {formData.monetization !== 'free' && (
                    <div className="grid grid-cols-1 gap-4 border-t border-border/30 pt-4">
                      {formData.monetization === 'payperstream' && (
                        <div>
                          <Label htmlFor="music-ppv-price">Pay-per-stream Price ($)</Label>
                          <Input 
                            id="music-ppv-price" 
                            type="number" 
                            placeholder="0.99" 
                            step="0.01"
                            value={formData.price}
                            onChange={(e) => setFormData({...formData, price: e.target.value})}
                          />
                        </div>
                      )}
                      {formData.monetization === 'subscription' && (
                        <div>
                          <Label htmlFor="music-sub-price">Monthly Subscription Price ($)</Label>
                          <Input 
                            id="music-sub-price" 
                            type="number" 
                            placeholder="4.99" 
                            step="0.01"
                            value={formData.subscriptionPrice || ''}
                            onChange={(e) => setFormData({...formData, subscriptionPrice: e.target.value})}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Upload Button */}
              <div className="flex justify-end space-x-4">
                <Button variant="outline" className="glass-card border-border/50">
                  Save Draft
                </Button>
                <Button 
                  className="bg-gradient-orb"
                  onClick={() => handleUpload('music')}
                  disabled={!selectedFiles.music || uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload Music'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Live Stream */}
        <TabsContent value="livestream" className="space-y-6 mt-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Radio className="h-5 w-5 text-accent" />
                <span>Live Stream Setup</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Stream Configuration */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="stream-title">Stream Title</Label>
                    <Input 
                      id="stream-title" 
                      placeholder="What's your stream about?"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                    />
                  </div>
                  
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

                  <div>
                    <Label htmlFor="stream-category">Categories (select multiple)</Label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 p-4 glass-card border border-border/50 rounded-lg max-h-48 overflow-y-auto">
                      {categories.map((category) => (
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
                    <Label htmlFor="stream-description">Description</Label>
                    <Textarea 
                      id="stream-description" 
                      placeholder="Describe your stream content..."
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      className="min-h-[100px]"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="stream-tags">Tags</Label>
                    <Input 
                      id="stream-tags" 
                      placeholder="gaming, music, art (comma separated)"
                      value={formData.tags}
                      onChange={(e) => setFormData({...formData, tags: e.target.value})}
                    />
                  </div>

                  <div>
                    <Label htmlFor="stream-visibility">Visibility</Label>
                    <Select value={formData.visibility} onValueChange={(value) => setFormData({...formData, visibility: value})}>
                      <SelectTrigger className="glass-card border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">
                          <div className="flex items-center space-x-2">
                            <Eye className="h-4 w-4" />
                            <span>Public</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="followers">
                          <div className="flex items-center space-x-2">
                            <Users className="h-4 w-4" />
                            <span>Followers Only</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="connections">
                          <div className="flex items-center space-x-2">
                            <Lock className="h-4 w-4" />
                            <span>Connections Only</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                   {/* Monetization Settings */}
                  <Card className="glass-card">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center space-x-2">
                        <DollarSign className="h-4 w-4" />
                        <span>Monetization</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="subscription-required" className="text-sm">Subscription Required</Label>
                        <Switch
                          id="subscription-required"
                          checked={formData.monetization === 'subscription'}
                          onCheckedChange={(checked) => 
                            setFormData({...formData, monetization: checked ? 'subscription' : 'free'})
                          }
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <Label htmlFor="pay-per-view" className="text-sm">Pay-per-view</Label>
                        <Switch
                          id="pay-per-view"
                          checked={formData.monetization === 'payperstream'}
                          onCheckedChange={(checked) => 
                            setFormData({...formData, monetization: checked ? 'payperstream' : 'free'})
                          }
                        />
                      </div>

                      {formData.monetization === 'payperstream' && (
                        <div>
                          <Label htmlFor="stream-price">Price ($)</Label>
                          <Input 
                            id="stream-price" 
                            type="number" 
                            step="0.01"
                            placeholder="9.99"
                            value={formData.price}
                            onChange={(e) => setFormData({...formData, price: e.target.value})}
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Stream Action */}
              <div className="text-center py-8 border-t border-border/30">
                <div className="space-y-4">
                  <div className="flex items-center justify-center space-x-2 text-muted-foreground mb-4">
                    <Radio className="h-5 w-5" />
                    <span>Ready to go live?</span>
                  </div>
                  
                  <Button 
                    className="bg-gradient-orb text-white px-8 py-3 text-lg"
                    onClick={() => setIsLiveStreamDialogOpen(true)}
                    disabled={!formData.title.trim()}
                  >
                    <Zap className="h-5 w-5 mr-2" />
                    Start Live Stream
                  </Button>
                  
                  <p className="text-xs text-muted-foreground">
                    Camera and microphone permissions required • Stream will be saved as a video post
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Live Stream Dialog */}
          <Dialog open={isLiveStreamDialogOpen} onOpenChange={setIsLiveStreamDialogOpen}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto glass-card">
              <DialogHeader>
                <DialogTitle>Live Stream</DialogTitle>
              </DialogHeader>
              <LiveStreamSetup
                title={formData.title}
                description={formData.description}
                category={formData.categories.join(', ')}
                tags={formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag)}
                visibility={formData.visibility}
                subscriptionRequired={formData.monetization === 'subscription'}
                payPerView={formData.monetization === 'payperstream'}
                price={parseFloat(formData.price || '0')}
                bannerUrl={thumbnailPreview}
                channelId={formData.channel_id || undefined}
                onClose={() => setIsLiveStreamDialogOpen(false)}
                onStreamStarted={(streamId) => {
                  setIsLiveStreamDialogOpen(false);
                  if (formData.channel_id) {
                    navigate(`/channel/${formData.channel_id}`, { state: { tab: 'featured' } });
                  }
                }}
              />
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>

      {/* Return to Channel Button */}
      {uploadSuccess && uploadedChannelId && (
        <Card className="glass-card mt-6">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center space-x-2 text-primary">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Upload Complete!</h3>
                <p className="text-muted-foreground mb-4">Your content has been successfully uploaded to the featured page.</p>
              </div>
              <Button 
                onClick={() => navigate(`/channel/${uploadedChannelId}`, { state: { tab: 'featured' } })}
                className="bg-gradient-orb"
                size="lg"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Return to Channel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Album Thumbnail Dialog */}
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
    </div>
  );
}