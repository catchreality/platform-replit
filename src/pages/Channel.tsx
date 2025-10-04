import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Music, Play } from "lucide-react";
import { toast } from "sonner";

interface Channel {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  group_name: string;
  user_id: string;
}

interface Post {
  id: string;
  title: string | null;
  body: string | null;
  media_url: string | null;
  thumbnail_url: string | null;
  type: string;
  content_type: string | null;
  is_360: boolean | null;
  created_at: string;
  author_id: string;
}

const Channel = () => {
  const { channelId } = useParams<{ channelId: string }>();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (channelId) {
      loadChannel();
      loadPosts();
    }
  }, [channelId]);

  const loadChannel = async () => {
    const { data, error } = await supabase
      .from("channels")
      .select("*")
      .eq("id", channelId)
      .single();

    if (error) {
      console.error("Error loading channel:", error);
      toast.error("Failed to load channel");
      return;
    }

    setChannel(data);
  };

  const loadPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("channel_id", channelId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading posts:", error);
      toast.error("Failed to load content");
      return;
    }

    setPosts(data || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Channel not found</p>
      </div>
    );
  }

  const videoPosts = posts.filter(post => post.type === 'video' && !post.is_360);
  const musicPosts = posts.filter(post => post.type === 'music');
  const immersivePosts = posts.filter(post => post.is_360);
  const textPosts = posts.filter(post => post.type === 'text' || post.type === 'image');

  return (
    <div className="min-h-screen pb-20">
      {/* Banner */}
      {channel.banner_url && (
        <div className="w-full h-48 sm:h-64 relative">
          <img
            src={channel.banner_url}
            alt="Channel banner"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Channel Info */}
      <div className="container mx-auto px-4 -mt-16 relative z-10">
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 mb-6">
          <Avatar className="h-32 w-32 border-4 border-background">
            <AvatarImage src={channel.avatar_url || undefined} />
            <AvatarFallback className="text-3xl">
              {channel.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="text-center sm:text-left flex-1">
            <h1 className="text-3xl font-bold">{channel.name}</h1>
            <p className="text-muted-foreground">{channel.group_name}</p>
            {channel.description && (
              <p className="mt-2 text-sm">{channel.description}</p>
            )}
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="all">All Content</TabsTrigger>
            <TabsTrigger value="videos">Videos</TabsTrigger>
            <TabsTrigger value="music">Music</TabsTrigger>
            <TabsTrigger value="immersive">Immersive</TabsTrigger>
            <TabsTrigger value="posts">Posts</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4 mt-6">
            {posts.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No content uploaded yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {posts.map((post) => (
                  <Card key={post.id} className="overflow-hidden">
                    <CardContent className="p-0">
                      <div 
                        className="relative cursor-pointer group"
                        onClick={() => {
                          if (post.media_url) {
                            window.open(`/watch?video=${post.id}`, '_blank');
                          }
                        }}
                      >
                        {post.thumbnail_url ? (
                          <img
                            src={post.thumbnail_url}
                            alt={post.title || "Content"}
                            className="w-full h-48 object-cover"
                          />
                        ) : (
                          <div className="w-full h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                            <Play className="h-12 w-12 text-primary" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Play className="h-16 w-16 text-white" />
                        </div>
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold line-clamp-2">{post.title || "Untitled"}</h3>
                        <p className="text-sm text-muted-foreground capitalize mt-1">{post.type}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="videos" className="mt-6">
            {videoPosts.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No videos uploaded yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {videoPosts.map((post) => (
                  <Card key={post.id} className="overflow-hidden">
                    <CardContent className="p-0">
                      <div 
                        className="relative cursor-pointer group"
                        onClick={() => window.open(`/watch?video=${post.id}`, '_blank')}
                      >
                        {post.thumbnail_url ? (
                          <img
                            src={post.thumbnail_url}
                            alt={post.title || "Video"}
                            className="w-full h-48 object-cover"
                          />
                        ) : (
                          <div className="w-full h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                            <Play className="h-12 w-12 text-primary" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Play className="h-16 w-16 text-white" />
                        </div>
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold line-clamp-2">{post.title || "Untitled"}</h3>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="music" className="mt-6">
            {musicPosts.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No music uploaded yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {musicPosts.map((post) => (
                  <Card key={post.id}>
                    <CardContent className="p-4">
                      <div className="relative w-full aspect-square mb-2">
                        {post.thumbnail_url ? (
                          <img
                            src={post.thumbnail_url}
                            alt={post.title || "Music"}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 rounded-lg flex items-center justify-center">
                            <Music className="h-16 w-16 text-primary" />
                          </div>
                        )}
                      </div>
                      <h3 className="font-semibold mb-2">{post.title || "Untitled"}</h3>
                      {post.media_url && (
                        <audio controls className="w-full">
                          <source src={post.media_url} />
                        </audio>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="immersive" className="mt-6">
            {immersivePosts.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No immersive content uploaded yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {immersivePosts.map((post) => (
                  <Card key={post.id} className="overflow-hidden">
                    <CardContent className="p-0">
                      <div 
                        className="relative cursor-pointer group"
                        onClick={() => window.open(`/watch?video=${post.id}`, '_blank')}
                      >
                        {post.thumbnail_url ? (
                          <img
                            src={post.thumbnail_url}
                            alt={post.title || "360 Content"}
                            className="w-full h-48 object-cover"
                          />
                        ) : (
                          <div className="w-full h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                            <Play className="h-12 w-12 text-primary" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Play className="h-16 w-16 text-white" />
                        </div>
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold line-clamp-2">{post.title || "Untitled"}</h3>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="posts" className="space-y-4 mt-6">
            {textPosts.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No posts yet
                </CardContent>
              </Card>
            ) : (
              textPosts.map((post) => (
                <Card key={post.id}>
                  <CardContent className="p-6">
                    {post.title && <h2 className="text-2xl font-bold mb-4">{post.title}</h2>}
                    {post.body && <p className="whitespace-pre-wrap mb-4">{post.body}</p>}
                    {post.media_url && (post.type === 'image' || post.type === 'text') && (
                      <img
                        src={post.media_url}
                        alt="Post media"
                        className="w-full rounded-lg"
                      />
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Channel;
