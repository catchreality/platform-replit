import { useState } from 'react';
import { Camera, MapPin, Calendar, Link as LinkIcon, Settings, UserPlus, MessageCircle, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

// Mock user data
const user = {
  name: 'Alex Chen',
  handle: 'alexchen',
  bio: 'Digital artist exploring the intersection of consciousness and technology. Creating immersive experiences that blur the line between reality and imagination.',
  avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
  banner: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&h=400&fit=crop',
  location: 'San Francisco, CA',
  website: 'alexchen.art',
  joinDate: 'March 2023',
  verified: true,
  followers: 12400,
  following: 892,
  connections: 156,
  posts: 234,
};

const posts = [
  {
    id: 1,
    type: 'image',
    content: 'Latest holographic art piece exploring digital consciousness',
    media: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=400&fit=crop',
    likes: 234,
    comments: 45,
    timestamp: '2h ago',
  },
  {
    id: 2,
    type: 'video',
    content: 'Behind the scenes of my latest installation',
    media: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=400&h=400&fit=crop',
    likes: 156,
    comments: 23,
    timestamp: '1d ago',
  },
];

export default function Profile() {
  const [activeTab, setActiveTab] = useState('posts');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Profile Header */}
      <Card className="glass-card glow-hover mb-6">
        {/* Banner */}
        <div className="relative h-48 rounded-t-2xl overflow-hidden">
          <img
            src={user.banner}
            alt="Profile banner"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <Button
            size="icon"
            className="absolute top-4 right-4 bg-background/80 backdrop-blur-sm"
          >
            <Camera className="h-4 w-4" />
          </Button>
        </div>

        <CardContent className="pt-0">
          {/* Avatar & Basic Info */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between -mt-16 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end sm:space-x-4">
              <div className="relative">
                <Avatar className="h-32 w-32 border-4 border-background">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="text-xl">{user.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                </Avatar>
                <Button
                  size="icon"
                  className="absolute bottom-2 right-2 h-8 w-8 bg-primary"
                >
                  <Camera className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="mt-4 sm:mt-0 sm:mb-4">
                <div className="flex items-center space-x-2">
                  <h1 className="text-2xl font-bold">{user.name}</h1>
                  {user.verified && (
                    <Badge className="bg-primary">✓</Badge>
                  )}
                </div>
                <p className="text-muted-foreground">@{user.handle}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2 mt-4 sm:mt-0 sm:mb-4">
              <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="glass-card border-border/50">
                    <Settings className="h-4 w-4 mr-2" />
                    Edit Profile
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-card">
                  <DialogHeader>
                    <DialogTitle>Edit Profile</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Display Name</Label>
                      <Input id="name" defaultValue={user.name} />
                    </div>
                    <div>
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea id="bio" defaultValue={user.bio} />
                    </div>
                    <div>
                      <Label htmlFor="location">Location</Label>
                      <Input id="location" defaultValue={user.location} />
                    </div>
                    <div>
                      <Label htmlFor="website">Website</Label>
                      <Input id="website" defaultValue={user.website} />
                    </div>
                    <Button className="w-full bg-gradient-orb">
                      Save Changes
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              
              <Button className="bg-gradient-orb text-primary-foreground">
                <UserPlus className="h-4 w-4 mr-2" />
                Follow
              </Button>
              
              <Button variant="outline" className="glass-card border-border/50">
                <MessageCircle className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Bio & Details */}
          <div className="mt-6 space-y-4">
            <p className="text-foreground">{user.bio}</p>
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              {user.location && (
                <div className="flex items-center space-x-1">
                  <MapPin className="h-4 w-4" />
                  <span>{user.location}</span>
                </div>
              )}
              {user.website && (
                <div className="flex items-center space-x-1">
                  <LinkIcon className="h-4 w-4" />
                  <a href={`https://${user.website}`} className="text-primary hover:underline">
                    {user.website}
                  </a>
                </div>
              )}
              <div className="flex items-center space-x-1">
                <Calendar className="h-4 w-4" />
                <span>Joined {user.joinDate}</span>
              </div>
            </div>

            {/* Stats */}
            <div className="flex space-x-6 pt-4 border-t border-border/30">
              <div className="text-center">
                <div className="font-bold text-lg">{formatNumber(user.posts)}</div>
                <div className="text-sm text-muted-foreground">Posts</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{formatNumber(user.followers)}</div>
                <div className="text-sm text-muted-foreground">Followers</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{formatNumber(user.following)}</div>
                <div className="text-sm text-muted-foreground">Following</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{formatNumber(user.connections)}</div>
                <div className="text-sm text-muted-foreground">Connections</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="glass-card w-full justify-start">
          <TabsTrigger value="posts">Posts</TabsTrigger>
          <TabsTrigger value="media">Media</TabsTrigger>
          <TabsTrigger value="followers">Followers</TabsTrigger>
          <TabsTrigger value="following">Following</TabsTrigger>
          <TabsTrigger value="connections">Connections</TabsTrigger>
          <TabsTrigger value="channel">Channel</TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="space-y-4 mt-6">
          {posts.map((post) => (
            <Card key={post.id} className="glass-card glow-hover">
              <CardContent className="pt-6">
                <div className="flex items-start space-x-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback>{user.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold">{user.name}</h4>
                        <p className="text-sm text-muted-foreground">@{user.handle} • {post.timestamp}</p>
                      </div>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="mt-2 mb-4">{post.content}</p>
                    <div className="rounded-xl overflow-hidden mb-4">
                      <img
                        src={post.media}
                        alt="Post media"
                        className="w-full h-64 object-cover interactive"
                      />
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <span>{formatNumber(post.likes)} likes</span>
                      <span>{formatNumber(post.comments)} comments</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="media" className="mt-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {posts.map((post) => (
              <Card key={post.id} className="glass-card glow-hover aspect-square overflow-hidden">
                <img
                  src={post.media}
                  alt="Media post"
                  className="w-full h-full object-cover interactive"
                />
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="followers" className="mt-6">
          <Card className="glass-card text-center py-12">
            <CardContent>
              <p className="text-muted-foreground">Followers list will appear here</p>
              <p className="text-sm text-muted-foreground mt-2">Connect to Supabase to enable social features</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="following" className="mt-6">
          <Card className="glass-card text-center py-12">
            <CardContent>
              <p className="text-muted-foreground">Following list will appear here</p>
              <p className="text-sm text-muted-foreground mt-2">Connect to Supabase to enable social features</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="connections" className="mt-6">
          <Card className="glass-card text-center py-12">
            <CardContent>
              <p className="text-muted-foreground">Connections list will appear here</p>
              <p className="text-sm text-muted-foreground mt-2">Connect to Supabase to enable social features</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="channel" className="mt-6">
          <Card className="glass-card text-center py-12">
            <CardContent>
              <p className="text-muted-foreground">Channel content and subscription options</p>
              <p className="text-sm text-muted-foreground mt-2">Connect to Supabase to enable monetization features</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}