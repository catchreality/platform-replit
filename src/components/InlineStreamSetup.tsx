import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Radio, Calendar, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface InlineStreamSetupProps {
  channelId: string;
  onStreamCreated: (streamId: string) => void;
  onCancel: () => void;
}

const categories = ['Sport', 'Music', 'Nightclub', 'Film', 'Documentary', 'Art', 'Education', 'Dance', 'Comedy', 'Travel', 'Gaming', 'Technology', 'Showreels', 'Events', 'Corporate', 'Podcasts', 'AI'];

export default function InlineStreamSetup({ channelId, onStreamCreated, onCancel }: InlineStreamSetupProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [streamConfig, setStreamConfig] = useState({
    title: '',
    description: '',
    category: '',
    tags: '',
    visibility: 'public',
    subscriptionRequired: false,
    payPerView: false,
    price: '',
    scheduledAt: '',
    keepAfterEnd: true,
    showOnWatch: false,
  });

  const handleCreateStream = async () => {
    if (!streamConfig.title.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a title for your live stream",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error('Authentication required');
      }

      // Use the user's ID as author, but link to channel via channelId
      const { data: stream, error: streamError } = await supabase
        .from('live_streams')
        .insert({
          author_id: user.id, // Use user's ID, not channel ID
          title: streamConfig.title.trim(),
          description: streamConfig.description.trim() || null,
          category: streamConfig.category || null,
          tags: streamConfig.tags.split(',').map(t => t.trim()).filter(Boolean),
          visibility: streamConfig.visibility,
          subscription_required: streamConfig.subscriptionRequired,
          pay_per_view: streamConfig.payPerView,
          price_cents: streamConfig.payPerView ? Math.round(parseFloat(streamConfig.price || '0') * 100) : 0,
          scheduled_at: streamConfig.scheduledAt || null,
          keep_after_end: streamConfig.keepAfterEnd,
          show_on_watch: streamConfig.showOnWatch,
          status: 'active',
          started_at: new Date().toISOString()
        })
        .select()
        .single();

      if (streamError) throw streamError;

      toast({
        title: "Stream created",
        description: "Your live stream has been created successfully"
      });

      onStreamCreated(stream.id);
    } catch (error: any) {
      console.error('Error creating stream:', error);
      console.error('Error details:', error.message, error.details, error.hint);
      toast({
        title: "Error",
        description: error.message || "Failed to create live stream",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Radio className="h-5 w-5 text-primary" />
          Create Live Stream
        </h3>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="stream-title">Stream Title *</Label>
          <Input
            id="stream-title"
            placeholder="Enter stream title"
            value={streamConfig.title}
            onChange={(e) => setStreamConfig(prev => ({ ...prev, title: e.target.value }))}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="stream-description">Description</Label>
          <Textarea
            id="stream-description"
            placeholder="Describe your stream..."
            value={streamConfig.description}
            onChange={(e) => setStreamConfig(prev => ({ ...prev, description: e.target.value }))}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="stream-category">Category</Label>
          <Select value={streamConfig.category} onValueChange={(value) => setStreamConfig(prev => ({ ...prev, category: value }))}>
            <SelectTrigger id="stream-category">
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="stream-tags">Tags</Label>
          <Input
            id="stream-tags"
            placeholder="comedy, live, music (comma separated)"
            value={streamConfig.tags}
            onChange={(e) => setStreamConfig(prev => ({ ...prev, tags: e.target.value }))}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="stream-visibility">Visibility</Label>
          <Select value={streamConfig.visibility} onValueChange={(value) => setStreamConfig(prev => ({ ...prev, visibility: value }))}>
            <SelectTrigger id="stream-visibility">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="public">Public</SelectItem>
              <SelectItem value="followers">Followers Only</SelectItem>
              <SelectItem value="connections">Connections Only</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4 p-4 border border-border rounded-lg">
          <h4 className="font-semibold text-sm">Stream Options</h4>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="keep-after-end" className="text-sm">Keep After Ending</Label>
              <p className="text-xs text-muted-foreground">Stream remains viewable in channel</p>
            </div>
            <Switch
              id="keep-after-end"
              checked={streamConfig.keepAfterEnd}
              onCheckedChange={(checked) => setStreamConfig(prev => ({ ...prev, keepAfterEnd: checked }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="show-on-watch" className="text-sm">Show on Watch Page</Label>
              <p className="text-xs text-muted-foreground">Include in Watch page filters</p>
            </div>
            <Switch
              id="show-on-watch"
              checked={streamConfig.showOnWatch}
              onCheckedChange={(checked) => setStreamConfig(prev => ({ ...prev, showOnWatch: checked }))}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={handleCreateStream}
            disabled={!streamConfig.title.trim() || isLoading}
            className="flex-1 bg-gradient-orb"
            size="lg"
          >
            {isLoading ? (
              <>
                <Radio className="h-4 w-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Radio className="h-4 w-4 mr-2" />
                Go Live
              </>
            )}
          </Button>
          <Button variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
