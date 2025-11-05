import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import LiveStreamBroadcaster from './LiveStreamBroadcaster';
import BannerUploadSection from './BannerUploadSection';
import { Loader2, Radio } from 'lucide-react';

interface LiveStreamSetupProps {
  title: string;
  description: string;
  category: string;
  tags: string[];
  visibility: string;
  subscriptionRequired: boolean;
  payPerView: boolean;
  price: number;
  bannerUrl?: string;
  channelId?: string;
  keepAfterEnd?: boolean;
  showOnWatch?: boolean;
  onClose: () => void;
  onStreamStarted?: (streamId: string) => void;
}

export default function LiveStreamSetup({
  title,
  description,
  category,
  tags,
  visibility,
  subscriptionRequired,
  payPerView,
  price,
  bannerUrl,
  channelId,
  keepAfterEnd = true,
  showOnWatch = false,
  onClose,
  onStreamStarted
}: LiveStreamSetupProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [streamData, setStreamData] = useState<{
    roomName: string;
    token: string;
    wsUrl: string;
    streamId: string;
  } | null>(null);
  const [streamId, setStreamId] = useState<string | null>(null);
  const [currentBannerUrl, setCurrentBannerUrl] = useState<string | undefined>(bannerUrl);
  const { toast } = useToast();

  const startLiveStream = async () => {
    if (!title.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a title for your live stream",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error('Authentication required');
      }

      // Get or create user profile
      let authorId = user.id;
      const { data: profile } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', user.id)
        .single();

      if (!profile) {
        // Try to get demo profile if user doesn't have one
        const { data: demoProfile } = await supabase
          .from('profiles')
          .select('user_id')
          .limit(1)
          .single();
        
        if (demoProfile) {
          authorId = demoProfile.user_id;
        }
      }

      // Create live stream record
      const { data: stream, error: streamError } = await supabase
        .from('live_streams')
        .insert({
          author_id: authorId,
          title: title.trim(),
          description: description.trim(),
          category: category,
          tags: tags,
          visibility: visibility,
          subscription_required: subscriptionRequired,
          pay_per_view: payPerView,
          price_cents: payPerView ? Math.round(price * 100) : 0,
          status: 'inactive',
          keep_after_end: keepAfterEnd,
          show_on_watch: showOnWatch
        })
        .select()
        .single();

      if (streamError) throw streamError;

      setStreamId(stream.id);

      // Generate LiveKit token
      const roomName = `stream_${stream.id}`;
      const participantName = user.user_metadata?.full_name || user.email || 'Broadcaster';

      const { data: tokenData, error: tokenError } = await supabase.functions.invoke('livekit-token', {
        body: {
          roomName,
          participantName,
          streamId: stream.id
        }
      });

      if (tokenError) throw tokenError;

      // If this is for a channel's featured content, create a featured post
      if (channelId) {
        const { error: postError } = await supabase
          .from('posts')
          .insert({
            author_id: authorId,
            channel_id: channelId,
            title: title.trim(),
            body: description.trim(),
            content_type: 'video',
            type: 'video',
            featured: true,
            display_order: 0,
            embed_url: stream.id, // Store stream ID in embed_url for livestream identification
            visibility: visibility,
            thumbnail_url: currentBannerUrl
          });

        if (postError) {
          console.error('Error creating featured post:', postError);
        }

        // Notify parent that stream has started
        if (onStreamStarted) {
          onStreamStarted(stream.id);
        }
      }

      setStreamData({
        roomName,
        token: tokenData.token,
        wsUrl: tokenData.wsUrl,
        streamId: stream.id
      });

      toast({
        title: "Stream ready!",
        description: "Your live stream is now starting...",
      });

    } catch (error: any) {
      console.error('Error starting live stream:', error);
      toast({
        title: "Failed to start stream",
        description: error.message || "Please try again",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStreamEnd = async () => {
    try {
      if (streamId) {
        // Get stream info to check keepAfterEnd setting
        const { data: stream } = await supabase
          .from('live_streams')
          .select('keep_after_end')
          .eq('id', streamId)
          .single();

        if (stream?.keep_after_end) {
          // Update stream status to ended but keep it
          await supabase
            .from('live_streams')
            .update({ 
              status: 'ended',
              ended_at: new Date().toISOString()
            })
            .eq('id', streamId);
        } else {
          // Delete the stream entirely
          await supabase
            .from('live_streams')
            .delete()
            .eq('id', streamId);
        }

        // If this was a featured stream, remove the featured post
        if (channelId) {
          await supabase
            .from('posts')
            .delete()
            .eq('embed_url', streamId)
            .eq('channel_id', channelId)
            .eq('content_type', 'video')
            .not('embed_url', 'is', null);
        }
      }

      toast({
        title: "Stream ended",
        description: "Your live stream has been ended successfully",
      });

      onClose();
    } catch (error) {
      console.error('Error ending stream:', error);
      toast({
        title: "Error ending stream",
        description: "There was an issue ending your stream",
        variant: "destructive"
      });
    }
  };

  const handleBannerUpload = async (file: File) => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `streams/banner-${Date.now()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('banners')
        .upload(fileName, file, { upsert: true });
      
      if (error) throw error;
      
      const { data: urlData } = supabase.storage
        .from('banners')
        .getPublicUrl(fileName);
      
      setCurrentBannerUrl(urlData.publicUrl);
      
      toast({
        title: "Banner uploaded!",
        description: "Your stream banner has been uploaded."
      });
    } catch (error: any) {
      toast({
        title: "Banner upload failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleBannerGenerated = async (blob: Blob) => {
    try {
      const fileName = `streams/banner-ai-${Date.now()}.png`;
      
      const { data, error } = await supabase.storage
        .from('banners')
        .upload(fileName, blob, { upsert: true });
      
      if (error) throw error;
      
      const { data: urlData } = supabase.storage
        .from('banners')
        .getPublicUrl(fileName);
      
      setCurrentBannerUrl(urlData.publicUrl);
      
      toast({
        title: "AI Banner generated!",
        description: "Your AI-generated stream banner has been uploaded."
      });
    } catch (error: any) {
      toast({
        title: "Banner generation failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  if (streamData) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button onClick={onClose} variant="outline">
            Return to Channel
          </Button>
        </div>
        <LiveStreamBroadcaster
          roomName={streamData.roomName}
          token={streamData.token}
          wsUrl={streamData.wsUrl}
          onStreamEnd={handleStreamEnd}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stream Preview */}
      <Card className="glass-card">
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">{title || "Untitled Stream"}</h3>
              <Badge variant="secondary" className="bg-red-500/20 text-red-500">
                <Radio className="h-3 w-3 mr-1" />
                Live Stream
              </Badge>
            </div>
            
            {description && (
              <p className="text-muted-foreground">{description}</p>
            )}
            
            <div className="flex flex-wrap gap-2">
              {category && (
                <Badge variant="outline">{category}</Badge>
              )}
              {tags.map((tag, index) => (
                <Badge key={index} variant="secondary">#{tag}</Badge>
              ))}
            </div>
            
            <div className="flex items-center space-x-4 text-sm">
              <span className="text-muted-foreground">
                Visibility: <span className="capitalize text-foreground">{visibility}</span>
              </span>
              {subscriptionRequired && (
                <Badge variant="default" className="text-xs">Subscription Required</Badge>
              )}
              {payPerView && (
                <Badge variant="secondary" className="text-xs bg-green-500/20 text-green-500">
                  Pay-per-view: ${price.toFixed(2)}
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stream Controls */}
      <div className="text-center space-y-4">
        <p className="text-sm text-muted-foreground">
          Make sure your camera and microphone are ready. Your stream will be visible to your audience immediately.
        </p>
        
        <div className="flex items-center justify-center space-x-4">
          <Button 
            variant="outline" 
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          
          <Button 
            onClick={startLiveStream}
            disabled={isLoading || !title.trim()}
            className="bg-red-500 hover:bg-red-600 text-white px-8"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Starting Stream...
              </>
            ) : (
              <>
                <Radio className="h-4 w-4 mr-2" />
                Go Live
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}