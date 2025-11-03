import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Crop, X, User, Hash } from "lucide-react";
import ImageCropper from "./ImageCropper";
import { useFileUpload } from "@/hooks/useFileUpload";

interface PhotoUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  albumId: string | null;
  userId?: string;
  channelId?: string;
  albums?: Array<{ id: string; title: string }>;
  onPhotoUploaded: () => void;
}

type FilterType = "none" | "grayscale" | "sepia" | "saturate" | "contrast" | "brightness";

export default function PhotoUploadDialog({
  open,
  onOpenChange,
  albumId,
  userId,
  channelId,
  albums = [],
  onPhotoUploaded,
}: PhotoUploadDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);
  const [caption, setCaption] = useState("");
  const [filter, setFilter] = useState<FilterType>("none");
  const [filterValue, setFilterValue] = useState(100);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);
  const [taggedChannelIds, setTaggedChannelIds] = useState<string[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [channelSearchQuery, setChannelSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [channelResults, setChannelResults] = useState<any[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(albumId);
  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [createNewAlbum, setCreateNewAlbum] = useState(!albumId);
  const { uploadFile, uploading } = useFileUpload();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setCroppedBlob(null);
  };

  const handleCropComplete = (blob: Blob) => {
    setCroppedBlob(blob);
    setPreviewUrl(URL.createObjectURL(blob));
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

  const handleUpload = async () => {
    if (!selectedFile && !croppedBlob) {
      toast.error("Please select a photo");
      return;
    }

    let finalAlbumId = selectedAlbumId;

    // Create new album if requested
    if (createNewAlbum && newAlbumTitle.trim()) {
      try {
        const { data: session } = await supabase.auth.getSession();
        const currentUserId = session.session?.user?.id || userId;

        const { data: newAlbum, error: albumError } = await supabase
          .from('albums')
          .insert({
            title: newAlbumTitle.trim(),
            user_id: currentUserId,
            channel_id: channelId || null,
          })
          .select()
          .single();

        if (albumError) throw albumError;
        finalAlbumId = newAlbum.id;
      } catch (error: any) {
        toast.error("Failed to create album: " + error.message);
        return;
      }
    }

    if (!finalAlbumId) {
      toast.error("Please select an album or create a new one");
      return;
    }

    try {
      // Apply filter to image if needed
      let finalBlob = croppedBlob || selectedFile;
      
      if (filter !== "none" && previewUrl) {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext("2d");
          const img = new Image();
          
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = previewUrl;
          });

          canvas.width = img.width;
          canvas.height = img.height;
          
          if (ctx) {
            ctx.filter = getFilterStyle();
            ctx.drawImage(img, 0, 0);
            
            finalBlob = await new Promise((resolve) => {
              canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.9);
            });
          }
        }
      }

      // Convert blob to File with proper name
      const fileToUpload = finalBlob instanceof File 
        ? finalBlob 
        : new File([finalBlob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });

      const result = await uploadFile(fileToUpload, {
        bucket: "posts-media",
        folder: "albums",
        allowedTypes: ["image"],
        maxSize: 10,
      });

      const { error } = await supabase.from("photos").insert({
        album_id: finalAlbumId,
        photo_url: result.url,
        caption: caption.trim() || null,
        tagged_user_ids: taggedUserIds,
        tagged_channel_ids: taggedChannelIds,
      });

      if (error) throw error;

      toast.success("Photo uploaded successfully");
      onPhotoUploaded();
      handleClose();
    } catch (error: any) {
      console.error("Error uploading photo:", error);
      toast.error("Failed to upload photo");
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    setCroppedBlob(null);
    setCaption("");
    setFilter("none");
    setFilterValue(100);
    setTaggedUserIds([]);
    setTaggedChannelIds([]);
    setUserSearchQuery("");
    setChannelSearchQuery("");
    setSelectedAlbumId(albumId);
    setNewAlbumTitle("");
    setCreateNewAlbum(!albumId);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Photo</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Album Selection - shown first if no albumId provided */}
            {!albumId && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="createNew"
                    checked={createNewAlbum}
                    onCheckedChange={(checked) => setCreateNewAlbum(checked as boolean)}
                  />
                  <Label htmlFor="createNew">Create new album</Label>
                </div>

                {createNewAlbum ? (
                  <div className="space-y-2">
                    <Label htmlFor="newAlbumTitle">New Album Title</Label>
                    <Input
                      id="newAlbumTitle"
                      value={newAlbumTitle}
                      onChange={(e) => setNewAlbumTitle(e.target.value)}
                      placeholder="Enter album title"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="albumSelect">Select Album</Label>
                    <select
                      id="albumSelect"
                      value={selectedAlbumId || ""}
                      onChange={(e) => setSelectedAlbumId(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2"
                    >
                      <option value="">Select an album...</option>
                      {albums.map((album) => (
                        <option key={album.id} value={album.id}>
                          {album.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {!selectedFile ? (
              <div>
                <Label htmlFor="photo-file">Select Photo</Label>
                <Input
                  id="photo-file"
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                />
              </div>
            ) : (
              <>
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
                        setSelectedFile(null);
                        setPreviewUrl("");
                        setCroppedBlob(null);
                      }}
                    >
                      Change Photo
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
                  <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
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
                  <Label htmlFor="caption">Caption (optional)</Label>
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
                  <Button onClick={handleUpload} disabled={uploading}>
                    {uploading ? "Uploading..." : "Upload Photo"}
                  </Button>
                  <Button variant="outline" onClick={handleClose}>
                    Cancel
                  </Button>
                </div>
              </>
            )}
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
