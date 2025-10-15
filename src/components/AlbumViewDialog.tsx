import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useFileUpload } from "@/hooks/useFileUpload";

interface Photo {
  id: string;
  photo_url: string;
  caption: string | null;
  display_order: number;
}

interface Album {
  id: string;
  title: string;
  description: string | null;
}

interface AlbumViewDialogProps {
  album: Album;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
  onPhotosUpdated: () => void;
}

export default function AlbumViewDialog({
  album,
  open,
  onOpenChange,
  canEdit,
  onPhotosUpdated,
}: AlbumViewDialogProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [caption, setCaption] = useState("");
  const { uploadFile, uploading } = useFileUpload();

  useEffect(() => {
    if (open) {
      loadPhotos();
    }
  }, [open, album.id]);

  const loadPhotos = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("photos")
      .select("*")
      .eq("album_id", album.id)
      .order("display_order", { ascending: true });

    if (error) {
      console.error("Error loading photos:", error);
      toast.error("Failed to load photos");
    } else {
      setPhotos(data || []);
    }
    setLoading(false);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      try {
        const result = await uploadFile(file, {
          bucket: "posts-media",
          folder: "albums",
          allowedTypes: ["image"],
          maxSize: 10,
        });

        const maxOrder = photos.length > 0 ? Math.max(...photos.map(p => p.display_order)) : -1;

        const { error } = await supabase.from("photos").insert({
          album_id: album.id,
          photo_url: result.url,
          display_order: maxOrder + 1,
        });

        if (error) throw error;
      } catch (error: any) {
        console.error("Error uploading photo:", error);
        toast.error(`Failed to upload ${file.name}`);
      }
    }

    toast.success("Photos uploaded successfully");
    loadPhotos();
    onPhotosUpdated();
    e.target.value = "";
  };

  const handleDeletePhoto = async (photoId: string) => {
    const { error } = await supabase.from("photos").delete().eq("id", photoId);

    if (error) {
      console.error("Error deleting photo:", error);
      toast.error("Failed to delete photo");
      return;
    }

    toast.success("Photo deleted successfully");
    loadPhotos();
    onPhotosUpdated();
    setSelectedPhotoIndex(null);
  };

  const handleUpdateCaption = async (photoId: string) => {
    const { error } = await supabase
      .from("photos")
      .update({ caption: caption.trim() || null })
      .eq("id", photoId);

    if (error) {
      console.error("Error updating caption:", error);
      toast.error("Failed to update caption");
      return;
    }

    toast.success("Caption updated successfully");
    loadPhotos();
  };

  const openLightbox = (index: number) => {
    setSelectedPhotoIndex(index);
    setCaption(photos[index].caption || "");
  };

  const closeLightbox = () => {
    setSelectedPhotoIndex(null);
    setCaption("");
  };

  const goToPrevious = () => {
    if (selectedPhotoIndex !== null && selectedPhotoIndex > 0) {
      const newIndex = selectedPhotoIndex - 1;
      setSelectedPhotoIndex(newIndex);
      setCaption(photos[newIndex].caption || "");
    }
  };

  const goToNext = () => {
    if (selectedPhotoIndex !== null && selectedPhotoIndex < photos.length - 1) {
      const newIndex = selectedPhotoIndex + 1;
      setSelectedPhotoIndex(newIndex);
      setCaption(photos[newIndex].caption || "");
    }
  };

  return (
    <>
      <Dialog open={open && selectedPhotoIndex === null} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{album.title}</DialogTitle>
            {album.description && <p className="text-sm text-muted-foreground">{album.description}</p>}
          </DialogHeader>

          {canEdit && (
            <div className="mb-4">
              <Label htmlFor="photo-upload" className="cursor-pointer">
                <Button asChild>
                  <span>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Photos
                  </span>
                </Button>
              </Label>
              <Input
                id="photo-upload"
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                disabled={uploading}
              />
            </div>
          )}

          {loading ? (
            <div className="text-center py-8">Loading photos...</div>
          ) : photos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No photos in this album yet
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {photos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="aspect-square bg-muted rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity relative group"
                  onClick={() => openLightbox(index)}
                >
                  <img
                    src={photo.photo_url}
                    alt={photo.caption || `Photo ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {canEdit && (
                    <Button
                      size="sm"
                      variant="destructive"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePhoto(photo.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Lightbox */}
      {selectedPhotoIndex !== null && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center">
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 text-white hover:bg-white/20"
            onClick={closeLightbox}
          >
            <X className="h-6 w-6" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 text-white hover:bg-white/20 disabled:opacity-50"
            onClick={goToPrevious}
            disabled={selectedPhotoIndex === 0}
          >
            <ChevronLeft className="h-8 w-8" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="absolute right-4 text-white hover:bg-white/20 disabled:opacity-50"
            onClick={goToNext}
            disabled={selectedPhotoIndex === photos.length - 1}
          >
            <ChevronRight className="h-8 w-8" />
          </Button>

          <div className="max-w-7xl max-h-[90vh] w-full px-16">
            <img
              src={photos[selectedPhotoIndex].photo_url}
              alt={photos[selectedPhotoIndex].caption || `Photo ${selectedPhotoIndex + 1}`}
              className="w-full h-full object-contain"
            />
            {canEdit && (
              <div className="mt-4 flex gap-2">
                <Input
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a caption..."
                  className="bg-white/10 text-white border-white/20"
                />
                <Button
                  onClick={() => handleUpdateCaption(photos[selectedPhotoIndex].id)}
                  variant="secondary"
                >
                  Save Caption
                </Button>
              </div>
            )}
            {!canEdit && photos[selectedPhotoIndex].caption && (
              <p className="mt-4 text-white text-center">{photos[selectedPhotoIndex].caption}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
