import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Share, MoreHorizontal, Filter, TrendingUp, UserPlus, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Mock data for the feed
const feedPosts = [
  {
    id: 1,
    author: {
      name: 'Alex Chen',
      handle: '@alexchen',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
      verified: true,
    },
    content: 'Just dropped my latest holographic art piece! The interplay of light and digital consciousness is mind-blowing 🌟',
    media: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&h=400&fit=crop',
    type: 'image',
    timestamp: '2h ago',
    likes: 234,
    comments: 45,
    shares: 12,
    category: 'Art',
  },
  {
    id: 2,
    author: {
      name: 'Maya Rodriguez',
      handle: '@mayarod',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b723b6d3?w=400&h=400&fit=crop&crop=face',
      verified: false,
    },
    content: 'New music video exploring themes of digital identity and connection. What does it mean to be human in a digital world?',
    media: null,
    type: 'text',
    timestamp: '4h ago',
    likes: 156,
    comments: 23,
    shares: 8,
    category: 'Music',
  },
  {
    id: 3,
    author: {
      name: 'Digital Collective',
      handle: '@digitalcollective',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop&crop=face',
      verified: true,
    },
    content: 'Live streaming from our virtual studio space tonight! Join us as we explore the intersection of AI and creativity.',
    media: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=600&h=400&fit=crop',
    type: 'video',
    timestamp: '6h ago',
    likes: 789,
    comments: 123,
    shares: 45,
    category: 'Technology',
  },
];

const trendingTopics = [
  '#DigitalArt',
  '#HolographicDesign', 
  '#VirtualReality',
  '#AICreativity',
  '#FutureMusic',
];

export default function Home() {
  const [activeTab, setActiveTab] = useState('for-you');
  const [sortBy, setSortBy] = useState('recent');

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gradient mb-2">
          Welcome to Digital Self
        </h1>
        <p className="text-muted-foreground mb-4">
          Discover, create, and connect in the digital frontier
        </p>
        <div className="flex items-center space-x-4">
          <Link to="/auth">
            <Button className="bg-gradient-orb">
              <UserPlus className="h-4 w-4 mr-2" />
              Join Digital Self
            </Button>
          </Link>
          <Link to="/auth">
            <Button variant="outline" className="glass-card border-border/50">
              <LogIn className="h-4 w-4 mr-2" />
              Sign In
            </Button>
          </Link>
        </div>
      </div>

      {/* Feed Controls */}
      <div className="mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex items-center justify-between mb-4">
            <TabsList className="glass-card">
              <TabsTrigger value="for-you" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                For You
              </TabsTrigger>
              <TabsTrigger value="following" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                Following
              </TabsTrigger>
              <TabsTrigger value="connections" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                Connections
              </TabsTrigger>
            </TabsList>

            <div className="flex items-center space-x-2">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-32 glass-card border-border/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Recent</SelectItem>
                  <SelectItem value="popular">Popular</SelectItem>
                  <SelectItem value="trending">Trending</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" className="glass-card border-border/50">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <TabsContent value="for-you" className="space-y-6">
            {/* Trending Section */}
            <Card className="glass-card glow-hover">
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">Trending Now</h3>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {trendingTopics.map((topic) => (
                    <Badge
                      key={topic}
                      variant="secondary"
                      className="interactive cursor-pointer bg-muted/50 hover:bg-primary hover:text-primary-foreground"
                    >
                      {topic}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Feed Posts */}
            {feedPosts.map((post) => (
              <Card key={post.id} className="glass-card glow-hover">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={post.author.avatar} alt={post.author.name} />
                        <AvatarFallback>{post.author.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-semibold">{post.author.name}</h4>
                          {post.author.verified && (
                            <Badge className="h-4 w-4 p-0 bg-primary">✓</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{post.author.handle} • {post.timestamp}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="text-xs">
                        {post.category}
                      </Badge>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground mb-4">{post.content}</p>
                  
                  {post.media && (
                    <div className="rounded-xl overflow-hidden mb-4">
                      <img
                        src={post.media}
                        alt="Post media"
                        className="w-full h-64 object-cover interactive"
                      />
                    </div>
                  )}

                  {/* Post Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-border/30">
                    <div className="flex items-center space-x-6">
                      <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-red-500 transition-colors">
                        <Heart className="h-4 w-4 mr-2" />
                        {formatNumber(post.likes)}
                      </Button>
                      <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary transition-colors">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        {formatNumber(post.comments)}
                      </Button>
                      <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-secondary transition-colors">
                        <Share className="h-4 w-4 mr-2" />
                        {formatNumber(post.shares)}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="following" className="space-y-6">
            <Card className="glass-card text-center py-12">
              <CardContent>
                <p className="text-muted-foreground">Following feed will show posts from users you follow</p>
                <p className="text-sm text-muted-foreground mt-2">Connect with users to see their content here</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="connections" className="space-y-6">
            <Card className="glass-card text-center py-12">
              <CardContent>
                <p className="text-muted-foreground">Connections feed shows posts from your mutual connections</p>
                <p className="text-sm text-muted-foreground mt-2">Build your network to see more content</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}