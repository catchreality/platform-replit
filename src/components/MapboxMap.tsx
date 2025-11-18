import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Search } from 'lucide-react';
import Image360Viewer from './Image360Viewer';
import ContentViewer from './ContentViewer';
import CreateHotspotDialog from './CreateHotspotDialog';
import ProfileViewer from './ProfileViewer';
import Model3DViewerDialog from './Model3DViewerDialog';

interface MapboxMapProps {
  onLocationSelect?: (lat: number, lng: number) => void;
  markers?: Array<{
    id: string;
    lat: number;
    lng: number;
    title: string;
    color?: string;
    url?: string;
    contentType?: string;
    description?: string;
    is360?: boolean;
    authorId?: string;
    hasProfile?: boolean;
    media_url?: string;
    canDelete?: boolean;
    canEdit?: boolean;
  }>;
  onAddHotspot?: (hotspot: {
    lat: number;
    lng: number;
    title: string;
    description?: string;
    contentType: string;
    mediaUrl?: string;
    color?: string;
    is360?: boolean;
    linkProfile?: boolean;
  }) => void;
  onDeleteHotspot?: (hotspotId: string) => void;
  onEditHotspot?: (hotspotId: string) => void;
}

const MapboxMap = forwardRef<any, MapboxMapProps>(({ onLocationSelect, markers = [], onAddHotspot, onDeleteHotspot, onEditHotspot }, ref) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Expose map methods to parent component
  useImperativeHandle(ref, () => ({
    flyTo: (lat: number, lng: number, zoom = 15) => {
      if (map.current) {
        map.current.flyTo({
          center: [lng, lat],
          zoom: zoom,
          duration: 2000,
          essential: true
        });
      }
    }
  }));
  const [accessToken, setAccessToken] = useState('pk.eyJ1IjoiaWFuYjEwMDAiLCJhIjoiY21nMThuNndnMGM5cTJpcXM2a3JybnB6eCJ9.9_a-mThD0QbVWmJjEwfKQg');
  const [tokenInput, setTokenInput] = useState('');
  const [isTokenValid, setIsTokenValid] = useState(true);
  const [is360ViewerOpen, setIs360ViewerOpen] = useState(false);
  const [current360Image, setCurrent360Image] = useState({ url: '', title: '' });
  const [isContentViewerOpen, setIsContentViewerOpen] = useState(false);
  const [currentContent, setCurrentContent] = useState({ 
    url: '', 
    title: '', 
    contentType: '', 
    description: '',
    is360: false
  });
  const [isCreateHotspotOpen, setIsCreateHotspotOpen] = useState(false);
  const [newHotspotCoords, setNewHotspotCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isProfileViewerOpen, setIsProfileViewerOpen] = useState(false);
  const [currentProfileId, setCurrentProfileId] = useState('');
  const [currentHotspotMedia, setCurrentHotspotMedia] = useState('');
  const [is3DViewerOpen, setIs3DViewerOpen] = useState(false);
  const [current3DModel, setCurrent3DModel] = useState({ url: '', title: '' });

  const validateAndSetToken = () => {
    if (tokenInput.startsWith('pk.')) {
      setAccessToken(tokenInput);
      setIsTokenValid(true);
      localStorage.setItem('mapbox-token', tokenInput);
    } else {
      alert('Please enter a valid Mapbox public token (starts with "pk.")');
    }
  };

  useEffect(() => {
    // Check for stored token
    const storedToken = localStorage.getItem('mapbox-token');
    if (storedToken && storedToken.startsWith('pk.')) {
      setAccessToken(storedToken);
      setIsTokenValid(true);
    }
  }, []);

  useEffect(() => {
    if (!mapContainer.current || !accessToken) return;

    mapboxgl.accessToken = accessToken;
    
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-74.006, 40.7128], // NYC coordinates
      zoom: 10,
      pitch: 45,
    });

    // Add navigation controls
    map.current.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
      }),
      'top-right'
    );

    // Add click handler for location selection
    map.current.on('click', (e) => {
      if (onLocationSelect) {
        onLocationSelect(e.lngLat.lat, e.lngLat.lng);
      }
    });

    // Add double-click handler for creating hotspots
    map.current.on('dblclick', (e) => {
      if (onAddHotspot) {
        setNewHotspotCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        setIsCreateHotspotOpen(true);
      }
    });

    // Add markers
    markers.forEach(marker => {
      const markerElement = new mapboxgl.Marker({ 
        color: marker.color || '#00FFFF' 
      })
        .setLngLat([marker.lng, marker.lat])
        .addTo(map.current!);

      // Handle click for markers
      markerElement.getElement().addEventListener('click', () => {
        if (marker.hasProfile && marker.authorId) {
          // Open profile viewer for profile-linked hotspots
          setCurrentProfileId(marker.authorId);
          setCurrentHotspotMedia(marker.media_url || '');
          setCurrent360Image({ url: marker.title, title: marker.description || '' });
          setIsProfileViewerOpen(true);
        } else if (marker.url || marker.media_url) {
          if (marker.contentType === '3d-model') {
            // Open 3D model viewer
            setCurrent3DModel({ url: marker.media_url || marker.url || '', title: marker.title });
            setIs3DViewerOpen(true);
          } else if (marker.is360 && marker.contentType === 'image') {
            // Open 360 viewer specifically for 360 images
            setCurrent360Image({ url: marker.url!, title: marker.title });
            setIs360ViewerOpen(true);
          } else {
            // Open content viewer (handles 360 videos and regular content)
            setCurrentContent({ 
              url: marker.url!, 
              title: marker.title,
              contentType: marker.contentType || 'image',
              description: marker.description || '',
              is360: marker.is360 || false
            });
            setIsContentViewerOpen(true);
          }
        } else {
          // Add popup for markers without content or profile
          const popup = new mapboxgl.Popup()
            .setHTML(`<div style="color: white; padding: 8px;"><h3>${marker.title}</h3></div>`)
            .addTo(map.current!);
          markerElement.setPopup(popup);
          popup.addTo(map.current!);
        }
      });

      // Handle right-click for edit/delete menu (only for user's own hotspots)
      if ((marker.canEdit || marker.canDelete) && (onEditHotspot || onDeleteHotspot)) {
        markerElement.getElement().addEventListener('contextmenu', (e) => {
          e.preventDefault();
          
          const actions = [];
          if (marker.canEdit && onEditHotspot) {
            actions.push(`Edit "${marker.title}"`);
          }
          if (marker.canDelete && onDeleteHotspot) {
            actions.push(`Delete "${marker.title}"`);
          }
          
          const action = confirm(actions.join(' or ') + '?\n\nClick OK to Edit, Cancel to Delete');
          
          if (action && marker.canEdit && onEditHotspot) {
            onEditHotspot(marker.id);
          } else if (!action && marker.canDelete && onDeleteHotspot) {
            if (confirm(`Are you sure you want to delete "${marker.title}"?`)) {
              onDeleteHotspot(marker.id);
            }
          }
        });
      }
    });

    return () => {
      map.current?.remove();
    };
  }, [accessToken, markers, onLocationSelect, onAddHotspot]);

  const handleCreateHotspot = (hotspot: {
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
    if (onAddHotspot) {
      onAddHotspot(hotspot);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim() || !accessToken) return;
    
    setIsSearching(true);
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?access_token=${accessToken}&limit=1`
      );
      
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        
        if (map.current) {
          map.current.flyTo({
            center: [lng, lat],
            zoom: 12,
            duration: 2000,
            essential: true
          });
        }
      }
    } catch (error) {
      console.error('Error searching location:', error);
    } finally {
      setIsSearching(false);
    }
  };

  if (!isTokenValid) {
    return (
      <Card className="glass-card p-6 h-[600px] flex items-center justify-center">
        <div className="text-center max-w-md">
          <h3 className="text-xl font-semibold mb-4">Connect Mapbox</h3>
          <p className="text-muted-foreground mb-4">
            Enter your Mapbox public token to enable interactive maps. 
            Get your token at <a href="https://mapbox.com" target="_blank" className="text-primary hover:underline">mapbox.com</a>
          </p>
          <div className="space-y-3">
            <Input
              placeholder="pk.your_mapbox_token_here"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
            />
            <Button onClick={validateAndSetToken} className="w-full">
              Connect Map
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <>
      <div className="relative w-full h-[600px]">
        <div ref={mapContainer} className="absolute inset-0 rounded-2xl overflow-hidden" />
        
        {/* Search Bar */}
        <div className="absolute top-4 left-4 right-4 z-10 flex gap-2">
          <div className="flex-1 relative">
            <Input
              type="text"
              placeholder="Search for a location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="glass-card pr-10"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          <Button 
            onClick={handleSearch} 
            disabled={isSearching || !searchQuery.trim()}
            className="glass-card"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </Button>
        </div>
      </div>
      
      <Image360Viewer
        isOpen={is360ViewerOpen}
        onClose={() => setIs360ViewerOpen(false)}
        imageUrl={current360Image.url}
        title={current360Image.title}
      />
      
      <ContentViewer
        isOpen={isContentViewerOpen}
        onClose={() => setIsContentViewerOpen(false)}
        contentUrl={currentContent.url}
        contentType={currentContent.contentType}
        title={currentContent.title}
        description={currentContent.description}
        is360={currentContent.is360}
      />
      
      <CreateHotspotDialog
        isOpen={isCreateHotspotOpen}
        onClose={() => setIsCreateHotspotOpen(false)}
        onCreateHotspot={handleCreateHotspot}
        coordinates={newHotspotCoords}
      />
      
      <ProfileViewer
        isOpen={isProfileViewerOpen}
        onClose={() => setIsProfileViewerOpen(false)}
        profileId={currentProfileId}
        hotspotMedia={currentHotspotMedia}
        hotspotTitle={current360Image.url}
        hotspotDescription={current360Image.title}
      />
      
      <Model3DViewerDialog
        isOpen={is3DViewerOpen}
        onClose={() => setIs3DViewerOpen(false)}
        modelUrl={current3DModel.url}
        title={current3DModel.title}
      />
    </>
  );
});

MapboxMap.displayName = 'MapboxMap';

export default MapboxMap;