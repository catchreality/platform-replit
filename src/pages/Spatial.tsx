import { useState, useRef, useEffect } from 'react';
import { Map, Upload, Layers, Filter, Globe, Pin, Box, Users, Star } from 'lucide-react';
import MapboxMap from '@/components/MapboxMap';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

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
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [userHotspots, setUserHotspots] = useState<Array<{
    id: string;
    lat: number;
    lng: number;
    title: string;
    color?: string;
    url?: string;
  }>>([]);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  const categories = ['All', 'Art', 'Music', 'Interactive', 'Architecture', 'Games'];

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
                
                <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-gradient-orb">
                      <Upload className="h-4 w-4 mr-2" />
                      Upload
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="glass-card">
                    <DialogHeader>
                      <DialogTitle>Upload 3D Content</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
                        <Box className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                          Drop 3D files here (.glb, .gltf, .obj)
                        </p>
                        <Button variant="outline" className="mt-2">
                          Choose File
                        </Button>
                      </div>
                      
                      <div>
                        <Label>Title</Label>
                        <Input placeholder="Name your 3D content" />
                      </div>
                      
                      <div>
                        <Label>Location</Label>
                        <Input placeholder="Where should this appear?" />
                      </div>
                      
                      <div>
                        <Label>Category</Label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.slice(1).map((category) => (
                              <SelectItem key={category} value={category.toLowerCase()}>
                                {category}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <Button className="w-full bg-gradient-orb">
                        Upload & Pin to Map
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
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

              {/* Category Filter */}
              <div>
                <Label className="mb-3 block">Category</Label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <Badge
                      key={category}
                      variant={selectedCategory === category ? "default" : "outline"}
                      className={`cursor-pointer interactive ${
                        selectedCategory === category 
                          ? 'bg-primary text-primary-foreground' 
                          : 'hover:bg-primary hover:text-primary-foreground'
                      }`}
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category}
                    </Badge>
                  ))}
                </div>
              </div>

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
              markers={[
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
                  url: 'https://avlfpntlsmdbjwrvyecl.supabase.co/storage/v1/object/sign/ds%20website/boxing%201.jpg?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV8zNzM5ZWE4ZC05YTg2LTQ0NWItOTE2Yi1jOGY3OTg2NDc1ZGMiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJkcyB3ZWJzaXRlL2JveGluZyAxLmpwZyIsImlhdCI6MTc1ODk3ODQ0MSwiZXhwIjoxNzkwNTE0NDQxfQ.4tN2RFLGJ9s1zM6qcMOioIcQZGgo5GYZOwBaMqWkBe4'
                },
                ...userHotspots // Include user-created hotspots
              ]}
              onLocationSelect={(lat, lng) => {
                console.log('Selected location:', lat, lng);
              }}
              onAddHotspot={(hotspot) => {
                console.log('Added hotspot:', hotspot);
                // Create a new hotspot marker
                const newHotspot = {
                  id: `hotspot-${Date.now()}`,
                  lat: hotspot.lat,
                  lng: hotspot.lng,
                  title: hotspot.title,
                  color: hotspot.color || '#00FFFF',
                  url: hotspot.mediaUrl, // Include URL for all content
                  contentType: hotspot.contentType,
                  description: hotspot.description,
                  is360: hotspot.is360 || false
                };
                
                // Add to user hotspots state
                setUserHotspots(prev => [...prev, newHotspot]);
              }}
            />
          ) : (
            /* 3D Room View */
            <Card className="glass-card h-[600px]">
              <div className="w-full h-full rounded-2xl bg-gradient-to-br from-muted/50 to-muted/30 flex items-center justify-center">
                <div className="text-center">
                  <Box className="h-16 w-16 mx-auto mb-4 text-primary animate-bounce" />
                  <h3 className="text-xl font-semibold mb-2">3D Virtual Room</h3>
                  <p className="text-muted-foreground mb-4">
                    Immersive 3D environment requires Three.js integration
                  </p>
                  <Badge variant="outline" className="bg-muted/50">
                    Connect backend to enable 3D rendering
                  </Badge>
                </div>
              </div>
            </Card>
          )}

          {/* Content Grid */}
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
    </div>
  );
}