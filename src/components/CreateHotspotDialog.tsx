import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Upload, MapPin, Image, Video, Music, FileText, Box, Search, Link } from 'lucide-react';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useToast } from '@/hooks/use-toast';

interface CreateHotspotDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateHotspot: (hotspot: {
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
  coordinates: { lat: number; lng: number } | null;
}

const contentTypes = [
  { value: 'image', label: 'Image', icon: Image },
  { value: 'video', label: 'Video', icon: Video },
  { value: 'music', label: 'Music', icon: Music },
  { value: 'text', label: 'Text', icon: FileText },
  { value: '3d-model', label: '3D Model', icon: Box },
  { value: 'url', label: 'URL', icon: Link },
];

const colors = [
  { value: '#00FFFF', label: 'Cyan' },
  { value: '#FF0080', label: 'Hot Pink' },
  { value: '#80FF00', label: 'Lime' },
  { value: '#FF8000', label: 'Orange' },
  { value: '#8000FF', label: 'Purple' },
  { value: '#FFFF00', label: 'Yellow' },
];

export default function CreateHotspotDialog({ 
  isOpen, 
  onClose, 
  onCreateHotspot, 
  coordinates 
}: CreateHotspotDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState('image');
  const [selectedColor, setSelectedColor] = useState('#00FFFF');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [is360Content, setIs360Content] = useState(false);
  const [linkProfile, setLinkProfile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [address, setAddress] = useState('');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [localCoordinates, setLocalCoordinates] = useState(coordinates);
  const [urlInput, setUrlInput] = useState('');
  
  const { uploadFile, uploading } = useFileUpload();
  const { toast } = useToast();

  useEffect(() => {
    setLocalCoordinates(coordinates);
  }, [coordinates]);

  const handleGeocodeAddress = async () => {
    if (!address.trim()) {
      toast({
        title: "No address",
        description: "Please enter an address to search",
        variant: "destructive",
      });
      return;
    }

    setIsGeocoding(true);
    try {
      const mapboxToken = localStorage.getItem('mapboxToken');
      if (!mapboxToken) {
        toast({
          title: "Mapbox token missing",
          description: "Please configure your Mapbox token first",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?access_token=${mapboxToken}&limit=1`
      );

      if (!response.ok) {
        throw new Error('Geocoding failed');
      }

      const data = await response.json();
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        setLocalCoordinates({ lat, lng });
        toast({
          title: "Location found",
          description: `Coordinates updated to: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        });
      } else {
        toast({
          title: "Location not found",
          description: "Could not find the address. Please try a different search.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      toast({
        title: "Error",
        description: "Failed to geocode address. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type based on content type
      const validTypes: Record<string, string[]> = {
        'image': ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
        'video': ['video/mp4', 'video/webm', 'video/quicktime'],
        'music': ['audio/mpeg', 'audio/wav', 'audio/ogg'],
        '3d-model': ['model/gltf-binary', 'model/gltf+json', 'application/octet-stream', 'text/plain']
      };

      const acceptedTypes = validTypes[contentType] || [];
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      const is3DModel = ['glb', 'gltf', 'obj', 'fbx'].includes(fileExtension || '');
      
      if (contentType === '3d-model' && !is3DModel) {
        toast({
          title: "Invalid file type",
          description: "Please select a valid 3D model file (.glb, .gltf, .obj, .fbx)",
          variant: "destructive",
        });
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localCoordinates || !title.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide a title and location for the hotspot.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      let mediaUrl = '';
      
      if (contentType === 'url') {
        mediaUrl = urlInput.trim();
      } else if (selectedFile && contentType !== 'text') {
        // Upload file to appropriate bucket based on content type
        const bucket = contentType === 'video' ? 'videos' 
                     : contentType === '3d-model' ? 'models-3d'
                     : 'posts-media';
        const uploadResult = await uploadFile(selectedFile, {
          bucket,
          allowedTypes: contentType === 'image' 
            ? ['image/jpeg', 'image/png', 'image/webp']
            : contentType === 'video'
            ? ['video/mp4', 'video/webm', 'video/quicktime']
            : contentType === '3d-model'
            ? ['model/gltf-binary', 'model/gltf+json', 'application/octet-stream']
            : ['audio/mpeg', 'audio/wav', 'audio/ogg'],
          maxSize: contentType === 'video' ? 100 * 1024 * 1024 : 
                   contentType === '3d-model' ? 200 * 1024 * 1024 : 
                   10 * 1024 * 1024
        });
        mediaUrl = uploadResult.url;
      }

      const hotspot = {
        lat: localCoordinates.lat,
        lng: localCoordinates.lng,
        title,
        description: description || undefined,
        contentType,
        mediaUrl: mediaUrl || undefined,
        color: selectedColor,
        is360: (contentType === 'image' || contentType === 'video') ? is360Content : undefined,
        linkProfile,
      };

      onCreateHotspot(hotspot);
      
      // Reset form
      setTitle('');
      setDescription('');
      setSelectedFile(null);
      setContentType('image');
      setSelectedColor('#00FFFF');
      setIs360Content(false);
      setLinkProfile(false);
      setAddress('');
      setUrlInput('');
      
      toast({
        title: "Hotspot Created",
        description: "Your hotspot has been added to the map.",
      });
      
      onClose();
    } catch (error) {
      console.error('Error creating hotspot:', error);
      toast({
        title: "Error",
        description: "Failed to create hotspot. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Create Hotspot
          </DialogTitle>
          <DialogDescription>
            Add content to this location on the map
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your hotspot a name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what's at this location"
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address (Optional)</Label>
            <div className="flex gap-2">
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter an address to pin to map"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleGeocodeAddress())}
              />
              <Button 
                type="button" 
                onClick={handleGeocodeAddress}
                disabled={isGeocoding || !address.trim()}
                variant="outline"
                size="icon"
              >
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contentType">Content Type</Label>
            <Select value={contentType} onValueChange={setContentType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {contentTypes.map((type) => {
                  const Icon = type.icon;
                  return (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        {type.label}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {contentType === 'url' ? (
            <div className="space-y-2">
              <Label htmlFor="url">URL</Label>
              <Input
                id="url"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
          ) : contentType !== 'text' && (
            <div className="space-y-2">
              <Label htmlFor="file">Upload File</Label>
              <label htmlFor="file" className="flex items-center gap-2 cursor-pointer">
                <Button type="button" variant="outline" className="w-full" asChild>
                  <span>
                    <Upload className="h-4 w-4 mr-2" />
                    {selectedFile ? selectedFile.name : 'Choose File'}
                  </span>
                </Button>
                <input
                  id="file"
                  type="file"
                  onChange={handleFileSelect}
                  accept={
                    contentType === 'image' ? 'image/*' :
                    contentType === 'video' ? 'video/*' : 
                    contentType === 'music' ? 'audio/*' :
                    contentType === '3d-model' ? '.glb,.gltf,.obj,.fbx' : undefined
                  }
                  className="hidden"
                />
              </label>
            </div>
          )}

          {(contentType === 'image' || contentType === 'video') && (
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="is360" 
                checked={is360Content} 
                onCheckedChange={(checked) => setIs360Content(checked === true)}
              />
              <Label htmlFor="is360" className="text-sm font-medium">
                This is 360° content
              </Label>
            </div>
          )}

          <div className="flex items-center space-x-2">
            <Checkbox 
              id="linkProfile" 
              checked={linkProfile} 
              onCheckedChange={(checked) => setLinkProfile(checked === true)}
            />
            <Label htmlFor="linkProfile" className="text-sm font-medium">
              Link my profile to this hotspot
            </Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="color">Hotspot Color</Label>
            <Select value={selectedColor} onValueChange={setSelectedColor}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {colors.map((color) => (
                  <SelectItem key={color.value} value={color.value}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 rounded-full border border-border"
                        style={{ backgroundColor: color.value }}
                      />
                      {color.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {localCoordinates && (
            <div className="text-sm text-muted-foreground">
              Location: {localCoordinates.lat.toFixed(4)}, {localCoordinates.lng.toFixed(4)}
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="flex-1"
              disabled={isSubmitting || uploading || !title.trim()}
            >
              {isSubmitting || uploading ? 'Creating...' : 'Create Hotspot'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}