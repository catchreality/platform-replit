import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import LiveStreamPlayer from './LiveStreamPlayer';
import { useToast } from '@/hooks/use-toast';

interface LiveStreamDialogProps {
  streamId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function LiveStreamDialog({ streamId, isOpen, onClose }: LiveStreamDialogProps) {
  const [streamToken, setStreamToken] = useState<string | null>(null);
  const [streamWsUrl, setStreamWsUrl] = useState<string | null>(null);
  const [streamTitle, setStreamTitle] = useState<string>('');
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && streamId) {
      loadStreamData();
    }
  }, [isOpen, streamId]);

  const loadStreamData = async () => {
    try {
      // Load stream details
      const { data: streamData } = await supabase
        .from('live_streams')
        .select('title')
        .eq('id', streamId)
        .single();

      if (streamData) {
        setStreamTitle(streamData.title);
      }

      // Load stream token
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const roomName = `stream_${streamId}`;
      const participantName = user.user_metadata?.full_name || user.email || 'Viewer';

      const { data: tokenData, error } = await supabase.functions.invoke('livekit-token', {
        body: {
          roomName,
          participantName
        }
      });

      if (error) throw error;

      setStreamToken(tokenData.token);
      setStreamWsUrl(tokenData.wsUrl);
    } catch (error) {
      console.error('Error loading stream:', error);
      toast({
        title: "Error",
        description: "Failed to load live stream",
        variant: "destructive"
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{streamTitle || 'Live Stream'}</DialogTitle>
        </DialogHeader>
        {streamToken && streamWsUrl ? (
          <LiveStreamPlayer
            roomName={`stream_${streamId}`}
            token={streamToken}
            wsUrl={streamWsUrl}
            onDisconnect={onClose}
          />
        ) : (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
