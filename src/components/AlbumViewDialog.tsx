import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, ChevronLeft, ChevronRight, X, ImageIcon, Edit } from "lucide-react";
import PhotoUploadDialog from "./PhotoUploadDialog";
import AlbumThumbnailDialog from "./AlbumThumbnailDialog";
import EditPhotoDialog from "./EditPhotoDialog";

interface Photo {
  id: string;
  photo_url: string;
  caption: string | null;
  display_order: number;
  tagged_user_ids: string[] | null;
  tagged_channel_ids: string[] | null;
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
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [thumbnailDialogOpen, setThumbnailDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [photoToEdit, setPhotoToEdit] = useState<Photo | null>(null);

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
            <div className="mb-4 flex gap-2">
              <Button onClick={() => setUploadDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Photos
              </Button>
              <Button variant="outline" onClick={() => setThumbnailDialogOpen(true)}>
                <ImageIcon className="h-4 w-4 mr-2" />
                Set Thumbnail
              </Button>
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
            variant="secondary"
            size="icon"
            className="absolute top-4 right-4 z-10 bg-background/90 hover:bg-background backdrop-blur-sm"
            onClick={closeLightbox}
            title="Close"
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
                <Button
                  onClick={() => {
                    setPhotoToEdit(photos[selectedPhotoIndex]);
                    setEditDialogOpen(true);
                  }}
                  variant="secondary"
                  className="gap-2"
                >
                  <Edit className="h-4 w-4" />
                  Edit Photo
                </Button>
                <Button
                  onClick={() => handleDeletePhoto(photos[selectedPhotoIndex].id)}
                  variant="destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            )}
            {!canEdit && photos[selectedPhotoIndex].caption && (
              <p className="mt-4 text-white text-center">{photos[selectedPhotoIndex].caption}</p>
            )}
          </div>
        </div>
      )}

      <PhotoUploadDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        albumId={album.id}
        onPhotoUploaded={() => {
          loadPhotos();
          onPhotosUpdated();
        }}
      />

      <AlbumThumbnailDialog
        open={thumbnailDialogOpen}
        onOpenChange={setThumbnailDialogOpen}
        albumId={album.id}
        albumTitle={album.title}
        onThumbnailUpdated={onPhotosUpdated}
      />

      {photoToEdit && (
        <EditPhotoDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          photo={photoToEdit}
          onPhotoUpdated={() => {
            loadPhotos();
            onPhotosUpdated();
            closeLightbox();
          }}
        />
      )}
    </>
  );
}
