import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { X, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface EditPostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post: any;
  onPostUpdated: (postId: string, updates: any) => void;
}

const videoCategories = [
  'Sport',
  'Film',
  'Documentary',
  'Art',
  'Education',
  'Dance',
  'Comedy',
  'Travel',
  'Gaming',
  'Technology',
  'Showreels',
  'Events',
  'Corporate',
  'Podcasts',
  'AI'
];

const musicCategories = [
  'Pop', 'Rock', 'Hip-Hop', 'EDM', 'R&B/Soul', 'Country', 'Latin', 'Reggae', 'Afrobeats', 'Jazz', 'Blues', 'Classical', 'Folk/Acoustic', 'Metal', 'Punk', 'Indie/Alternative'
];

export default function EditPostDialog({ open, onOpenChange, post, onPostUpdated }: EditPostDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    categories: [] as string[],
    tags: [] as string[],
    newTag: ''
  });
  const [newThumbnail, setNewThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (post && open) {
      const postCategories = post.category ? post.category.split(', ').filter(Boolean) : [];
      setFormData({
        title: post.title || '',
        body: post.body || '',
        categories: postCategories,
        tags: post.tags || [],
        newTag: ''
      });
      setNewThumbnail(null);
      setThumbnailPreview(null);
    }
  }, [post, open]);

  const addTag = () => {
    if (formData.newTag.trim() && !formData.tags.includes(formData.newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, prev.newTag.trim()],
        newTag: ''
      }));
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewThumbnail(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let thumbnailUrl = post.thumbnail_url;
      
      // Upload new thumbnail if one was selected
      if (newThumbnail) {
        const fileExt = newThumbnail.name.split('.').pop();
        const fileName = `${post.author_id}/thumbnail-${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('thumbnails')
          .upload(fileName, newThumbnail, { upsert: true });
        
        if (uploadError) throw uploadError;
        
        const { data: urlData } = supabase.storage
          .from('thumbnails')
          .getPublicUrl(fileName);
        
        thumbnailUrl = urlData.publicUrl;
      }
      
      const updates = {
        title: formData.title,
        body: formData.body,
        category: formData.categories.join(', '),
        tags: formData.tags,
        thumbnail_url: thumbnailUrl
      };

      await onPostUpdated(post.id, updates);
      
      toast({
        title: "Post updated",
        description: "Your post has been updated successfully."
      });
      
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating post:', error);
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!post) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl text-gradient">Edit Post</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Media Preview */}
          {post.media_url && (
            <div className="rounded-xl overflow-hidden bg-black">
              {post.type === 'image' ? (
                <img
                  src={post.media_url}
                  alt="Post media"
                  className="w-full max-h-64 object-contain"
                />
              ) : post.type === 'video' ? (
                <video
                  src={post.media_url}
                  className="w-full max-h-64 object-contain"
                  controls
                />
              ) : (
                <div className="h-32 bg-gradient-orb flex items-center justify-center">
                  <span className="text-white">Audio File</span>
                </div>
              )}
            </div>
          )}

          {/* Thumbnail Replacement for Video/Music */}
          {(post.type === 'video' || post.type === 'music') && (
            <div>
              <Label>Thumbnail</Label>
              <div className="mt-2 space-y-3">
                {/* Current or new thumbnail preview */}
                {(thumbnailPreview || post.thumbnail_url) && (
                  <div className="relative rounded-lg overflow-hidden bg-muted">
                    <img 
                      src={thumbnailPreview || post.thumbnail_url} 
                      alt="Thumbnail" 
                      className="w-full h-auto max-h-48 object-contain"
                    />
                    {thumbnailPreview && (
                      <Badge className="absolute top-2 right-2 bg-primary">New</Badge>
                    )}
                  </div>
                )}
                
                {/* Upload new thumbnail */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById('thumbnail-upload-edit')?.click()}
                  className="w-full"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {thumbnailPreview ? 'Change Thumbnail' : 'Upload Thumbnail'}
                </Button>
                <input
                  id="thumbnail-upload-edit"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleThumbnailChange}
                />
              </div>
            </div>
          )}

          {/* Title */}
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="Enter post title..."
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="body">Description</Label>
            <Textarea
              id="body"
              placeholder="Tell us about your content..."
              value={formData.body}
              onChange={(e) => setFormData({...formData, body: e.target.value})}
              className="h-24"
            />
          </div>

          {/* Categories */}
          <div>
            <Label htmlFor="category">Categories (select multiple)</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 p-4 glass-card border border-border/50 rounded-lg max-h-48 overflow-y-auto">
              {(post.type === 'music' ? musicCategories : videoCategories).map((category) => (
                <label key={category} className="flex items-center space-x-2 cursor-pointer hover:bg-accent/10 p-2 rounded">
                  <input
                    type="checkbox"
                    checked={formData.categories.includes(category)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData({...formData, categories: [...formData.categories, category]});
                      } else {
                        setFormData({...formData, categories: formData.categories.filter(c => c !== category)});
                      }
                    }}
                    className="rounded"
                  />
                  <span className="text-sm">{category}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <Label htmlFor="tags">Tags</Label>
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="Add a tag"
                value={formData.newTag}
                onChange={(e) => setFormData({...formData, newTag: e.target.value})}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <Button type="button" onClick={addTag} variant="outline">
                Add
              </Button>
            </div>
            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    #{tag}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => removeTag(tag)}
                    />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <Button 
            type="submit" 
            className="w-full bg-gradient-orb" 
            disabled={loading}
          >
            {loading ? 'Updating Post...' : 'Update Post'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}