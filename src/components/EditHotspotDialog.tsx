import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Upload, MapPin, Image, Video, Music, FileText, Box, Link, X } from 'lucide-react';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useToast } from '@/hooks/use-toast';

interface EditHotspotDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onEditHotspot: (hotspot: {
    id: string;
    title: string;
    description?: string;
    contentType: string;
    mediaUrl?: string;
    color?: string;
    is360?: boolean;
    linkProfile?: boolean;
  }) => void;
  hotspot: {
    id: string;
    title: string;
    description?: string;
    content_type: string;
    media_url?: string;
    color?: string;
    is_360?: boolean;
    link_profile?: boolean;
  } | null;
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

export default function EditHotspotDialog({ 
  isOpen, 
  onClose, 
  onEditHotspot, 
  hotspot 
}: EditHotspotDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState('image');
  const [selectedColor, setSelectedColor] = useState('#00FFFF');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [is360Content, setIs360Content] = useState(false);
  const [linkProfile, setLinkProfile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [clearMedia, setClearMedia] = useState(false);
  
  const { uploadFile, uploading } = useFileUpload();
  const { toast } = useToast();

  useEffect(() => {
    if (hotspot) {
      setTitle(hotspot.title);
      setDescription(hotspot.description || '');
      setContentType(hotspot.content_type);
      setSelectedColor(hotspot.color || '#00FFFF');
      setIs360Content(hotspot.is_360 || false);
      setLinkProfile(hotspot.link_profile || false);
      setUrlInput(hotspot.content_type === 'url' ? hotspot.media_url || '' : '');
      setClearMedia(false);
    }
  }, [hotspot]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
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
    if (!hotspot || !title.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide a title for the hotspot.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      let mediaUrl = clearMedia ? undefined : hotspot.media_url;
      
      if (contentType === 'url') {
        mediaUrl = urlInput.trim() || undefined;
      } else if (selectedFile && contentType !== 'text') {
        const bucket = contentType === 'video' ? 'videos' : 'posts-media';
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
                   contentType === '3d-model' ? 50 * 1024 * 1024 : 
                   10 * 1024 * 1024
        });
        mediaUrl = uploadResult.url;
      }

      const updatedHotspot = {
        id: hotspot.id,
        title,
        description: description || undefined,
        contentType,
        mediaUrl: mediaUrl || undefined,
        color: selectedColor,
        is360: (contentType === 'image' || contentType === 'video') ? is360Content : undefined,
        linkProfile,
      };

      onEditHotspot(updatedHotspot);
      
      setSelectedFile(null);
      
      toast({
        title: "Hotspot Updated",
        description: "Your hotspot has been updated.",
      });
      
      onClose();
    } catch (error) {
      console.error('Error updating hotspot:', error);
      toast({
        title: "Error",
        description: "Failed to update hotspot. Please try again.",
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
            Edit Hotspot
          </DialogTitle>
          <DialogDescription>
            Update your hotspot information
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
              <Label htmlFor="file">Upload New File (Optional)</Label>
              <div className="space-y-2">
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
                {hotspot?.media_url && !clearMedia && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setClearMedia(true)}
                    className="w-full"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Remove Current Media
                  </Button>
                )}
                {clearMedia && (
                  <div className="text-sm text-muted-foreground">
                    Media will be removed when you update the hotspot
                  </div>
                )}
              </div>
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

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="flex-1"
              disabled={isSubmitting || uploading || !title.trim()}
            >
              {isSubmitting || uploading ? 'Updating...' : 'Update Hotspot'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}