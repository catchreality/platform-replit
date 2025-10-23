import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Music, Play, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Post {
  id: string;
  title: string | null;
  body: string | null;
  media_url: string | null;
  thumbnail_url: string | null;
  type: string;
  featured: boolean | null;
  featured_only: boolean | null;
}

interface AddExistingContentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channelId: string;
  onSuccess: () => void;
}

export function AddExistingContentDialog({
  open,
  onOpenChange,
  channelId,
  onSuccess,
}: AddExistingContentDialogProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedPosts, setSelectedPosts] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [featuredOnlyMode, setFeaturedOnlyMode] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open) {
      loadPosts();
    }
  }, [open, channelId]);

  const loadPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("posts")
      .select("id, title, body, media_url, thumbnail_url, type, featured, featured_only")
      .eq("channel_id", channelId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading posts:", error);
      toast.error("Failed to load content");
    } else {
      setPosts(data || []);
    }
    setLoading(false);
  };

  const handleTogglePost = (postId: string) => {
    setSelectedPosts(prev =>
      prev.includes(postId)
        ? prev.filter(id => id !== postId)
        : [...prev, postId]
    );
  };

  const handleToggleFeaturedOnly = (postId: string) => {
    setFeaturedOnlyMode(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  const handleAddToFeatured = async () => {
    if (selectedPosts.length === 0) {
      toast.error("Please select at least one post");
      return;
    }

    setUpdating(true);
    
    try {
      // Get the maximum display_order of currently featured posts
      const { data: featuredPosts, error: queryError } = await supabase
        .from("posts")
        .select("display_order")
        .eq("channel_id", channelId)
        .eq("featured", true)
        .order("display_order", { ascending: false, nullsFirst: false })
        .limit(1);

      if (queryError) throw queryError;

      // Start from the max display_order + 1, or 1 if no featured posts exist
      // Use != null to properly check for null/undefined
      let nextDisplayOrder = (featuredPosts && featuredPosts.length > 0 && featuredPosts[0].display_order != null) 
        ? featuredPosts[0].display_order + 1 
        : 1;

      // Update each selected post
      for (const postId of selectedPosts) {
        const isFeaturedOnly = featuredOnlyMode[postId] || false;
        
        const { error } = await supabase
          .from("posts")
          .update({
            featured: true,
            featured_only: isFeaturedOnly,
            post_to_channel_feed: !isFeaturedOnly,
            post_to_platform_feed: !isFeaturedOnly,
            post_to_channel_content: !isFeaturedOnly,
            display_order: nextDisplayOrder
          })
          .eq("id", postId);

        if (error) throw error;
        
        nextDisplayOrder++; // Increment for next post
      }

      toast.success(`Added ${selectedPosts.length} item(s) to featured`);
      onSuccess();
      onOpenChange(false);
      setSelectedPosts([]);
      setFeaturedOnlyMode({});
    } catch (error) {
      console.error("Error updating posts:", error);
      toast.error("Failed to update content");
    } finally {
      setUpdating(false);
    }
  };

  const getPostIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Play className="h-8 w-8 text-primary" />;
      case "music":
        return <Music className="h-8 w-8 text-primary" />;
      default:
        return <ImageIcon className="h-8 w-8 text-primary" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Add Existing Content to Featured</DialogTitle>
          <DialogDescription>
            Select content from your channel to feature. Featured content appears in the channel's Featured tab.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">
            No content available in this channel
          </div>
        ) : (
          <>
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-3">
                {posts.map((post) => (
                  <Card key={post.id} className="glass-card">
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <div className="flex items-center">
                          <Checkbox
                            checked={selectedPosts.includes(post.id)}
                            onCheckedChange={() => handleTogglePost(post.id)}
                          />
                        </div>
                        
                        {post.thumbnail_url ? (
                          <div className="w-24 h-16 flex-shrink-0 rounded overflow-hidden">
                            <img
                              src={post.thumbnail_url}
                              alt={post.title || "Content"}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-24 h-16 flex-shrink-0 rounded bg-muted flex items-center justify-center">
                            {getPostIcon(post.type)}
                          </div>
                        )}
                        
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium truncate">
                            {post.title || "Untitled"}
                          </h4>
                          {post.body && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                              {post.body}
                            </p>
                          )}
                          {post.featured && (
                            <div className="flex gap-2 mt-2">
                              <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded">
                                Already Featured
                              </span>
                              {post.featured_only && (
                                <span className="text-xs bg-secondary/20 text-secondary px-2 py-1 rounded">
                                  Featured Only
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {selectedPosts.includes(post.id) && (
                          <div className="flex items-center">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id={`featured-only-${post.id}`}
                                checked={featuredOnlyMode[post.id] || false}
                                onCheckedChange={() => handleToggleFeaturedOnly(post.id)}
                              />
                              <label 
                                htmlFor={`featured-only-${post.id}`}
                                className="text-sm cursor-pointer whitespace-nowrap"
                              >
                                Featured only
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>

            <div className="flex justify-between items-center pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                {selectedPosts.length} item{selectedPosts.length !== 1 ? 's' : ''} selected
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={updating}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddToFeatured}
                  disabled={selectedPosts.length === 0 || updating}
                >
                  {updating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    "Add to Featured"
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
