import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AlbumThumbnailDialog from "./AlbumThumbnailDialog";
import { ImageIcon } from "lucide-react";

interface EditAlbumDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  albumId: string;
  albumTitle: string;
  albumDescription: string | null;
  onAlbumUpdated: () => void;
}

export default function EditAlbumDialog({
  open,
  onOpenChange,
  albumId,
  albumTitle,
  albumDescription,
  onAlbumUpdated,
}: EditAlbumDialogProps) {
  const [title, setTitle] = useState(albumTitle);
  const [description, setDescription] = useState(albumDescription || "");
  const [updating, setUpdating] = useState(false);
  const [thumbnailDialogOpen, setThumbnailDialogOpen] = useState(false);

  useEffect(() => {
    setTitle(albumTitle);
    setDescription(albumDescription || "");
  }, [albumTitle, albumDescription]);

  const handleUpdate = async () => {
    if (!title.trim()) {
      toast.error("Please enter an album title");
      return;
    }

    setUpdating(true);

    const { error } = await supabase
      .from("albums")
      .update({
        title: title.trim(),
        description: description.trim() || null,
      })
      .eq("id", albumId);

    setUpdating(false);

    if (error) {
      console.error("Error updating album:", error);
      toast.error("Failed to update album");
      return;
    }

    toast.success("Album updated successfully");
    onAlbumUpdated();
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md glass-card">
          <DialogHeader>
            <DialogTitle>Edit Album</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Album Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter album title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter album description"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Album Thumbnail</Label>
              <Button
                type="button"
                variant="outline"
                onClick={() => setThumbnailDialogOpen(true)}
                className="w-full glass-card border-border/50"
              >
                <ImageIcon className="h-4 w-4 mr-2" />
                Upload/Generate Album Thumbnail
              </Button>
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={updating}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdate} disabled={updating} className="bg-gradient-orb">
                {updating ? "Updating..." : "Update Album"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlbumThumbnailDialog
        open={thumbnailDialogOpen}
        onOpenChange={setThumbnailDialogOpen}
        albumId={albumId}
        albumTitle={title}
        onThumbnailUpdated={() => {
          setThumbnailDialogOpen(false);
          onAlbumUpdated();
        }}
      />
    </>
  );
}
