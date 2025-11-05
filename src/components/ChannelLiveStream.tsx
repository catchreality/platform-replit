import { useState } from 'react';
import ChannelLiveStreamsList from './ChannelLiveStreamsList';

interface ChannelLiveStreamProps {
  channelId: string;
  onStreamCreated?: () => void;
}

export default function ChannelLiveStream({ channelId, onStreamCreated }: ChannelLiveStreamProps) {
  const [activeStreamId, setActiveStreamId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const handleStreamCreated = (streamId: string) => {
    setActiveStreamId(streamId);
    setShowCreateForm(false);
    onStreamCreated?.();
  };

  return (
    <div className="space-y-6">
      <ChannelLiveStreamsList 
        channelId={channelId}
        activeStreamId={activeStreamId}
        showCreateForm={showCreateForm}
        onShowCreateForm={setShowCreateForm}
        onStreamCreated={handleStreamCreated}
      />
    </div>
  );
}
