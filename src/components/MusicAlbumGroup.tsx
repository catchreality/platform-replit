import { useState, useEffect } from 'react';
import { Music, ChevronDown, ChevronUp, Disc3, Edit, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useMusicPlayer } from '@/contexts/MusicPlayerContext';
import EditAlbumDialog from './EditAlbumDialog';

interface MusicPost {
  id: string;
  title: string | null;
  body: string | null;
  thumbnail_url: string | null;
  media_url: string | null;
  created_at: string;
  album_id: string | null;
}

interface Album {
  id: string;
  title: string;
  cover_photo_url: string | null;
}

interface MusicAlbumGroupProps {
  posts: MusicPost[];
  albums?: Album[];
  profileHandle?: string;
  channelId?: string;
  canEdit?: boolean;
}

export default function MusicAlbumGroup({ posts, albums = [], profileHandle, channelId, canEdit = false }: MusicAlbumGroupProps) {
  const [expandedAlbums, setExpandedAlbums] = useState<Record<string, boolean>>({});
  const [editingAlbum, setEditingAlbum] = useState<{ id: string; title: string; description: string | null } | null>(null);
  const [fullAlbums, setFullAlbums] = useState<Array<{ id: string; title: string; description: string | null; cover_photo_url: string | null }>>([]);
  const navigate = useNavigate();
  const { playTrack } = useMusicPlayer();

  // Load full album details when component mounts
  useEffect(() => {
    const loadAlbumDetails = async () => {
      const albumIds = Object.keys(postsByAlbum);
      if (albumIds.length === 0) return;

      const { data, error } = await supabase
        .from('albums')
        .select('id, title, description, cover_photo_url')
        .in('id', albumIds);

      if (!error && data) {
        setFullAlbums(data);
      }
    };

    loadAlbumDetails();
  }, [posts]);

  // Group posts by album_id
  const postsByAlbum: Record<string, MusicPost[]> = {};
  const postsWithoutAlbum: MusicPost[] = [];

  posts.forEach(post => {
    if (post.album_id) {
      if (!postsByAlbum[post.album_id]) {
        postsByAlbum[post.album_id] = [];
      }
      postsByAlbum[post.album_id].push(post);
    } else {
      postsWithoutAlbum.push(post);
    }
  });

  const toggleAlbum = (albumId: string) => {
    setExpandedAlbums(prev => ({
      ...prev,
      [albumId]: !prev[albumId]
    }));
  };

  const renderMusicCard = (post: MusicPost, showAlbumButton: boolean = false, albumData?: Album) => (
    <Card key={post.id} className="glass-card">
      <CardContent className="p-4">
        <div 
          className="relative w-full aspect-square mb-2 group cursor-pointer" 
          onClick={() => {
            if (post.media_url) {
              playTrack({
                id: post.id,
                title: post.title || "Untitled",
                artist: albumData?.title || "Unknown Artist",
                audioUrl: post.media_url,
                thumbnailUrl: post.thumbnail_url || undefined
              });
            }
          }}
        >
          {post.thumbnail_url ? (
            <img
              src={post.thumbnail_url}
              alt={post.title || "Music"}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-teal-600/20 rounded-lg flex items-center justify-center">
              <Music className="h-16 w-16 text-primary" />
            </div>
          )}
          {post.media_url && (
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
              <div className="bg-primary rounded-full p-4">
                <Play className="h-8 w-8 text-primary-foreground" />
              </div>
            </div>
          )}
        </div>
        <h3 className="font-semibold mb-2 line-clamp-1">{post.title || "Untitled"}</h3>
        {showAlbumButton && albumData && (profileHandle || channelId) && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (channelId) {
                navigate(`/channel/${channelId}?tab=content&contentTab=music`);
              } else if (profileHandle) {
                navigate(`/profile/${profileHandle}?tab=content&contentTab=music`);
              }
            }}
            className="w-full glass-card border-border/50 hover:bg-primary hover:text-primary-foreground h-7 text-xs mb-2"
          >
            <Disc3 className="h-3 w-3 mr-1" />
            Album: {albumData.title}
          </Button>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Render albums with their tracks */}
      {Object.entries(postsByAlbum).map(([albumId, albumPosts]) => {
        const album = albums.find(a => a.id === albumId) || fullAlbums.find(a => a.id === albumId);
        const albumTitle = album?.title || 'Unknown Album';
        const albumDescription = (album as any)?.description || null;
        const isExpanded = expandedAlbums[albumId] !== false; // Default to expanded

        return (
          <div key={albumId} className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4 flex-1">
                {album?.cover_photo_url ? (
                  <img
                    src={album.cover_photo_url}
                    alt={albumTitle}
                    className="w-32 h-32 object-cover rounded-lg flex-shrink-0"
                  />
                ) : (
                  <div className="w-32 h-32 bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-teal-600/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Music className="h-16 w-16 text-primary" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl font-semibold">{albumTitle}</h3>
                  <p className="text-sm text-muted-foreground">{albumPosts.length} {albumPosts.length === 1 ? 'track' : 'tracks'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {canEdit && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingAlbum({ id: albumId, title: albumTitle, description: albumDescription })}
                    className="glass-card"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleAlbum(albumId)}
                >
                  {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                </Button>
              </div>
            </div>
            {isExpanded && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {albumPosts.map(post => renderMusicCard(post, true, album))}
              </div>
            )}
          </div>
        );
      })}

      {/* Render individual tracks without albums */}
      {postsWithoutAlbum.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Individual Tracks</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {postsWithoutAlbum.map(post => renderMusicCard(post, false))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {posts.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No music uploaded yet
          </CardContent>
        </Card>
      )}
      
      {/* Edit Album Dialog */}
      {editingAlbum && (
        <EditAlbumDialog
          open={!!editingAlbum}
          onOpenChange={(open) => !open && setEditingAlbum(null)}
          albumId={editingAlbum.id}
          albumTitle={editingAlbum.title}
          albumDescription={editingAlbum.description}
          onAlbumUpdated={async () => {
            // Reload album details after update
            const albumIds = Object.keys(postsByAlbum);
            const { data } = await supabase
              .from('albums')
              .select('id, title, description, cover_photo_url')
              .in('id', albumIds);
            if (data) {
              setFullAlbums(data);
            }
          }}
        />
      )}
    </div>
  );
}
