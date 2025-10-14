import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import ImageCropper from "@/components/ImageCropper";

interface CreateChannelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChannelCreated?: () => void;
}

export function CreateChannelDialog({ open, onOpenChange, onChannelCreated }: CreateChannelDialogProps) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [groupName, setGroupName] = useState("");
  const [customGroupName, setCustomGroupName] = useState("");
  const [existingGroups, setExistingGroups] = useState<string[]>([]);
  const [groupPopoverOpen, setGroupPopoverOpen] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string>("");
  const [isBannerCropperOpen, setIsBannerCropperOpen] = useState(false);
  const [isAvatarCropperOpen, setIsAvatarCropperOpen] = useState(false);
  const [imageToEdit, setImageToEdit] = useState<string>("");
  const [pendingBannerFile, setPendingBannerFile] = useState<File | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    if (open) {
      loadExistingGroups();
    }
  }, [open]);

  const loadExistingGroups = async () => {
    const { data, error } = await supabase
      .from("channels")
      .select("group_name")
      .order("group_name", { ascending: true });

    if (error) {
      console.error("Error loading groups:", error);
      return;
    }

    // Get unique group names
    const uniqueGroups = [...new Set(data?.map(ch => ch.group_name) || [])];
    setExistingGroups(uniqueGroups);
  };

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
    
    const finalGroupName = customGroupName || groupName || "";
    
    if (!name) {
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
          group_name: finalGroupName,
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
      setCustomGroupName("");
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
            <Label htmlFor="group">Channel Group</Label>
            <Popover open={groupPopoverOpen} onOpenChange={setGroupPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={groupPopoverOpen}
                  className="w-full justify-between"
                >
                  {customGroupName || groupName || (!groupName && !customGroupName ? "No Group" : "Select or create a group...")}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0">
                <Command>
                  <CommandInput 
                    placeholder="Search or type new group..." 
                    value={customGroupName}
                    onValueChange={setCustomGroupName}
                  />
                  <CommandEmpty>
                    Press Enter to create "{customGroupName}"
                  </CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      key="no-group"
                      value="no-group"
                      onSelect={() => {
                        setGroupName("");
                        setCustomGroupName("");
                        setGroupPopoverOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          !groupName && !customGroupName ? "opacity-100" : "opacity-0"
                        )}
                      />
                      No Group
                    </CommandItem>
                    {existingGroups.map((group) => (
                      <CommandItem
                        key={group}
                        value={group}
                        onSelect={(currentValue) => {
                          setGroupName(currentValue);
                          setCustomGroupName("");
                          setGroupPopoverOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            groupName === group ? "opacity-100" : "opacity-0"
                          )}
                        />
                        {group}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </Command>
              </PopoverContent>
            </Popover>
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

          <Button type="submit" disabled={loading || !name} className="w-full">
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

      {/* Banner Cropper Dialog */}
      <ImageCropper
        open={isBannerCropperOpen}
        onOpenChange={setIsBannerCropperOpen}
        imageUrl={imageToEdit}
        aspectRatio={3}
        onCropComplete={handleBannerCropComplete}
      />

      {/* Avatar Cropper Dialog */}
      <ImageCropper
        open={isAvatarCropperOpen}
        onOpenChange={setIsAvatarCropperOpen}
        imageUrl={imageToEdit}
        aspectRatio={1}
        onCropComplete={handleAvatarCropComplete}
      />
    </Dialog>
  );
}
