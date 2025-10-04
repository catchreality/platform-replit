import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface EditGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupName: string;
  existingGroup?: {
    id: string;
    name: string;
    description: string | null;
    avatar_url: string | null;
    banner_url: string | null;
    user_id: string;
  } | null;
  onGroupUpdated: () => void;
}

const EditGroupDialog = ({
  open,
  onOpenChange,
  groupName,
  existingGroup,
  onGroupUpdated,
}: EditGroupDialogProps) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (open) {
      setName(existingGroup?.name || groupName);
      setDescription(existingGroup?.description || "");
      setAvatarFile(null);
      setBannerFile(null);
    }
  }, [open, existingGroup, groupName]);

  const uploadFile = async (file: File, bucket: string) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError, data } = await supabase.storage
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

    setUploading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in");
        return;
      }

      let avatarUrl = existingGroup?.avatar_url || null;
      let bannerUrl = existingGroup?.banner_url || null;

      if (avatarFile) {
        avatarUrl = await uploadFile(avatarFile, "avatars");
      }

      if (bannerFile) {
        bannerUrl = await uploadFile(bannerFile, "banners");
      }

      if (existingGroup) {
        // Update existing group
        const { error } = await supabase
          .from("channel_groups")
          .update({
            name: name.trim(),
            description: description.trim() || null,
            avatar_url: avatarUrl,
            banner_url: bannerUrl,
          })
          .eq("id", existingGroup.id);

        if (error) throw error;

        // If name changed, update all channels in this group
        if (name !== existingGroup.name) {
          const { error: channelsError } = await supabase
            .from("channels")
            .update({ group_name: name.trim() })
            .eq("group_name", existingGroup.name);

          if (channelsError) throw channelsError;
        }

        toast.success("Group updated successfully");
      } else {
        // Create new group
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

        // Update all channels with this group name to use the new group
        const { error: channelsError } = await supabase
          .from("channels")
          .update({ group_name: name.trim() })
          .eq("group_name", groupName);

        if (channelsError) throw channelsError;

        toast.success("Group created successfully");
      }

      onGroupUpdated();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error saving group:", error);
      toast.error(error.message || "Failed to save group");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {existingGroup ? "Edit Group" : "Create Group"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Group Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter group name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter group description"
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="avatar">Avatar Image</Label>
            <Input
              id="avatar"
              type="file"
              accept="image/*"
              onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
            />
            {existingGroup?.avatar_url && !avatarFile && (
              <p className="text-sm text-muted-foreground">
                Current avatar will be kept if no new file is selected
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="banner">Banner Image</Label>
            <Input
              id="banner"
              type="file"
              accept="image/*"
              onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
            />
            {existingGroup?.banner_url && !bannerFile && (
              <p className="text-sm text-muted-foreground">
                Current banner will be kept if no new file is selected
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={uploading}>
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Group"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditGroupDialog;
