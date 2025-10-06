import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Eye, MessageSquare, Heart, TrendingUp, Users, FileText } from "lucide-react";
import { Loader2 } from "lucide-react";

interface ChannelAnalyticsProps {
  channelId: string;
}

interface Analytics {
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  postsByType: { type: string; count: number }[];
  recentActivity: { date: string; posts: number; likes: number; comments: number }[];
}

const ChannelAnalytics = ({ channelId }: ChannelAnalyticsProps) => {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, [channelId]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      // Get all posts for this channel
      const { data: posts, error: postsError } = await supabase
        .from("posts")
        .select("id, type, content_type, created_at, like_count, comment_count")
        .eq("channel_id", channelId);

      if (postsError) throw postsError;

      // Calculate total likes and comments
      const totalLikes = posts?.reduce((sum, post) => sum + (post.like_count || 0), 0) || 0;
      const totalComments = posts?.reduce((sum, post) => sum + (post.comment_count || 0), 0) || 0;

      // Group posts by type
      const postsByType = posts?.reduce((acc: { type: string; count: number }[], post) => {
        const type = post.content_type || post.type || 'other';
        const existing = acc.find(item => item.type === type);
        if (existing) {
          existing.count++;
        } else {
          acc.push({ type, count: 1 });
        }
        return acc;
      }, []) || [];

      // Calculate recent activity (last 7 days)
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      const activityByDay = new Map<string, { posts: number; likes: number; comments: number }>();
      
      // Initialize all 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateKey = date.toISOString().split('T')[0];
        activityByDay.set(dateKey, { posts: 0, likes: 0, comments: 0 });
      }

      // Fill in actual data
      posts?.forEach(post => {
        const postDate = new Date(post.created_at);
        if (postDate >= sevenDaysAgo) {
          const dateKey = postDate.toISOString().split('T')[0];
          const activity = activityByDay.get(dateKey);
          if (activity) {
            activity.posts++;
            activity.likes += post.like_count || 0;
            activity.comments += post.comment_count || 0;
          }
        }
      });

      const recentActivity = Array.from(activityByDay.entries()).map(([date, data]) => ({
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        ...data
      }));

      setAnalytics({
        totalPosts: posts?.length || 0,
        totalLikes,
        totalComments,
        postsByType,
        recentActivity
      });
    } catch (error) {
      console.error("Error loading analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Failed to load analytics
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Posts</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalPosts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Content uploaded to channel
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Likes</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalLikes}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Across all posts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Comments</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalComments}</div>
            <p className="text-xs text-muted-foreground mt-1">
              User engagement
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Engagement</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.totalPosts > 0 
                ? ((analytics.totalLikes + analytics.totalComments) / analytics.totalPosts).toFixed(1)
                : '0'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Per post
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Content by Type</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.postsByType.length > 0 ? (
              <ChartContainer
                config={{
                  count: {
                    label: "Posts",
                    color: "hsl(var(--primary))",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.postsByType}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="type" 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--foreground))' }}
                    />
                    <YAxis 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--foreground))' }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No content data available
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activity (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.recentActivity.some(day => day.posts > 0 || day.likes > 0 || day.comments > 0) ? (
              <ChartContainer
                config={{
                  posts: {
                    label: "Posts",
                    color: "hsl(var(--primary))",
                  },
                  likes: {
                    label: "Likes",
                    color: "hsl(var(--chart-2))",
                  },
                  comments: {
                    label: "Comments",
                    color: "hsl(var(--chart-3))",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.recentActivity}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--foreground))' }}
                    />
                    <YAxis 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--foreground))' }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line type="monotone" dataKey="posts" stroke="hsl(var(--primary))" strokeWidth={2} />
                    <Line type="monotone" dataKey="likes" stroke="hsl(var(--chart-2))" strokeWidth={2} />
                    <Line type="monotone" dataKey="comments" stroke="hsl(var(--chart-3))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No activity in the last 7 days
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Performing Posts</CardTitle>
        </CardHeader>
        <CardContent>
          <TopPostsList channelId={channelId} />
        </CardContent>
      </Card>
    </div>
  );
};

const TopPostsList = ({ channelId }: { channelId: string }) => {
  const [topPosts, setTopPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTopPosts();
  }, [channelId]);

  const loadTopPosts = async () => {
    const { data, error } = await supabase
      .from("posts")
      .select("id, title, body, like_count, comment_count, created_at")
      .eq("channel_id", channelId)
      .order("like_count", { ascending: false })
      .limit(5);

    if (!error && data) {
      setTopPosts(data);
    }
    setLoading(false);
  };

  if (loading) {
    return <div className="text-center py-4"><Loader2 className="h-6 w-6 animate-spin inline" /></div>;
  }

  if (topPosts.length === 0) {
    return <div className="text-center py-4 text-muted-foreground">No posts yet</div>;
  }

  return (
    <div className="space-y-3">
      {topPosts.map((post, index) => (
        <div key={post.id} className="flex items-center gap-3 p-3 border rounded-lg">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
            {index + 1}
          </div>
          <div className="flex-1">
            <h4 className="font-medium">{post.title || "Untitled"}</h4>
            {post.body && <p className="text-sm text-muted-foreground line-clamp-1">{post.body}</p>}
          </div>
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-1">
              <Heart className="h-4 w-4" />
              <span>{post.like_count || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageSquare className="h-4 w-4" />
              <span>{post.comment_count || 0}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ChannelAnalytics;
