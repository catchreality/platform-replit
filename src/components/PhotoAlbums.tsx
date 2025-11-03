import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import CreateAlbumDialog from "./CreateAlbumDialog";
import AlbumViewDialog from "./AlbumViewDialog";
import EditAlbumDialog from "./EditAlbumDialog";
import PhotoUploadDialog from "./PhotoUploadDialog";

interface Album {
  id: string;
  title: string;
  description: string | null;
  cover_photo_url: string | null;
  created_at: string;
}

interface PhotoAlbumsProps {
  userId?: string;
  channelId?: string;
  canEdit: boolean;
}

export default function PhotoAlbums({ userId, channelId, canEdit }: PhotoAlbumsProps) {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploadToAlbumId, setUploadToAlbumId] = useState<string | null>(null);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);

  useEffect(() => {
    loadAlbums();
  }, [userId, channelId]);

  const loadAlbums = async () => {
    setLoading(true);
    
    let query = supabase
      .from("albums")
      .select(`
        id,
        title,
        description,
        cover_photo_url,
        created_at
      `)
      .order("created_at", { ascending: false });

    if (userId) {
      query = query.eq("user_id", userId);
    } else if (channelId) {
      query = query.eq("channel_id", channelId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error loading albums:", error);
      toast.error("Failed to load albums");
      setLoading(false);
      return;
    }

    setAlbums(data || []);
    setLoading(false);
  };

  const handleDeleteAlbum = async (albumId: string) => {
    const { error } = await supabase
      .from("albums")
      .delete()
      .eq("id", albumId);

    if (error) {
      console.error("Error deleting album:", error);
      toast.error("Failed to delete album");
      return;
    }

    toast.success("Album deleted successfully");
    loadAlbums();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {canEdit && (
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Album
          </Button>
          <Button 
            variant="outline" 
            onClick={() => {
              setUploadToAlbumId(null);
              setShowUploadDialog(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Upload Photos
          </Button>
        </div>
      )}

      {albums.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No albums yet</p>
          {canEdit && (
            <p className="text-sm text-muted-foreground mt-2">
              Create an album to get started
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {albums.map((album) => (
            <Card 
              key={album.id} 
              className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => {
                setSelectedAlbum(album);
                setShowViewDialog(true);
              }}
            >
              <div className="aspect-square relative bg-muted">
                {album.cover_photo_url ? (
                  <img
                    src={album.cover_photo_url}
                    alt={album.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Plus className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold truncate">{album.title}</h3>
                {album.description && (
                  <p className="text-sm text-muted-foreground truncate mt-1">
                    {album.description}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateAlbumDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        userId={userId}
        channelId={channelId}
        onAlbumCreated={loadAlbums}
      />

      {selectedAlbum && (
        <AlbumViewDialog
          album={selectedAlbum}
          open={showViewDialog}
          onOpenChange={(open) => {
            setShowViewDialog(open);
            if (!open) setSelectedAlbum(null);
          }}
          canEdit={canEdit}
          onPhotosUpdated={loadAlbums}
        />
      )}

      {editingAlbum && (
        <EditAlbumDialog
          open={showEditDialog}
          onOpenChange={(open) => {
            setShowEditDialog(open);
            if (!open) setEditingAlbum(null);
          }}
          albumId={editingAlbum.id}
          albumTitle={editingAlbum.title}
          albumDescription={editingAlbum.description}
          onAlbumUpdated={loadAlbums}
        />
      )}

      <PhotoUploadDialog
        open={showUploadDialog}
        onOpenChange={setShowUploadDialog}
        albumId={uploadToAlbumId}
        userId={userId}
        channelId={channelId}
        albums={albums}
        onPhotoUploaded={loadAlbums}
      />
    </div>
  );
}
