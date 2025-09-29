import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';

interface EditPostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post: any;
  onPostUpdated: (postId: string, updates: any) => void;
}

const categories = [
  'Art',
  'Music',
  'Film',
  'Showreels',
  'Technology',
  'Education',
  'Entertainment',
  'Gaming',
  'Lifestyle',
  'Business',
  'Other'
];

export default function EditPostDialog({ open, onOpenChange, post, onPostUpdated }: EditPostDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    category: '',
    tags: [] as string[],
    newTag: ''
  });

  useEffect(() => {
    if (post && open) {
      setFormData({
        title: post.title || '',
        body: post.body || '',
        category: post.category || '',
        tags: post.tags || [],
        newTag: ''
      });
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const updates = {
        title: formData.title,
        body: formData.body,
        category: formData.category,
        tags: formData.tags
      };

      await onPostUpdated(post.id, updates);
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating post:', error);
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

          {/* Category */}
          <div>
            <Label htmlFor="category">Category</Label>
            <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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