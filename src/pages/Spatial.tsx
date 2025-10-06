import { useState, useRef, useEffect } from 'react';
import { Map, Upload, Layers, Filter, Globe, Pin, Box, Users, Star, MapPin, Trash2, ExternalLink, Edit, ChevronDown } from 'lucide-react';
import MapboxMap from '@/components/MapboxMap';
import { ThreeJSRoom } from '@/components/ThreeJSRoom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import EditHotspotDialog from '@/components/EditHotspotDialog';
import CreateHotspotDialog from '@/components/CreateHotspotDialog';
import ProfileViewer from '@/components/ProfileViewer';

interface Hotspot {
  id: string;
  lat: number;
  lng: number;
  title: string;
  description?: string;
  content_type: string;
  media_url?: string;
  color?: string;
  is_360?: boolean;
  author_id: string;
  link_profile?: boolean;
  created_at?: string;
  updated_at?: string;
  author_profile?: {
    display_name?: string;
    handle: string;
    avatar_url?: string;
    user_id?: string;
  };
}

// Mock spatial content data
const spatialContent = [
  {
    id: 1,
    title: 'Holographic Art Gallery',
    creator: {
      name: 'Alex Chen',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
    },
    type: '3D Model',
    location: { lat: 37.7749, lng: -122.4194, name: 'San Francisco, CA' },
    preview: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&h=200&fit=crop',
    category: 'Art',
    likes: 234,
    views: 1200,
    fileSize: '15.2 MB',
  },
  {
    id: 2,
    title: 'Virtual Concert Space',
    creator: {
      name: 'Maya Rodriguez',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b723b6d3?w=400&h=400&fit=crop&crop=face',
    },
    type: 'Environment',
    location: { lat: 40.7128, lng: -74.0060, name: 'New York, NY' },
    preview: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop',
    category: 'Music',
    likes: 567,
    views: 3400,
    fileSize: '45.8 MB',
  },
  {
    id: 3,
    title: 'Digital Sculpture Garden',
    creator: {
      name: 'Digital Collective',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop&crop=face',
    },
    type: 'Interactive',
    location: { lat: 51.5074, lng: -0.1278, name: 'London, UK' },
    preview: 'https://images.unsplash.com/photo-1592478411213-6153e4ebc696?w=300&h=200&fit=crop',
    category: 'Interactive',
    likes: 890,
    views: 5600,
    fileSize: '32.1 MB',
  },
];

export default function Spatial() {
  const [mapView, setMapView] = useState('map');
  const [proximityRadius, setProximityRadius] = useState([50]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['All']);
  const [categoryMatchMode, setCategoryMatchMode] = useState<'any' | 'all'>('any');
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [selectedUserFilter, setSelectedUserFilter] = useState('All');
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [user, setUser] = useState<any>(null);
  const { toast } = useToast();
  const { isAdmin } = useIsAdmin();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingHotspot, setEditingHotspot] = useState<Hotspot | null>(null);
  const [isProfileViewerOpen, setIsProfileViewerOpen] = useState(false);
  const [currentProfileId, setCurrentProfileId] = useState('');
  const [currentHotspotMedia, setCurrentHotspotMedia] = useState('');
  const [currentHotspotTitle, setCurrentHotspotTitle] = useState('');
  const [currentHotspotDescription, setCurrentHotspotDescription] = useState('');
  const [createHotspotCoords, setCreateHotspotCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadHotspots();
    }
  }, [user, selectedUserFilter, selectedCategories, categoryMatchMode]);

  const loadUser = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    
    if (authUser) {
      setUser(authUser);
    } else {
      // For demo purposes, find a demo profile
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .limit(1);
      
      if (profiles && profiles.length > 0) {
        setUser({ id: profiles[0].user_id });
      }
    }
  };

  const loadHotspots = async () => {
    try {
      let query = supabase
        .from('hotspots')
        .select('*')
        .order('created_at', { ascending: false });

      // Apply user filter
      if (user && selectedUserFilter !== 'All') {
        if (selectedUserFilter === 'Me') {
          query = query.eq('author_id', user.id);
        } else if (selectedUserFilter === 'Connections') {
          // Get connected users
          const { data: connections } = await supabase
            .from('connections')
            .select('requester_id, recipient_id')
            .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)
            .eq('status', 'accepted');
          
          const connectedUserIds = connections?.map(conn => 
            conn.requester_id === user.id ? conn.recipient_id : conn.requester_id
          ) || [];
          
          if (connectedUserIds.length > 0) {
            query = query.in('author_id', connectedUserIds);
          } else {
            setHotspots([]);
            return;
          }
        } else if (selectedUserFilter === 'Following') {
          // Get following users
          const { data: following } = await supabase
            .from('follows')
            .select('following_id')
            .eq('follower_id', user.id);
          
          const followingIds = following?.map(f => f.following_id) || [];
          
          if (followingIds.length > 0) {
            query = query.in('author_id', followingIds);
          } else {
            setHotspots([]);
            return;
          }
        } else if (selectedUserFilter === 'Followers') {
          // Get followers
          const { data: followers } = await supabase
            .from('follows')
            .select('follower_id')
            .eq('following_id', user.id);
          
          const followerIds = followers?.map(f => f.follower_id) || [];
          
          if (followerIds.length > 0) {
            query = query.in('author_id', followerIds);
          } else {
            setHotspots([]);
            return;
          }
        }
      }

      const { data, error } = await query;

      if (error) throw error;
      
      // Fetch profiles for all unique author_ids
      if (data && data.length > 0) {
        const authorIds = [...new Set(data.map(h => h.author_id))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, display_name, handle, avatar_url')
          .in('user_id', authorIds);
        
        // Map profiles to hotspots
        const hotspotsWithProfiles = data.map(hotspot => ({
          ...hotspot,
          author_profile: profiles?.find(p => p.user_id === hotspot.author_id)
        }));
        
        // Apply category filtering (client-side for multi-select with AND/OR logic)
        let filteredData = hotspotsWithProfiles;
        if (!selectedCategories.includes('All') && selectedCategories.length > 0) {
          if (categoryMatchMode === 'any') {
            // Show hotspots that have ANY of the selected categories
            filteredData = filteredData.filter(hotspot => 
              !hotspot.content_type || selectedCategories.some(cat => 
                hotspot.content_type?.toLowerCase().includes(cat.toLowerCase())
              )
            );
          } else {
            // Show hotspots that have ALL of the selected categories
            filteredData = filteredData.filter(hotspot => 
              selectedCategories.every(cat => 
                hotspot.content_type?.toLowerCase().includes(cat.toLowerCase())
              )
            );
          }
        }
        
        setHotspots(filteredData);
      } else {
        setHotspots([]);
      }
    } catch (error) {
      console.error('Error loading hotspots:', error);
      toast({
        title: "Error",
        description: "Failed to load hotspots",
        variant: "destructive",
      });
    }
  };

  const handleAddHotspot = async (hotspot: {
    lat: number;
    lng: number;
    title: string;
    description?: string;
    contentType: string;
    mediaUrl?: string;
    color?: string;
    is360?: boolean;
    linkProfile?: boolean;
  }) => {
    if (!user) {
      toast({
        title: "Error",
        description: "You need to be logged in to create hotspots",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('hotspots')
        .insert({
          lat: hotspot.lat,
          lng: hotspot.lng,
          title: hotspot.title,
          description: hotspot.description,
          content_type: hotspot.contentType,
          media_url: hotspot.mediaUrl,
          color: hotspot.color || '#00FFFF',
          is_360: hotspot.is360 || false,
          author_id: user.id,
          link_profile: hotspot.linkProfile || false,
        })
        .select()
        .single();

      if (error) throw error;

      // Add the new hotspot to local state
      setHotspots(prev => [data, ...prev]);

      toast({
        title: "Hotspot Created",
        description: "Your spatial content has been added to the map",
      });
    } catch (error) {
      console.error('Error creating hotspot:', error);
      toast({
        title: "Error",
        description: "Failed to create hotspot",
        variant: "destructive",
      });
    }
  };

  const handleDeleteHotspot = async (hotspotId: string) => {
    if (!user) {
      toast({
        title: "Error",
        description: "You need to be logged in to delete hotspots",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('hotspots')
        .delete()
        .eq('id', hotspotId)
        .eq('author_id', user.id);

      if (error) throw error;

      setHotspots(prev => prev.filter(hotspot => hotspot.id !== hotspotId));

      toast({
        title: "Hotspot Deleted",
        description: "Your spatial content has been removed",
      });
    } catch (error) {
      console.error('Error deleting hotspot:', error);
      toast({
        title: "Error",
        description: "Failed to delete hotspot",
        variant: "destructive",
      });
    }
  };

  const handleEditHotspot = (hotspotId: string) => {
    const hotspot = hotspots.find(h => h.id === hotspotId);
    if (hotspot) {
      setEditingHotspot(hotspot);
      setIsEditDialogOpen(true);
    }
  };

  const handleUpdateHotspot = async (updatedHotspot: {
    id: string;
    title: string;
    description?: string;
    contentType: string;
    mediaUrl?: string;
    color?: string;
    is360?: boolean;
    linkProfile?: boolean;
  }) => {
    if (!user) {
      toast({
        title: "Error",
        description: "You need to be logged in to edit hotspots",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('hotspots')
        .update({
          title: updatedHotspot.title,
          description: updatedHotspot.description,
          content_type: updatedHotspot.contentType,
          media_url: updatedHotspot.mediaUrl,
          color: updatedHotspot.color,
          is_360: updatedHotspot.is360,
          link_profile: updatedHotspot.linkProfile,
        })
        .eq('id', updatedHotspot.id)
        .eq('author_id', user.id);

      if (error) throw error;

      setHotspots(prev => prev.map(h => 
        h.id === updatedHotspot.id 
          ? { 
              ...h, 
              title: updatedHotspot.title,
              description: updatedHotspot.description,
              content_type: updatedHotspot.contentType,
              media_url: updatedHotspot.mediaUrl,
              color: updatedHotspot.color,
              is_360: updatedHotspot.is360,
              link_profile: updatedHotspot.linkProfile,
            }
          : h
      ));

      toast({
        title: "Hotspot Updated",
        description: "Your hotspot has been updated",
      });
    } catch (error) {
      console.error('Error updating hotspot:', error);
      toast({
        title: "Error",
        description: "Failed to update hotspot",
        variant: "destructive",
      });
    }
  };

  // Convert hotspots to markers format for MapboxMap
  const markers = [
    ...spatialContent.map(content => ({
      id: content.id.toString(),
      lat: content.location.lat,
      lng: content.location.lng,
      title: content.title,
      color: '#0EA5E9' // Cool blue color
    })),
    {
      id: 'miami-360',
      lat: 25.7617,
      lng: -80.1918,
      title: 'Miami 360° Experience',
      color: '#FF6B35', // Orange color for the special hotspot
      url: 'https://avlfpntlsmdbjwrvyecl.supabase.co/storage/v1/object/sign/ds%20website/boxing%201.jpg?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV8zNzM5ZWE4ZC05YTg2LTQ0NWItOTE2Yi1jOGY3OTg2NDc1ZGMiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJkcyB3ZWJzaXRlL2JveGluZyAxLmpwZyIsImlhdCI6MTc1ODk3ODQ0MSwiZXhwIjoxNzkwNTE0NDQxfQ.4tN2RFLGJ9s1zM6qcMOioIcQZGgo5GYZOwBaMqWkBe4',
      contentType: 'image',
      is360: true
    },
    ...hotspots.map(hotspot => ({
      id: hotspot.id,
      lat: hotspot.lat,
      lng: hotspot.lng,
      title: hotspot.title,
      color: hotspot.color || '#00FFFF',
      url: hotspot.media_url,
      contentType: hotspot.content_type,
      description: hotspot.description,
      is360: hotspot.is_360 || false,
      authorId: hotspot.author_id,
      hasProfile: !!hotspot.link_profile,
      media_url: hotspot.media_url,
      canDelete: user && (hotspot.author_id === user.id || isAdmin),
      canEdit: user && (hotspot.author_id === user.id || isAdmin),
    }))
  ];

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  const categories = ['All', 'Sport', 'Music', 'Film', 'Documentary', 'Art', 'Education', 'Dance', 'Comedy', 'Travel', 'Gaming', 'Technology', 'Showreels', 'Events', 'Corporate', 'Podcasts', 'AI'];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gradient mb-2">
          Spatial Platform
        </h1>
        <p className="text-muted-foreground">
          Discover and share 3D content in real-world locations
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Controls Sidebar */}
        <div className="lg:w-80">
          <Card className="glass-card sticky top-24">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Layers className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">Controls</h3>
                </div>
                
                <Button 
                  size="sm" 
                  className="bg-gradient-orb"
                  onClick={() => {
                    // Set default coordinates (can be updated by clicking on map)
                    setCreateHotspotCoords({ lat: 51.5074, lng: -0.1278 });
                    setIsUploadDialogOpen(true);
                  }}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* View Toggle */}
              <div>
                <Label className="mb-3 block">View Mode</Label>
                <div className="flex space-x-2">
                  <Button
                    variant={mapView === 'map' ? 'default' : 'outline'}
                    onClick={() => setMapView('map')}
                    className="flex-1"
                  >
                    <Map className="h-4 w-4 mr-2" />
                    Map
                  </Button>
                  <Button
                    variant={mapView === '3d' ? 'default' : 'outline'}
                    onClick={() => setMapView('3d')}
                    className="flex-1"
                  >
                    <Box className="h-4 w-4 mr-2" />
                    3D Room
                  </Button>
                </div>
                
                {/* Spatial Web Buttons */}
                <div className="flex flex-col space-y-2 mt-4">
                  <Button
                    variant="outline"
                    onClick={() => window.open('https://worldcomposer.com/profile', '_blank')}
                    className="w-full"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Create Spatial Profile
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => window.open('https://worldcomposer.com/boxing', '_blank')}
                    className="w-full"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Enter Spatial Web
                  </Button>
                </div>
              </div>

              {/* Proximity Filter */}
              <div>
                <Label className="mb-3 block">
                  Proximity Radius: {proximityRadius[0]} km
                </Label>
                <Slider
                  value={proximityRadius}
                  onValueChange={setProximityRadius}
                  max={100}
                  min={1}
                  step={1}
                  className="w-full"
                />
              </div>

              {/* User Filter */}
              <div>
                <Label className="mb-3 block">Show Hotspots From</Label>
                <div className="flex flex-wrap gap-2">
                  {['All', 'Me', 'Connections', 'Following', 'Followers'].map((filter) => (
                    <Badge
                      key={filter}
                      variant={selectedUserFilter === filter ? "default" : "outline"}
                      className={`cursor-pointer interactive ${
                        selectedUserFilter === filter 
                          ? 'bg-primary text-primary-foreground' 
                          : 'hover:bg-primary hover:text-primary-foreground'
                      }`}
                      onClick={() => setSelectedUserFilter(filter)}
                    >
                      {filter}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Category Filter */}
              <Collapsible
                open={isCategoryOpen}
                onOpenChange={setIsCategoryOpen}
              >
                <div className="space-y-3">
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      className="w-full justify-between p-0 hover:bg-transparent"
                      onDoubleClick={() => setIsCategoryOpen(!isCategoryOpen)}
                    >
                      <Label className="cursor-pointer">
                        Categories {selectedCategories.length > 0 && !selectedCategories.includes('All') && 
                          <span className="text-primary">({selectedCategories.length})</span>
                        }
                      </Label>
                      <ChevronDown className={`h-4 w-4 transition-transform ${isCategoryOpen ? 'rotate-180' : ''}`} />
                    </Button>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent className="space-y-3">
                    {/* AND/OR Toggle */}
                    {selectedCategories.length > 1 && !selectedCategories.includes('All') && (
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                        <span className="text-sm text-muted-foreground">Match mode:</span>
                        <div className="flex gap-1">
                          <Button
                            variant={categoryMatchMode === 'any' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setCategoryMatchMode('any')}
                            className="h-7 text-xs"
                          >
                            ANY
                          </Button>
                          <Button
                            variant={categoryMatchMode === 'all' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setCategoryMatchMode('all')}
                            className="h-7 text-xs"
                          >
                            ALL
                          </Button>
                        </div>
                      </div>
                    )}
                    
                    {/* Category badges */}
                    <div className="flex flex-wrap gap-2">
                      {categories.map((category) => {
                        const isSelected = selectedCategories.includes(category);
                        return (
                          <Badge
                            key={category}
                            variant={isSelected ? "default" : "outline"}
                            className={`cursor-pointer interactive ${
                              isSelected 
                                ? 'bg-primary text-primary-foreground' 
                                : 'hover:bg-primary hover:text-primary-foreground'
                            }`}
                            onClick={() => {
                              if (category === 'All') {
                                setSelectedCategories(['All']);
                              } else {
                                setSelectedCategories(prev => {
                                  const newCategories = prev.filter(c => c !== 'All');
                                  if (isSelected) {
                                    const filtered = newCategories.filter(c => c !== category);
                                    return filtered.length === 0 ? ['All'] : filtered;
                                  } else {
                                    return [...newCategories, category];
                                  }
                                });
                              }
                            }}
                          >
                            {category}
                          </Badge>
                        );
                      })}
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>

              {/* Nearby Content */}
              <div>
                <Label className="mb-3 block">Nearby Content</Label>
                <div className="space-y-3">
                  {spatialContent.slice(0, 3).map((content) => (
                    <Card key={content.id} className="glass-card cursor-pointer hover:bg-muted/20 transition-colors">
                      <CardContent className="p-3">
                        <div className="flex items-center space-x-3">
                          <img
                            src={content.preview}
                            alt={content.title}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm truncate">{content.title}</h4>
                            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                              <Pin className="h-3 w-3" />
                              <span className="truncate">{content.location.name}</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Area */}
        <div className="flex-1">
          {mapView === 'map' ? (
            /* Map View */
            <MapboxMap 
              ref={mapRef}
              markers={markers}
              onLocationSelect={(lat, lng) => {
                console.log('Selected location:', lat, lng);
              }}
              onAddHotspot={handleAddHotspot}
              onDeleteHotspot={handleDeleteHotspot}
              onEditHotspot={handleEditHotspot}
            />
          ) : (
            /* 3D Room View */
            <Card className="glass-card">
              <ThreeJSRoom />
            </Card>
          )}

          {/* User Hotspots Grid */}
          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-4">Your Hotspots ({hotspots.length} total)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {hotspots.map((hotspot) => (
                <Card 
                  key={hotspot.id} 
                  className="glass-card p-4 cursor-pointer hover:bg-muted/20 transition-colors"
                  onClick={() => {
                    if (mapView === 'map' && mapRef.current?.flyTo) {
                      mapRef.current.flyTo(hotspot.lat, hotspot.lng, 15);
                    }
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div 
                      className="w-3 h-3 rounded-full flex-shrink-0 mt-2"
                      style={{ backgroundColor: hotspot.color || '#00FFFF' }}
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate">{hotspot.title}</h4>
                      {hotspot.description && (
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {hotspot.description}
                        </p>
                      )}
                      
                      {/* Author Info */}
                      {hotspot.author_profile && (
                        <div className="flex items-center gap-2 mt-2">
                          <Avatar className="h-5 w-5">
                            <AvatarImage 
                              src={hotspot.author_profile.avatar_url} 
                              alt={hotspot.author_profile.display_name || hotspot.author_profile.handle} 
                            />
                            <AvatarFallback className="text-xs">
                              {(hotspot.author_profile.display_name || hotspot.author_profile.handle).charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs text-muted-foreground truncate">
                            {hotspot.author_profile.display_name || hotspot.author_profile.handle}
                          </span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-xs">
                          {hotspot.content_type}
                        </Badge>
                        {hotspot.is_360 && (
                          <Badge variant="outline" className="text-xs bg-primary/10">
                            360°
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        <span>{hotspot.lat.toFixed(4)}, {hotspot.lng.toFixed(4)}</span>
                      </div>
                    </div>
                    {user && (hotspot.author_id === user.id || isAdmin) && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditHotspot(hotspot.id);
                          }}
                          className="hover:bg-primary/10 p-2"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteHotspot(hotspot.id);
                          }}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 p-2"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
              
              {hotspots.length === 0 && (
                <div className="col-span-full text-center py-8">
                  <MapPin className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                  <p className="text-muted-foreground">
                    No hotspots yet. Double-click on the map to create your first spatial content!
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Demo Content Grid */}
          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-4">Spatial Content</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {spatialContent.map((content) => (
                <Card key={content.id} className="glass-card glow-hover cursor-pointer">
                  <div className="relative">
                    <img
                      src={content.preview}
                      alt={content.title}
                      className="w-full h-40 object-cover rounded-t-2xl"
                    />
                    <Badge className="absolute top-2 left-2 bg-background/80 text-foreground">
                      {content.type}
                    </Badge>
                    <Badge className="absolute top-2 right-2 bg-background/80 text-foreground text-xs">
                      {content.fileSize}
                    </Badge>
                  </div>
                  
                  <CardContent className="p-4">
                    <h4 className="font-semibold mb-2 truncate">{content.title}</h4>
                    
                    <div className="flex items-center space-x-2 mb-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={content.creator.avatar} alt={content.creator.name} />
                        <AvatarFallback className="text-xs">
                          {content.creator.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium truncate">{content.creator.name}</span>
                    </div>

                    <div className="flex items-center space-x-1 mb-2 text-xs text-muted-foreground">
                      <Pin className="h-3 w-3" />
                      <span className="truncate">{content.location.name}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-1">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          <span>{formatNumber(content.likes)}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Users className="h-3 w-3" />
                          <span>{formatNumber(content.views)}</span>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {content.category}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <EditHotspotDialog
        isOpen={isEditDialogOpen}
        onClose={() => {
          setIsEditDialogOpen(false);
          setEditingHotspot(null);
        }}
        onEditHotspot={handleUpdateHotspot}
        hotspot={editingHotspot}
      />
      
      <CreateHotspotDialog
        isOpen={isUploadDialogOpen}
        onClose={() => {
          setIsUploadDialogOpen(false);
          setCreateHotspotCoords(null);
        }}
        onCreateHotspot={handleAddHotspot}
        coordinates={createHotspotCoords || { lat: 51.5074, lng: -0.1278 }}
      />
      
      <ProfileViewer
        isOpen={isProfileViewerOpen}
        onClose={() => setIsProfileViewerOpen(false)}
        profileId={currentProfileId}
        hotspotMedia={currentHotspotMedia}
        hotspotTitle={currentHotspotTitle}
        hotspotDescription={currentHotspotDescription}
      />
    </div>
  );
}