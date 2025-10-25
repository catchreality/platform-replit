import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Image as ImageIcon, Trash2, Edit } from "lucide-react";
import { toast } from "sonner";
import CreateAlbumDialog from "./CreateAlbumDialog";
import AlbumViewDialog from "./AlbumViewDialog";
import EditAlbumDialog from "./EditAlbumDialog";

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
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);

  useEffect(() => {
    loadAlbums();
  }, [userId, channelId]);

  const loadAlbums = async () => {
    setLoading(true);
    let query = supabase.from("albums").select("*").order("created_at", { ascending: false });

    if (channelId) {
      query = query.eq("channel_id", channelId);
    } else if (userId) {
      query = query.eq("user_id", userId).is("channel_id", null);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error loading albums:", error);
      toast.error("Failed to load albums");
    } else {
      setAlbums(data || []);
    }
    setLoading(false);
  };

  const handleDeleteAlbum = async (albumId: string) => {
    const { error } = await supabase.from("albums").delete().eq("id", albumId);

    if (error) {
      console.error("Error deleting album:", error);
      toast.error("Failed to delete album");
      return;
    }

    toast.success("Album deleted successfully");
    loadAlbums();
  };

  if (loading) {
    return <div className="text-center py-8">Loading albums...</div>;
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <Button onClick={() => setCreateDialogOpen(true)} className="mb-4">
          <Plus className="h-4 w-4 mr-2" />
          Create Album
        </Button>
      )}

      {albums.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No albums yet</p>
            {canEdit && (
              <Button onClick={() => setCreateDialogOpen(true)} variant="outline" className="mt-4">
                Create your first album
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {albums.map((album) => (
            <Card
              key={album.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => setSelectedAlbum(album)}
            >
              <CardContent className="p-0">
                <div className="aspect-square bg-muted relative overflow-hidden">
                  {album.cover_photo_url ? (
                    <img
                      src={album.cover_photo_url}
                      alt={album.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <ImageIcon className="h-12 w-12 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold truncate">{album.title}</h3>
                  {album.description && (
                    <p className="text-sm text-muted-foreground truncate">{album.description}</p>
                  )}
                  {canEdit && (
                    <div className="flex gap-2 mt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingAlbum(album);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAlbum(album.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateAlbumDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        userId={userId}
        channelId={channelId}
        onAlbumCreated={loadAlbums}
      />

      {selectedAlbum && (
        <AlbumViewDialog
          album={selectedAlbum}
          open={!!selectedAlbum}
          onOpenChange={(open) => !open && setSelectedAlbum(null)}
          canEdit={canEdit}
          onPhotosUpdated={loadAlbums}
        />
      )}

      {editingAlbum && (
        <EditAlbumDialog
          open={!!editingAlbum}
          onOpenChange={(open) => !open && setEditingAlbum(null)}
          albumId={editingAlbum.id}
          albumTitle={editingAlbum.title}
          albumDescription={editingAlbum.description}
          onAlbumUpdated={loadAlbums}
        />
      )}
    </div>
  );
}
