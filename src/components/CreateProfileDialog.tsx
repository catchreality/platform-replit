import { useState } from 'react';
import { Camera, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import logo from '@/assets/new-logo.png';

interface CreateProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProfileCreated: (profile: any) => void;
}

export default function CreateProfileDialog({ open, onOpenChange, onProfileCreated }: CreateProfileDialogProps) {
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);
  const [previewBanner, setPreviewBanner] = useState<string | null>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    handle: '',
    displayName: '',
    bio: '',
    websiteUrl: '',
    location: ''
  });

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setPreviewAvatar(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBannerFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setPreviewBanner(e.target?.result as string);
      reader.readAsDataURL(file);
    }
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

      let avatarUrl = null;
      let bannerUrl = null;

      // Upload avatar if selected
      if (avatarFile) {
        const avatarPath = `${userId}/avatar-${Date.now()}.${avatarFile.name.split('.').pop()}`;
        avatarUrl = await uploadFile(avatarFile, 'avatars', avatarPath);
      }

      // Upload banner if selected
      if (bannerFile) {
        const bannerPath = `${userId}/banner-${Date.now()}.${bannerFile.name.split('.').pop()}`;
        bannerUrl = await uploadFile(bannerFile, 'banners', bannerPath);
      }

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
          <div className="flex items-center justify-center mb-4">
            <img src={logo} alt="Digital Self" className="h-12 w-auto" />
          </div>
          <DialogTitle className="text-2xl text-gradient text-center">Create Your Digital Self</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Banner Upload */}
          <div className="relative h-32 rounded-xl overflow-hidden bg-gradient-orb">
            {previewBanner ? (
              <img src={previewBanner} alt="Banner preview" className="w-full h-full object-cover" />
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <Camera className="h-8 w-8 mx-auto mb-2 text-white/80" />
                  <p className="text-white/80 text-sm">Add banner image</p>
                </div>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleBannerUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          {/* Avatar Upload */}
          <div className="flex items-center space-x-4 -mt-16 relative z-10">
            <div className="relative">
              <Avatar className="h-24 w-24 border-4 border-background">
                <AvatarImage src={previewAvatar || undefined} />
                <AvatarFallback className="text-lg bg-primary text-primary-foreground">
                  <Camera className="h-8 w-8" />
                </AvatarFallback>
              </Avatar>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Button
                type="button"
                size="icon"
                className="absolute bottom-0 right-0 h-8 w-8 bg-primary hover:bg-primary/90"
                onClick={() => {
                  const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
                  fileInput?.click();
                }}
              >
                <Upload className="h-4 w-4" />
              </Button>
            </div>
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