import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CreateAlbumDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
  channelId?: string;
  onAlbumCreated: () => void;
}

export default function CreateAlbumDialog({
  open,
  onOpenChange,
  userId,
  channelId,
  onAlbumCreated,
}: CreateAlbumDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) {
      toast.error("Please enter an album title");
      return;
    }

    setCreating(true);

    // Get current user if userId not provided
    let albumUserId = userId;
    if (!albumUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in to create an album");
        setCreating(false);
        return;
      }
      albumUserId = user.id;
    }

    const { error } = await supabase.from("albums").insert({
      title: title.trim(),
      description: description.trim() || null,
      user_id: albumUserId,
      channel_id: channelId || null,
    });

    if (error) {
      console.error("Error creating album:", error);
      toast.error("Failed to create album");
    } else {
      toast.success("Album created successfully");
      setTitle("");
      setDescription("");
      onAlbumCreated();
      onOpenChange(false);
    }

    setCreating(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Album</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="title">Album Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter album title"
            />
          </div>
          <div>
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter album description"
              rows={3}
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? "Creating..." : "Create Album"}
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
