import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface CreateChannelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChannelCreated?: () => void;
}

const channelGroups = [
  "Entertainment",
  "Education",
  "Music",
  "Gaming",
  "News",
  "Sports",
  "Technology",
  "Lifestyle",
  "Documentary",
  "Other"
];

export function CreateChannelDialog({ open, onOpenChange, onChannelCreated }: CreateChannelDialogProps) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [groupName, setGroupName] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string>("");

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadFile = async (file: File, bucket: string, userId: string): Promise<string | null> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${bucket}-${Date.now()}.${fileExt}`;
    const filePath = `${userId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return null;
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name || !groupName) {
      toast.error("Please fill in the required fields");
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error("You must be logged in to create a channel");
        return;
      }

      let avatarUrl = null;
      let bannerUrl = null;

      if (avatarFile) {
        avatarUrl = await uploadFile(avatarFile, "avatars", user.id);
      }

      if (bannerFile) {
        bannerUrl = await uploadFile(bannerFile, "banners", user.id);
      }

      const { error } = await supabase
        .from("channels")
        .insert({
          user_id: user.id,
          name,
          description,
          group_name: groupName,
          avatar_url: avatarUrl,
          banner_url: bannerUrl,
        });

      if (error) {
        if (error.code === '23505') {
          toast.error("You already have a channel with this name");
        } else {
          toast.error("Failed to create channel");
        }
        console.error("Error creating channel:", error);
        return;
      }

      toast.success("Channel created successfully!");
      setName("");
      setDescription("");
      setGroupName("");
      setAvatarFile(null);
      setAvatarPreview("");
      setBannerFile(null);
      setBannerPreview("");
      onOpenChange(false);
      onChannelCreated?.();
    } catch (error) {
      console.error("Error:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Channel</DialogTitle>
          <DialogDescription>
            Create a channel to organize your content from the create page.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {bannerPreview && (
            <div className="relative w-full h-32 rounded-lg overflow-hidden">
              <img src={bannerPreview} alt="Banner preview" className="w-full h-full object-cover" />
            </div>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="banner">Channel Banner</Label>
            <Input
              id="banner"
              type="file"
              accept="image/*"
              onChange={handleBannerUpload}
            />
          </div>

          <div className="flex items-center gap-4">
            {avatarPreview && (
              <img src={avatarPreview} alt="Avatar preview" className="w-20 h-20 rounded-full object-cover" />
            )}
            <div className="flex-1 space-y-2">
              <Label htmlFor="avatar">Channel Avatar</Label>
              <Input
                id="avatar"
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Channel Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter channel name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="group">Channel Group *</Label>
            <Select value={groupName} onValueChange={setGroupName} required>
              <SelectTrigger>
                <SelectValue placeholder="Select a group" />
              </SelectTrigger>
              <SelectContent>
                {channelGroups.map((group) => (
                  <SelectItem key={group} value={group}>
                    {group}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your channel..."
              rows={3}
            />
          </div>

          <Button type="submit" disabled={loading || !name || !groupName} className="w-full">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Channel...
              </>
            ) : (
              "Create Channel"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
