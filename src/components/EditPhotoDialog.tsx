import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Crop, X, User, Hash } from "lucide-react";
import ImageCropper from "./ImageCropper";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useImageProcessor } from "@/hooks/useImageProcessor";

interface Photo {
  id: string;
  photo_url: string;
  caption: string | null;
  tagged_user_ids: string[] | null;
  tagged_channel_ids: string[] | null;
}

interface EditPhotoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  photo: Photo;
  onPhotoUpdated: () => void;
}

type FilterType = "none" | "grayscale" | "sepia" | "saturate" | "contrast" | "brightness";

export default function EditPhotoDialog({
  open,
  onOpenChange,
  photo,
  onPhotoUpdated,
}: EditPhotoDialogProps) {
  const [previewUrl, setPreviewUrl] = useState<string>(photo.photo_url);
  const [originalUrl] = useState<string>(photo.photo_url);
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);
  const [caption, setCaption] = useState(photo.caption || "");
  const [filter, setFilter] = useState<FilterType>("none");
  const [filterValue, setFilterValue] = useState(100);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>(photo.tagged_user_ids || []);
  const [taggedChannelIds, setTaggedChannelIds] = useState<string[]>(photo.tagged_channel_ids || []);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [channelSearchQuery, setChannelSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [channelResults, setChannelResults] = useState<any[]>([]);
  const [hasImageChanges, setHasImageChanges] = useState(false);
  const { uploadFile, uploading } = useFileUpload();
  const { createThumbnailFromBlob } = useImageProcessor();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setPreviewUrl(photo.photo_url);
    setCaption(photo.caption || "");
    setTaggedUserIds(photo.tagged_user_ids || []);
    setTaggedChannelIds(photo.tagged_channel_ids || []);
    setFilter("none");
    setFilterValue(100);
    setCroppedBlob(null);
    setHasImageChanges(false);
  }, [photo, open]);

  const handleCropComplete = (blob: Blob) => {
    setCroppedBlob(blob);
    setPreviewUrl(URL.createObjectURL(blob));
    setHasImageChanges(true);
  };

  const getFilterStyle = () => {
    switch (filter) {
      case "grayscale":
        return `grayscale(${filterValue}%)`;
      case "sepia":
        return `sepia(${filterValue}%)`;
      case "saturate":
        return `saturate(${filterValue}%)`;
      case "contrast":
        return `contrast(${filterValue}%)`;
      case "brightness":
        return `brightness(${filterValue}%)`;
      default:
        return "none";
    }
  };

  const handleFilterChange = (newFilter: FilterType) => {
    setFilter(newFilter);
    if (newFilter !== "none") {
      setHasImageChanges(true);
    }
  };

  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    const { data } = await supabase
      .from("profiles")
      .select("user_id, display_name, handle, avatar_url")
      .or(`display_name.ilike.%${query}%,handle.ilike.%${query}%`)
      .limit(5);

    setSearchResults(data || []);
  };

  const searchChannels = async (query: string) => {
    if (!query.trim()) {
      setChannelResults([]);
      return;
    }

    const { data } = await supabase
      .from("channels")
      .select("id, name, avatar_url")
      .ilike("name", `%${query}%`)
      .limit(5);

    setChannelResults(data || []);
  };

  const handleUpdate = async () => {
    try {
      let photoUrl = photo.photo_url;

      // Upload new image if there are visual changes
      if (hasImageChanges) {
        let finalBlob: Blob;

        if (filter !== "none") {
          // Apply filter
          const canvas = canvasRef.current;
          if (!canvas) throw new Error("Canvas not available");

          const ctx = canvas.getContext("2d");
          const img = new Image();
          img.crossOrigin = "anonymous";

          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = croppedBlob ? URL.createObjectURL(croppedBlob) : previewUrl;
          });

          canvas.width = img.width;
          canvas.height = img.height;

          if (ctx) {
            ctx.filter = getFilterStyle();
            ctx.drawImage(img, 0, 0);

            finalBlob = await new Promise((resolve) => {
              canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.9);
            });
          } else {
            finalBlob = croppedBlob || await fetch(previewUrl).then(r => r.blob());
          }
        } else {
          finalBlob = croppedBlob || await fetch(previewUrl).then(r => r.blob());
        }

        // Convert to File and upload
        const fileToUpload = await createThumbnailFromBlob(finalBlob);
        const result = await uploadFile(fileToUpload, {
          bucket: "posts-media",
          folder: "albums",
          allowedTypes: ["image"],
          maxSize: 10,
        });

        photoUrl = result.url;
      }

      const { error } = await supabase
        .from("photos")
        .update({
          photo_url: photoUrl,
          caption: caption.trim() || null,
          tagged_user_ids: taggedUserIds,
          tagged_channel_ids: taggedChannelIds,
        })
        .eq("id", photo.id);

      if (error) throw error;

      toast.success("Photo updated successfully");
      onPhotoUpdated();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating photo:", error);
      toast.error("Failed to update photo");
    }
  };

  const handleClose = () => {
    setPreviewUrl(photo.photo_url);
    setCaption(photo.caption || "");
    setFilter("none");
    setFilterValue(100);
    setCroppedBlob(null);
    setHasImageChanges(false);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Photo</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCropperOpen(true)}
                >
                  <Crop className="h-4 w-4 mr-2" />
                  Crop Photo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPreviewUrl(originalUrl);
                    setCroppedBlob(null);
                    setFilter("none");
                    setFilterValue(100);
                    setHasImageChanges(false);
                  }}
                >
                  Reset Changes
                </Button>
              </div>

              <div className="relative w-full aspect-square bg-muted rounded-lg overflow-hidden">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full h-full object-contain"
                  style={{ filter: getFilterStyle() }}
                />
              </div>
            </div>

            <div>
              <Label>Filter</Label>
              <Select value={filter} onValueChange={(v) => handleFilterChange(v as FilterType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="grayscale">Grayscale</SelectItem>
                  <SelectItem value="sepia">Sepia</SelectItem>
                  <SelectItem value="saturate">Saturate</SelectItem>
                  <SelectItem value="contrast">Contrast</SelectItem>
                  <SelectItem value="brightness">Brightness</SelectItem>
                </SelectContent>
              </Select>

              {filter !== "none" && (
                <div className="mt-2">
                  <Label>Intensity: {filterValue}%</Label>
                  <Slider
                    value={[filterValue]}
                    onValueChange={(v) => setFilterValue(v[0])}
                    min={0}
                    max={200}
                    step={5}
                  />
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="caption">Caption</Label>
              <Input
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption..."
              />
            </div>

            <div>
              <Label className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Tag People
              </Label>
              <Input
                value={userSearchQuery}
                onChange={(e) => {
                  setUserSearchQuery(e.target.value);
                  searchUsers(e.target.value);
                }}
                placeholder="Search users..."
              />
              {searchResults.length > 0 && (
                <div className="mt-2 space-y-1 border rounded-md p-2">
                  {searchResults.map((user) => (
                    <Button
                      key={user.user_id}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => {
                        if (!taggedUserIds.includes(user.user_id)) {
                          setTaggedUserIds([...taggedUserIds, user.user_id]);
                        }
                        setUserSearchQuery("");
                        setSearchResults([]);
                      }}
                    >
                      {user.display_name || user.handle}
                    </Button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                {taggedUserIds.map((id) => (
                  <Badge key={id} variant="secondary">
                    User
                    <X
                      className="h-3 w-3 ml-1 cursor-pointer"
                      onClick={() => setTaggedUserIds(taggedUserIds.filter((uid) => uid !== id))}
                    />
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <Label className="flex items-center gap-2">
                <Hash className="h-4 w-4" />
                Tag Channels
              </Label>
              <Input
                value={channelSearchQuery}
                onChange={(e) => {
                  setChannelSearchQuery(e.target.value);
                  searchChannels(e.target.value);
                }}
                placeholder="Search channels..."
              />
              {channelResults.length > 0 && (
                <div className="mt-2 space-y-1 border rounded-md p-2">
                  {channelResults.map((channel) => (
                    <Button
                      key={channel.id}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => {
                        if (!taggedChannelIds.includes(channel.id)) {
                          setTaggedChannelIds([...taggedChannelIds, channel.id]);
                        }
                        setChannelSearchQuery("");
                        setChannelResults([]);
                      }}
                    >
                      {channel.name}
                    </Button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                {taggedChannelIds.map((id) => (
                  <Badge key={id} variant="secondary">
                    Channel
                    <X
                      className="h-3 w-3 ml-1 cursor-pointer"
                      onClick={() => setTaggedChannelIds(taggedChannelIds.filter((cid) => cid !== id))}
                    />
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleUpdate} disabled={uploading}>
                {uploading ? "Updating..." : "Update Photo"}
              </Button>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
            </div>
          </div>

          <canvas ref={canvasRef} className="hidden" />
        </DialogContent>
      </Dialog>

      {previewUrl && (
        <ImageCropper
          open={cropperOpen}
          onOpenChange={setCropperOpen}
          imageUrl={previewUrl}
          aspectRatio={1}
          onCropComplete={handleCropComplete}
        />
      )}
    </>
  );
}
