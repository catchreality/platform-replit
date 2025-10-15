import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, Image as ImageIcon, Sparkles } from "lucide-react";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useImageGeneration } from "@/hooks/useImageGeneration";

interface Photo {
  id: string;
  photo_url: string;
  caption: string | null;
}

interface AlbumThumbnailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  albumId: string;
  albumTitle: string;
  onThumbnailUpdated: () => void;
}

export default function AlbumThumbnailDialog({
  open,
  onOpenChange,
  albumId,
  albumTitle,
  onThumbnailUpdated,
}: AlbumThumbnailDialogProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [updating, setUpdating] = useState(false);
  const { uploadFile: upload, uploading } = useFileUpload();
  const { generateImage, generating } = useImageGeneration();

  useEffect(() => {
    if (open) {
      loadPhotos();
    }
  }, [open, albumId]);

  const loadPhotos = async () => {
    const { data } = await supabase
      .from("photos")
      .select("id, photo_url, caption")
      .eq("album_id", albumId)
      .order("display_order", { ascending: true })
      .limit(12);

    setPhotos(data || []);
  };

  const handleSelectFromAlbum = async () => {
    if (!selectedPhotoId) {
      toast.error("Please select a photo");
      return;
    }

    const photo = photos.find((p) => p.id === selectedPhotoId);
    if (!photo) return;

    setUpdating(true);
    const { error } = await supabase
      .from("albums")
      .update({ cover_photo_url: photo.photo_url, cover_photo_id: selectedPhotoId })
      .eq("id", albumId);

    if (error) {
      console.error("Error updating album thumbnail:", error);
      toast.error("Failed to update thumbnail");
    } else {
      toast.success("Thumbnail updated successfully");
      onThumbnailUpdated();
      onOpenChange(false);
    }
    setUpdating(false);
  };

  const handleUpload = async () => {
    if (!uploadFile) {
      toast.error("Please select a file");
      return;
    }

    try {
      setUpdating(true);
      const result = await upload(uploadFile, {
        bucket: "posts-media",
        folder: "album-covers",
        allowedTypes: ["image"],
        maxSize: 5,
      });

      const { error } = await supabase
        .from("albums")
        .update({ cover_photo_url: result.url, cover_photo_id: null })
        .eq("id", albumId);

      if (error) throw error;

      toast.success("Thumbnail uploaded successfully");
      onThumbnailUpdated();
      onOpenChange(false);
    } catch (error) {
      console.error("Error uploading thumbnail:", error);
      toast.error("Failed to upload thumbnail");
    } finally {
      setUpdating(false);
    }
  };

  const handleGenerateAI = async () => {
    if (!aiPrompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    try {
      setUpdating(true);
      const imageBlob = await generateImage(`Album cover for "${albumTitle}": ${aiPrompt}`, "thumbnail");
      
      const file = new File([imageBlob], "ai-thumbnail.jpg", { type: "image/jpeg" });
      const result = await upload(file, {
        bucket: "posts-media",
        folder: "album-covers",
        allowedTypes: ["image"],
        maxSize: 5,
      });

      const { error } = await supabase
        .from("albums")
        .update({ cover_photo_url: result.url, cover_photo_id: null })
        .eq("id", albumId);

      if (error) throw error;

      toast.success("AI thumbnail generated successfully");
      onThumbnailUpdated();
      onOpenChange(false);
    } catch (error) {
      console.error("Error generating thumbnail:", error);
      toast.error("Failed to generate thumbnail");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Set Album Thumbnail</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="album" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="album">
              <ImageIcon className="h-4 w-4 mr-2" />
              From Album
            </TabsTrigger>
            <TabsTrigger value="upload">
              <Upload className="h-4 w-4 mr-2" />
              Upload
            </TabsTrigger>
            <TabsTrigger value="ai">
              <Sparkles className="h-4 w-4 mr-2" />
              AI Generate
            </TabsTrigger>
          </TabsList>

          <TabsContent value="album" className="space-y-4">
            {photos.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No photos in this album yet
              </p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 max-h-96 overflow-y-auto">
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      className={`aspect-square cursor-pointer rounded-lg overflow-hidden border-2 transition-colors ${
                        selectedPhotoId === photo.id
                          ? "border-primary"
                          : "border-transparent hover:border-muted-foreground"
                      }`}
                      onClick={() => setSelectedPhotoId(photo.id)}
                    >
                      <img
                        src={photo.photo_url}
                        alt={photo.caption || ""}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
                <Button
                  onClick={handleSelectFromAlbum}
                  disabled={!selectedPhotoId || updating}
                  className="w-full"
                >
                  {updating ? "Updating..." : "Set as Thumbnail"}
                </Button>
              </>
            )}
          </TabsContent>

          <TabsContent value="upload" className="space-y-4">
            <div>
              <Label htmlFor="thumbnail-upload">Select Image</Label>
              <Input
                id="thumbnail-upload"
                type="file"
                accept="image/*"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              />
            </div>
            {uploadFile && (
              <div className="aspect-square w-full max-w-sm mx-auto rounded-lg overflow-hidden bg-muted">
                <img
                  src={URL.createObjectURL(uploadFile)}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <Button
              onClick={handleUpload}
              disabled={!uploadFile || updating || uploading}
              className="w-full"
            >
              {updating || uploading ? "Uploading..." : "Upload Thumbnail"}
            </Button>
          </TabsContent>

          <TabsContent value="ai" className="space-y-4">
            <div>
              <Label htmlFor="ai-prompt">Describe the thumbnail</Label>
              <Input
                id="ai-prompt"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g., Beautiful sunset landscape, vibrant colors"
              />
              <p className="text-sm text-muted-foreground mt-1">
                Album title "{albumTitle}" will be included automatically
              </p>
            </div>
            <Button
              onClick={handleGenerateAI}
              disabled={!aiPrompt.trim() || updating || generating}
              className="w-full"
            >
              {updating || generating ? "Generating..." : "Generate with AI"}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
