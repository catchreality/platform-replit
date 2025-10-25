import { useState } from 'react';
import { Music, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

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
}

export default function MusicAlbumGroup({ posts, albums = [] }: MusicAlbumGroupProps) {
  const [expandedAlbums, setExpandedAlbums] = useState<Record<string, boolean>>({});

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

  const renderMusicCard = (post: MusicPost) => (
    <Card key={post.id} className="glass-card">
      <CardContent className="p-4">
        <div className="relative w-full aspect-square mb-2">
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
        </div>
        <h3 className="font-semibold mb-2 line-clamp-1">{post.title || "Untitled"}</h3>
        {post.media_url && (
          <audio controls className="w-full">
            <source src={post.media_url} />
          </audio>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Render albums with their tracks */}
      {Object.entries(postsByAlbum).map(([albumId, albumPosts]) => {
        const album = albums.find(a => a.id === albumId);
        const albumTitle = album?.title || 'Unknown Album';
        const isExpanded = expandedAlbums[albumId] !== false; // Default to expanded

        return (
          <div key={albumId} className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {album?.cover_photo_url && (
                  <img
                    src={album.cover_photo_url}
                    alt={albumTitle}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                )}
                <div>
                  <h3 className="text-xl font-semibold">{albumTitle}</h3>
                  <p className="text-sm text-muted-foreground">{albumPosts.length} {albumPosts.length === 1 ? 'track' : 'tracks'}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleAlbum(albumId)}
              >
                {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
              </Button>
            </div>
            {isExpanded && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {albumPosts.map(renderMusicCard)}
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
            {postsWithoutAlbum.map(renderMusicCard)}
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
    </div>
  );
}
