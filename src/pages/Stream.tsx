import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import LiveStreamViewer from '@/components/LiveStreamViewer';

export default function Stream() {
  const { streamId } = useParams<{ streamId: string }>();
  const navigate = useNavigate();

  if (!streamId) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground mb-4">Invalid stream ID</p>
        <Button onClick={() => navigate('/watch')}>
          Go to Watch
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/watch')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Watch
          </Button>
        </div>

        {/* Stream Viewer */}
        <LiveStreamViewer 
          streamId={streamId}
          onClose={() => navigate('/watch')}
        />
      </div>
    </div>
  );
}