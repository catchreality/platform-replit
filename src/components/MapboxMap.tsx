import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Image360Viewer from './Image360Viewer';

interface MapboxMapProps {
  onLocationSelect?: (lat: number, lng: number) => void;
  markers?: Array<{
    id: string;
    lat: number;
    lng: number;
    title: string;
    color?: string;
    url?: string;
  }>;
}

const MapboxMap: React.FC<MapboxMapProps> = ({ onLocationSelect, markers = [] }) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [accessToken, setAccessToken] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [isTokenValid, setIsTokenValid] = useState(false);
  const [is360ViewerOpen, setIs360ViewerOpen] = useState(false);
  const [current360Image, setCurrent360Image] = useState({ url: '', title: '' });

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

    // Add markers
    markers.forEach(marker => {
      const popupContent = marker.url ? 
        `<div>
          <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">${marker.title}</h3>
          <button data-marker-id="${marker.id}" data-marker-url="${marker.url}" data-marker-title="${marker.title}"
                  style="background: #FF6B35; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500;">
            🌍 View 360° Image
          </button>
        </div>` : 
        `<h3>${marker.title}</h3>`;

      const popup = new mapboxgl.Popup().setHTML(popupContent);
      
      new mapboxgl.Marker({ 
        color: marker.color || '#00FFFF' 
      })
        .setLngLat([marker.lng, marker.lat])
        .setPopup(popup)
        .addTo(map.current!);

      // Add click listener for 360 image buttons
      popup.on('open', () => {
        const button = document.querySelector(`[data-marker-id="${marker.id}"]`) as HTMLButtonElement;
        if (button && marker.url) {
          button.addEventListener('click', (e) => {
            e.preventDefault();
            setCurrent360Image({ url: marker.url!, title: marker.title });
            setIs360ViewerOpen(true);
          });
        }
      });
    });

    return () => {
      map.current?.remove();
    };
  }, [accessToken, markers, onLocationSelect]);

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
      </div>
      
      <Image360Viewer
        isOpen={is360ViewerOpen}
        onClose={() => setIs360ViewerOpen(false)}
        imageUrl={current360Image.url}
        title={current360Image.title}
      />
    </>
  );
};

export default MapboxMap;