import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Play, Music, Maximize2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Post {
  id: string;
  title: string | null;
  body: string | null;
  media_url: string | null;
  content_type: string | null;
  thumbnail_url: string | null;
}

interface FeaturedThumbnailProps {
  post: Post;
  onMakeMain?: (postId: string) => void;
}

export const FeaturedThumbnail = ({ post, onMakeMain }: FeaturedThumbnailProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showPopup, setShowPopup] = useState(false);

  const handleDoubleClick = () => {
    setShowPopup(true);
  };

  const handleSingleClick = () => {
    setIsPlaying(!isPlaying);
  };

  const getThumbnail = () => {
    if (post.thumbnail_url) return post.thumbnail_url;
    if (post.content_type === 'music') return null;
    return post.media_url;
  };

  return (
    <>
      <Card 
        className="glass-card overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary transition-all group relative"
        onClick={handleSingleClick}
        onDoubleClick={handleDoubleClick}
      >
        <div className="relative aspect-video bg-background/50">
          {/* Thumbnail or Icon */}
          {post.content_type === 'music' ? (
            <div className="w-full h-full flex items-center justify-center">
              <Music className="h-12 w-12 text-muted-foreground" />
            </div>
          ) : (
            getThumbnail() && (
              <img
                src={getThumbnail()!}
                alt={post.title || 'Thumbnail'}
                className="w-full h-full object-cover"
              />
            )
          )}

          {/* Play overlay */}
          {!isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
              <Play className="h-8 w-8 text-white" />
            </div>
          )}

          {/* Inline player */}
          {isPlaying && (
            <div className="absolute inset-0 bg-black">
              {post.content_type === 'video' && post.media_url && (
                <video
                  src={post.media_url}
                  controls
                  autoPlay
                  className="w-full h-full"
                  onClick={(e) => e.stopPropagation()}
                />
              )}
              {post.content_type === 'music' && post.media_url && (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <audio
                    src={post.media_url}
                    controls
                    autoPlay
                    className="w-full"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              )}
            </div>
          )}

          {/* Maximize button */}
          <div 
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              setShowPopup(true);
            }}
          >
            <div className="bg-black/70 rounded-full p-1.5 cursor-pointer hover:bg-black/90 transition-colors">
              <Maximize2 className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="p-2">
          <p className="text-sm font-medium truncate">{post.title || 'Untitled'}</p>
        </div>
      </Card>

      {/* Popup Dialog */}
      <Dialog open={showPopup} onOpenChange={setShowPopup}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{post.title || 'Featured Content'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {post.content_type === 'video' && post.media_url && (
              <video
                src={post.media_url}
                controls
                autoPlay
                className="w-full aspect-video"
              />
            )}
            {post.content_type === 'music' && post.media_url && (
              <div className="p-8">
                <audio
                  src={post.media_url}
                  controls
                  autoPlay
                  className="w-full"
                />
              </div>
            )}
            {post.body && (
              <p className="text-muted-foreground">{post.body}</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
