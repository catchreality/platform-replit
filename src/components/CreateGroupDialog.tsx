import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Upload, X, Sparkles } from "lucide-react";
import ImageCropper from "@/components/ImageCropper";

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGroupCreated: () => void;
}

export function CreateGroupDialog({ open, onOpenChange, onGroupCreated }: CreateGroupDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string>("");
  const [creating, setCreating] = useState(false);
  const [isAvatarCropperOpen, setIsAvatarCropperOpen] = useState(false);
  const [isBannerCropperOpen, setIsBannerCropperOpen] = useState(false);
  const [imageToEdit, setImageToEdit] = useState<string>("");
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [pendingBannerFile, setPendingBannerFile] = useState<File | null>(null);
  const [aiAvatarPrompt, setAiAvatarPrompt] = useState("");
  const [aiBannerPrompt, setAiBannerPrompt] = useState("");
  const [generatingAvatar, setGeneratingAvatar] = useState(false);
  const [generatingBanner, setGeneratingBanner] = useState(false);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToEdit(reader.result as string);
        setIsAvatarCropperOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarCropComplete = (croppedBlob: Blob) => {
    const file = new File([croppedBlob], pendingAvatarFile?.name || 'avatar.jpg', {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    setPendingAvatarFile(null);
    setImageToEdit('');
  };

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToEdit(reader.result as string);
        setIsBannerCropperOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBannerCropComplete = (croppedBlob: Blob) => {
    const file = new File([croppedBlob], pendingBannerFile?.name || 'banner.jpg', {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
    setBannerFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setBannerPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    setPendingBannerFile(null);
    setImageToEdit('');
  };

  const handleGenerateAIAvatar = async () => {
    if (!aiAvatarPrompt.trim()) {
      toast.error("Please enter a prompt for the avatar");
      return;
    }

    setGeneratingAvatar(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-group-image', {
        body: { prompt: aiAvatarPrompt, type: 'avatar' }
      });

      if (error) throw error;

      // Convert base64 to blob
      const base64Data = data.image.split(',')[1];
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/png' });
      const file = new File([blob], `ai-avatar-${Date.now()}.png`, { type: 'image/png' });

      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      
      toast.success("AI avatar generated successfully!");
      setAiAvatarPrompt("");
    } catch (error) {
      console.error('Error generating AI avatar:', error);
      toast.error("Failed to generate AI avatar");
    } finally {
      setGeneratingAvatar(false);
    }
  };

  const handleGenerateAIBanner = async () => {
    if (!aiBannerPrompt.trim()) {
      toast.error("Please enter a prompt for the banner");
      return;
    }

    setGeneratingBanner(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-group-image', {
        body: { prompt: aiBannerPrompt, type: 'banner' }
      });

      if (error) throw error;

      // Convert base64 to blob
      const base64Data = data.image.split(',')[1];
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/png' });
      const file = new File([blob], `ai-banner-${Date.now()}.png`, { type: 'image/png' });

      setBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      
      toast.success("AI banner generated successfully!");
      setAiBannerPrompt("");
    } catch (error) {
      console.error('Error generating AI banner:', error);
      toast.error("Failed to generate AI banner");
    } finally {
      setGeneratingBanner(false);
    }
  };

  const uploadFile = async (file: File, bucket: string) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast.error("Please enter a group name");
      return;
    }

    setCreating(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in");
        return;
      }

      let avatarUrl = null;
      let bannerUrl = null;

      if (avatarFile) {
        avatarUrl = await uploadFile(avatarFile, "avatars");
      }

      if (bannerFile) {
        bannerUrl = await uploadFile(bannerFile, "banners");
      }

      const { error } = await supabase
        .from("channel_groups")
        .insert({
          name: name.trim(),
          description: description.trim() || null,
          avatar_url: avatarUrl,
          banner_url: bannerUrl,
          user_id: user.id,
        });

      if (error) throw error;

      toast.success("Group created successfully");
      
      // Reset form
      setName("");
      setDescription("");
      setAvatarFile(null);
      setAvatarPreview("");
      setBannerFile(null);
      setBannerPreview("");
      
      onGroupCreated();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error creating group:", error);
      toast.error(error.message || "Failed to create group");
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="glass-card max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl text-gradient">Create Channel Group</DialogTitle>
            <DialogDescription>
              Create a new group to organize your channels
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="name">Group Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter group name"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe this group..."
                className="h-24"
              />
            </div>

            <div>
              <Label>Group Avatar</Label>
              <div className="mt-2 flex items-center gap-4">
                {avatarPreview ? (
                  <div className="relative">
                    <img
                      src={avatarPreview}
                      alt="Avatar preview"
                      className="h-20 w-20 rounded-full object-cover"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                      onClick={() => {
                        setAvatarFile(null);
                        setAvatarPreview("");
                      }}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="h-20 w-20 rounded-full border-2 border-dashed border-border flex items-center justify-center">
                    <Upload className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById("avatar-upload")?.click()}
                >
                  {avatarPreview ? "Change Avatar" : "Upload Avatar"}
                </Button>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
              
              {/* AI Avatar Generation */}
              <div className="mt-3 p-3 glass-card border border-border/50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <Label className="text-sm">Generate with AI</Label>
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Describe the avatar you want..."
                    value={aiAvatarPrompt}
                    onChange={(e) => setAiAvatarPrompt(e.target.value)}
                    disabled={generatingAvatar}
                  />
                  <Button
                    type="button"
                    onClick={handleGenerateAIAvatar}
                    disabled={generatingAvatar || !aiAvatarPrompt.trim()}
                  >
                    {generatingAvatar && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {generatingAvatar ? 'Generating...' : 'Generate'}
                  </Button>
                </div>
              </div>
            </div>

            <div>
              <Label>Group Banner</Label>
              <div className="mt-2">
                {bannerPreview ? (
                  <div className="relative">
                    <img
                      src={bannerPreview}
                      alt="Banner preview"
                      className="w-full h-32 rounded-lg object-cover"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="absolute top-2 right-2 h-6 w-6"
                      onClick={() => {
                        setBannerFile(null);
                        setBannerPreview("");
                      }}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="w-full h-32 rounded-lg border-2 border-dashed border-border flex items-center justify-center">
                    <Upload className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2"
                  onClick={() => document.getElementById("banner-upload")?.click()}
                >
                  {bannerPreview ? "Change Banner" : "Upload Banner"}
                </Button>
                <input
                  id="banner-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="hidden"
                />
              </div>
              
              {/* AI Banner Generation */}
              <div className="mt-3 p-3 glass-card border border-border/50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <Label className="text-sm">Generate with AI</Label>
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Describe the banner you want..."
                    value={aiBannerPrompt}
                    onChange={(e) => setAiBannerPrompt(e.target.value)}
                    disabled={generatingBanner}
                  />
                  <Button
                    type="button"
                    onClick={handleGenerateAIBanner}
                    disabled={generatingBanner || !aiBannerPrompt.trim()}
                  >
                    {generatingBanner && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {generatingBanner ? 'Generating...' : 'Generate'}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Group
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ImageCropper
        open={isAvatarCropperOpen}
        onOpenChange={setIsAvatarCropperOpen}
        imageUrl={imageToEdit}
        onCropComplete={handleAvatarCropComplete}
        aspectRatio={1}
      />

      <ImageCropper
        open={isBannerCropperOpen}
        onOpenChange={setIsBannerCropperOpen}
        imageUrl={imageToEdit}
        onCropComplete={handleBannerCropComplete}
        aspectRatio={21 / 9}
      />
    </>
  );
}
