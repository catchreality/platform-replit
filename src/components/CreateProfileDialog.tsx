import { useState, useEffect } from 'react';
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import BannerUploadSection from '@/components/BannerUploadSection';
import AvatarUploadSection from '@/components/AvatarUploadSection';
import ImageCropper from '@/components/ImageCropper';

interface CreateProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProfileCreated: (profile: any) => void;
}

export default function CreateProfileDialog({ open, onOpenChange, onProfileCreated }: CreateProfileDialogProps) {
  const [loading, setLoading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    handle: '',
    displayName: '',
    bio: '',
    websiteUrl: '',
    location: ''
  });

  // Load user metadata to pre-fill handle and displayName
  useEffect(() => {
    const loadUserMetadata = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata) {
        setFormData(prev => ({
          ...prev,
          handle: user.user_metadata.handle || '',
          displayName: user.user_metadata.full_name || ''
        }));
      }
    };
    
    if (open) {
      loadUserMetadata();
    }
  }, [open]);

  const handleAvatarUpload = async (file: File) => {
    if (!file) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    const url = await uploadFile(file, 'avatars', `${user.id}/avatar-${Date.now()}.jpg`);
    setAvatarUrl(url);
  };

  const handleAvatarGenerated = async (blob: Blob) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    const file = new File([blob], `avatar-ai-${Date.now()}.jpg`, { type: 'image/jpeg' });
    const url = await uploadFile(file, 'avatars', `${user.id}/avatar-ai-${Date.now()}.jpg`);
    setAvatarUrl(url);
  };

  const handleBannerUpload = async (file: File) => {
    if (!file) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    const url = await uploadFile(file, 'banners', `${user.id}/banner-${Date.now()}.jpg`);
    setBannerUrl(url);
  };

  const handleBannerGenerated = async (blob: Blob) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    const file = new File([blob], `banner-ai-${Date.now()}.jpg`, { type: 'image/jpeg' });
    const url = await uploadFile(file, 'banners', `${user.id}/banner-ai-${Date.now()}.jpg`);
    setBannerUrl(url);
  };

  const uploadFile = async (file: File, bucket: string, path: string) => {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: true });
    
    if (error) throw error;
    
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);
    
    return urlData.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Get the current authenticated user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('You must be logged in to create a profile');
      }
      
      const userId = user.id;

      // Create profile data
      const profileData = {
        user_id: userId,
        handle: formData.handle,
        display_name: formData.displayName,
        bio: formData.bio,
        website_url: formData.websiteUrl,
        location: formData.location,
        avatar_url: avatarUrl,
        banner_url: bannerUrl
      };

      // Insert profile
      const { data, error } = await supabase
        .from('profiles')
        .insert(profileData)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Profile created successfully!",
        description: "Your Digital Self profile is now active."
      });

      onProfileCreated(data);
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error creating profile",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl text-gradient text-center">Create Your Digital Self</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Banner Upload */}
          <BannerUploadSection
            currentBannerUrl={bannerUrl || undefined}
            onBannerUpload={handleBannerUpload}
            onBannerGenerated={handleBannerGenerated}
            className="h-32"
          />

          {/* Avatar Upload */}
          <div className="flex items-center space-x-4 -mt-16 relative z-10">
            <AvatarUploadSection
              currentAvatarUrl={avatarUrl || undefined}
              onAvatarUpload={handleAvatarUpload}
              onAvatarGenerated={handleAvatarGenerated}
              size="md"
            />
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="handle">Handle *</Label>
              <Input
                id="handle"
                placeholder="@yourhandle"
                value={formData.handle}
                onChange={(e) => setFormData({...formData, handle: e.target.value})}
                required
              />
            </div>
            <div>
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                placeholder="Your Display Name"
                value={formData.displayName}
                onChange={(e) => setFormData({...formData, displayName: e.target.value})}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              placeholder="Tell us about yourself..."
              value={formData.bio}
              onChange={(e) => setFormData({...formData, bio: e.target.value})}
              className="h-24"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="websiteUrl">Website</Label>
              <Input
                id="websiteUrl"
                placeholder="https://yourwebsite.com"
                value={formData.websiteUrl}
                onChange={(e) => setFormData({...formData, websiteUrl: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                placeholder="Your location"
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
              />
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full bg-gradient-orb" 
            disabled={loading || !formData.handle}
          >
            {loading ? 'Creating Profile...' : 'Create Profile'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}