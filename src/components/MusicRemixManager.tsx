import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Trash2, Play } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMusicGeneration } from '@/hooks/useMusicGeneration';

interface MusicRemixManagerProps {
  postId: string;
  authorId: string;
  currentUserId?: string;
}

export default function MusicRemixManager({ postId, authorId, currentUserId }: MusicRemixManagerProps) {
  const [remixes, setRemixes] = useState<any[]>([]);
  const [remixPrompt, setRemixPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { generateMusic, generating, polling } = useMusicGeneration();

  useEffect(() => {
    loadRemixes();
  }, [postId]);

  const loadRemixes = async () => {
    const { data, error } = await supabase
      .from('music_remixes')
      .select('*')
      .eq('original_post_id', postId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRemixes(data);
    }
  };

  const handleGenerateRemix = async () => {
    if (!remixPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please describe the remix style you want",
        variant: "destructive"
      });
      return;
    }

    if (remixes.length >= 3) {
      toast({
        title: "Maximum remixes reached",
        description: "You can only have 3 remixes per track",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const remixUrl = await generateMusic(remixPrompt, false);
      
      if (remixUrl) {
        const { error } = await supabase
          .from('music_remixes')
          .insert({
            original_post_id: postId,
            remix_url: remixUrl
          });

        if (error) throw error;

        toast({
          title: "Remix created",
          description: "Your AI remix has been generated successfully"
        });

        setRemixPrompt('');
        await loadRemixes();
      }
    } catch (error: any) {
      toast({
        title: "Failed to create remix",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRemix = async (remixId: string) => {
    try {
      const { error } = await supabase
        .from('music_remixes')
        .delete()
        .eq('id', remixId);

      if (error) throw error;

      toast({
        title: "Remix deleted",
        description: "The remix has been removed"
      });

      await loadRemixes();
    } catch (error: any) {
      toast({
        title: "Failed to delete remix",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const isOwner = currentUserId === authorId;

  return (
    <div className="space-y-4">
      {isOwner && remixes.length < 3 && (
        <Card className="glass-card">
          <CardContent className="pt-6 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <Label>Generate AI Remix</Label>
              <Badge variant="secondary">{remixes.length}/3</Badge>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="e.g., reggae remix, acoustic version..."
                value={remixPrompt}
                onChange={(e) => setRemixPrompt(e.target.value)}
              />
              <Button
                onClick={handleGenerateRemix}
                disabled={generating || polling || loading}
              >
                {generating || polling ? 'Generating...' : 'Generate'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {remixes.length > 0 && (
        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">Remixes ({remixes.length})</Label>
          {remixes.map((remix, index) => (
            <Card key={remix.id} className="glass-card">
              <CardContent className="pt-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <Play className="h-4 w-4 text-primary" />
                  <audio src={remix.remix_url} controls className="flex-1" />
                  <Badge variant="outline">Remix {index + 1}</Badge>
                </div>
                {isOwner && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDeleteRemix(remix.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
