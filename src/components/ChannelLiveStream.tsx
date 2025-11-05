import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Radio, Calendar, X } from 'lucide-react';
import LiveStreamSetup from './LiveStreamSetup';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ChannelLiveStreamProps {
  channelId: string;
  onStreamCreated?: () => void;
}

const categories = ['Sport', 'Music', 'Nightclub', 'Film', 'Documentary', 'Art', 'Education', 'Dance', 'Comedy', 'Travel', 'Gaming', 'Technology', 'Showreels', 'Events', 'Corporate', 'Podcasts', 'AI'];

export default function ChannelLiveStream({ channelId, onStreamCreated }: ChannelLiveStreamProps) {
  const [isSettingUp, setIsSettingUp] = useState(false);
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

  const handleStartStream = () => {
    if (!streamConfig.title.trim()) {
      return;
    }
    setIsSettingUp(true);
  };

  const handleClose = () => {
    setIsSettingUp(false);
    // Reset form
    setStreamConfig({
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
    onStreamCreated?.();
  };

  if (isSettingUp) {
    return (
      <Dialog open={isSettingUp} onOpenChange={handleClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Live Stream</DialogTitle>
          </DialogHeader>
          <LiveStreamSetup
            title={streamConfig.title}
            description={streamConfig.description}
            category={streamConfig.category}
            tags={streamConfig.tags.split(',').map(t => t.trim()).filter(Boolean)}
            visibility={streamConfig.visibility}
            subscriptionRequired={streamConfig.subscriptionRequired}
            payPerView={streamConfig.payPerView}
            price={streamConfig.payPerView ? parseFloat(streamConfig.price || '0') * 100 : 0}
            channelId={channelId}
            keepAfterEnd={streamConfig.keepAfterEnd}
            showOnWatch={streamConfig.showOnWatch}
            onClose={handleClose}
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Radio className="h-5 w-5 text-primary" />
          <span>Set Up Live Stream</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Stream Title */}
        <div className="space-y-2">
          <Label htmlFor="stream-title">Stream Title *</Label>
          <Input
            id="stream-title"
            placeholder="Enter stream title"
            value={streamConfig.title}
            onChange={(e) => setStreamConfig(prev => ({ ...prev, title: e.target.value }))}
          />
        </div>

        {/* Description */}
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

        {/* Category */}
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

        {/* Tags */}
        <div className="space-y-2">
          <Label htmlFor="stream-tags">Tags</Label>
          <Input
            id="stream-tags"
            placeholder="comedy, live, music (comma separated)"
            value={streamConfig.tags}
            onChange={(e) => setStreamConfig(prev => ({ ...prev, tags: e.target.value }))}
          />
        </div>

        {/* Visibility */}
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

        {/* Monetization Options */}
        <div className="space-y-4 p-4 border border-border rounded-lg">
          <h4 className="font-semibold">Monetization</h4>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="subscription-required">Subscription Required</Label>
              <p className="text-sm text-muted-foreground">Require viewers to subscribe</p>
            </div>
            <Switch
              id="subscription-required"
              checked={streamConfig.subscriptionRequired}
              onCheckedChange={(checked) => setStreamConfig(prev => ({ ...prev, subscriptionRequired: checked }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="pay-per-view">Pay Per View</Label>
              <p className="text-sm text-muted-foreground">Charge viewers to watch</p>
            </div>
            <Switch
              id="pay-per-view"
              checked={streamConfig.payPerView}
              onCheckedChange={(checked) => setStreamConfig(prev => ({ ...prev, payPerView: checked }))}
            />
          </div>

          {streamConfig.payPerView && (
            <div className="space-y-2">
              <Label htmlFor="stream-price">Price (£)</Label>
              <Input
                id="stream-price"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={streamConfig.price}
                onChange={(e) => setStreamConfig(prev => ({ ...prev, price: e.target.value }))}
              />
            </div>
          )}
        </div>

        {/* Schedule Stream (Optional) */}
        <div className="space-y-2">
          <Label htmlFor="scheduled-at" className="flex items-center space-x-2">
            <Calendar className="h-4 w-4" />
            <span>Schedule Stream (Optional)</span>
          </Label>
          <Input
            id="scheduled-at"
            type="datetime-local"
            value={streamConfig.scheduledAt}
            onChange={(e) => setStreamConfig(prev => ({ ...prev, scheduledAt: e.target.value }))}
          />
        </div>

        {/* Stream Persistence Options */}
        <div className="space-y-4 p-4 border border-border rounded-lg">
          <h4 className="font-semibold">Stream Persistence</h4>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="keep-after-end">Keep Stream After Ending</Label>
              <p className="text-sm text-muted-foreground">Stream remains viewable in channel after ending</p>
            </div>
            <Switch
              id="keep-after-end"
              checked={streamConfig.keepAfterEnd}
              onCheckedChange={(checked) => setStreamConfig(prev => ({ ...prev, keepAfterEnd: checked }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="show-on-watch">Show on Watch Page</Label>
              <p className="text-sm text-muted-foreground">Include stream in Watch page filters</p>
            </div>
            <Switch
              id="show-on-watch"
              checked={streamConfig.showOnWatch}
              onCheckedChange={(checked) => setStreamConfig(prev => ({ ...prev, showOnWatch: checked }))}
            />
          </div>
        </div>

        {/* Start Stream Button */}
        <Button
          onClick={handleStartStream}
          disabled={!streamConfig.title.trim()}
          className="w-full bg-gradient-orb"
          size="lg"
        >
          <Radio className="h-4 w-4 mr-2" />
          {streamConfig.scheduledAt ? 'Schedule Stream' : 'Go Live'}
        </Button>
      </CardContent>
    </Card>
  );
}
