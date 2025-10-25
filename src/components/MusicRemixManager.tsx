import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Trash2, Play, Settings2, Music, ChevronDown, Upload } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMusicGeneration, type RemixOptions } from '@/hooks/useMusicGeneration';
import { useMusicPlayer } from '@/contexts/MusicPlayerContext';

interface MusicRemixManagerProps {
  postId: string;
  authorId: string;
  currentUserId?: string;
  originalAudioUrl: string;
  artistName?: string;
  artistAvatar?: string;
  postTitle?: string;
}

export default function MusicRemixManager({ 
  postId, 
  authorId, 
  currentUserId, 
  originalAudioUrl,
  artistName = 'Unknown Artist',
  artistAvatar,
  postTitle = 'Untitled'
}: MusicRemixManagerProps) {
  const [remixes, setRemixes] = useState<any[]>([]);
  const [remixPrompt, setRemixPrompt] = useState('');
  const [remixTitle, setRemixTitle] = useState('');
  const [style, setStyle] = useState('');
  const [styleWeight, setStyleWeight] = useState(0.65);
  const [weirdnessConstraint, setWeirdnessConstraint] = useState(0.65);
  const [audioWeight, setAudioWeight] = useState(0.65);
  const [vocalGender, setVocalGender] = useState<'m' | 'f' | undefined>();
  const [negativeTags, setNegativeTags] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showRemixSection, setShowRemixSection] = useState(true);
  const [showUploadSection, setShowUploadSection] = useState(true);
  const [showRemixesDisplay, setShowRemixesDisplay] = useState(true);
  const [loading, setLoading] = useState(false);
  const [uploadingRemix, setUploadingRemix] = useState(false);
  const [remixFile, setRemixFile] = useState<File | null>(null);
  const [editingRemixId, setEditingRemixId] = useState<string | null>(null);
  const [editingRemixTitle, setEditingRemixTitle] = useState('');
  const { toast } = useToast();
  const { generateMusic, generating, polling } = useMusicGeneration();
  const { playTrack } = useMusicPlayer();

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
      const remixOptions: RemixOptions = {
        uploadUrl: originalAudioUrl,
        style: style || undefined,
        styleWeight,
        weirdnessConstraint,
        audioWeight,
        vocalGender: vocalGender || undefined,
        negativeTags: negativeTags || undefined
      };

      const remixUrl = await generateMusic(remixPrompt, false, remixOptions);
      
      if (remixUrl) {
        const { error } = await supabase
          .from('music_remixes')
          .insert({
            original_post_id: postId,
            remix_url: remixUrl,
            title: remixTitle.trim() || null
          });

        if (error) throw error;

        toast({
          title: "Remix created",
          description: "Your AI remix has been generated successfully"
        });

        setRemixPrompt('');
        setRemixTitle('');
        setStyle('');
        setNegativeTags('');
        await loadRemixes();
      }
    } catch (error: any) {
      console.error('Remix generation error:', error);
      const errorMessage = error.message || 'Failed to generate remix';
      
      // Show specific error messages for common issues
      let title = "Failed to create remix";
      let description = errorMessage;
      
      if (errorMessage.includes('matches existing work of art') || errorMessage.includes('413')) {
        title = "Copyright Detection";
        description = "This audio was flagged as copyrighted content. Please use only original music you have rights to.";
      } else if (errorMessage.includes('audio') && errorMessage.includes('long')) {
        title = "Audio Too Long";
        description = "The audio file exceeds the maximum length of 8 minutes.";
      }
      
      toast({
        title,
        description,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadRemix = async () => {
    if (!remixFile) {
      toast({
        title: "No file selected",
        description: "Please select an audio file to upload",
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

    setUploadingRemix(true);
    try {
      // Upload audio file to storage
      const fileExt = remixFile.name.split('.').pop();
      const fileName = `${postId}-remix-${Date.now()}.${fileExt}`;
      const filePath = `${currentUserId}/${fileName}`;

      const { error: uploadError, data: uploadData } = await supabase.storage
        .from('posts-media')
        .upload(filePath, remixFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('posts-media')
        .getPublicUrl(filePath);

      // Insert remix record
      const { error: insertError } = await supabase
        .from('music_remixes')
        .insert({
          original_post_id: postId,
          remix_url: publicUrl,
          title: remixTitle.trim() || null
        });

      if (insertError) throw insertError;

      toast({
        title: "Remix uploaded",
        description: "Your remix has been added successfully"
      });

      setRemixFile(null);
      setRemixTitle('');
      await loadRemixes();
    } catch (error: any) {
      toast({
        title: "Failed to upload remix",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setUploadingRemix(false);
    }
  };

  const handleUpdateRemixTitle = async (remixId: string) => {
    try {
      const { error } = await supabase
        .from('music_remixes')
        .update({ title: editingRemixTitle.trim() || null })
        .eq('id', remixId);

      if (error) throw error;

      toast({
        title: "Remix updated",
        description: "The remix title has been updated"
      });

      setEditingRemixId(null);
      setEditingRemixTitle('');
      await loadRemixes();
    } catch (error: any) {
      toast({
        title: "Failed to update remix",
        description: error.message,
        variant: "destructive"
      });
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
        <Collapsible open={showRemixSection} onOpenChange={setShowRemixSection}>
          <Card className="glass-card">
            <CardContent className="pt-6 space-y-4">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-0 h-auto hover:bg-transparent">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <Label className="cursor-pointer">Generate AI Remix</Label>
                    <Badge variant="secondary">{remixes.length}/3</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {showRemixSection ? 'Hide' : 'Show'}
                  </span>
                </Button>
              </CollapsibleTrigger>

              <CollapsibleContent className="space-y-3 pt-2">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1">Remix Name (optional)</Label>
                  <Input
                    placeholder="e.g., Acoustic Version, Club Mix..."
                    value={remixTitle}
                    onChange={(e) => setRemixTitle(e.target.value)}
                  />
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1">Remix Description</Label>
                  <Input
                    placeholder="e.g., reggae remix, acoustic version, EDM style..."
                    value={remixPrompt}
                    onChange={(e) => setRemixPrompt(e.target.value)}
                  />
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1">Style Tags (optional)</Label>
                  <Input
                    placeholder="e.g., Jazz, Classical, Rock"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                  />
                </div>

                <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
                      <Settings2 className="h-3 w-3" />
                      {showAdvanced ? 'Hide' : 'Show'} Advanced Options
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">Audio Similarity</Label>
                        <span className="text-xs font-mono">{audioWeight.toFixed(2)}</span>
                      </div>
                      <Slider
                        value={[audioWeight]}
                        onValueChange={([v]) => setAudioWeight(v)}
                        min={0}
                        max={1}
                        step={0.05}
                        className="w-full"
                      />
                      <p className="text-xs text-muted-foreground">
                        Higher = more similar to original audio
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">Style Strength</Label>
                        <span className="text-xs font-mono">{styleWeight.toFixed(2)}</span>
                      </div>
                      <Slider
                        value={[styleWeight]}
                        onValueChange={([v]) => setStyleWeight(v)}
                        min={0}
                        max={1}
                        step={0.05}
                        className="w-full"
                      />
                      <p className="text-xs text-muted-foreground">
                        Higher = follow style tags more closely
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">Creativity</Label>
                        <span className="text-xs font-mono">{weirdnessConstraint.toFixed(2)}</span>
                      </div>
                      <Slider
                        value={[weirdnessConstraint]}
                        onValueChange={([v]) => setWeirdnessConstraint(v)}
                        min={0}
                        max={1}
                        step={0.05}
                        className="w-full"
                      />
                      <p className="text-xs text-muted-foreground">
                        Higher = more experimental/creative variations
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Vocal Gender (optional)</Label>
                      <Select value={vocalGender || undefined} onValueChange={(v) => setVocalGender(v as 'm' | 'f')}>
                        <SelectTrigger>
                          <SelectValue placeholder="Auto (no preference)" />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
                          <SelectItem value="m">Male</SelectItem>
                          <SelectItem value="f">Female</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Avoid Tags (optional)</Label>
                      <Input
                        placeholder="e.g., Heavy Metal, Dubstep"
                        value={negativeTags}
                        onChange={(e) => setNegativeTags(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Styles to avoid in the remix
                      </p>
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                <Button
                  type="button"
                  onClick={handleGenerateRemix}
                  disabled={generating || polling || loading}
                  className="w-full"
                >
                  {generating || polling ? 'Generating Remix...' : 'Generate Remix'}
                </Button>
              </CollapsibleContent>
            </CardContent>
          </Card>
        </Collapsible>
      )}

      {isOwner && remixes.length < 3 && (
        <Collapsible open={showUploadSection} onOpenChange={setShowUploadSection}>
          <Card className="glass-card">
            <CardContent className="pt-6 space-y-4">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-0 h-auto hover:bg-transparent">
                  <div className="flex items-center gap-2">
                    <Upload className="h-4 w-4 text-primary" />
                    <Label className="cursor-pointer">Upload Pre-existing Remix</Label>
                    <Badge variant="secondary">{remixes.length}/3</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {showUploadSection ? 'Hide' : 'Show'}
                  </span>
                </Button>
              </CollapsibleTrigger>

              <CollapsibleContent className="space-y-3 pt-2">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1">Remix Name (optional)</Label>
                  <Input
                    placeholder="e.g., Live Version, Radio Edit..."
                    value={remixTitle}
                    onChange={(e) => setRemixTitle(e.target.value)}
                  />
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1">Select Audio File</Label>
                  <Input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => setRemixFile(e.target.files?.[0] || null)}
                  />
                  {remixFile && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Selected: {remixFile.name}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  onClick={handleUploadRemix}
                  disabled={uploadingRemix || !remixFile}
                  className="w-full"
                >
                  {uploadingRemix ? 'Uploading...' : 'Upload Remix'}
                </Button>
              </CollapsibleContent>
            </CardContent>
          </Card>
        </Collapsible>
      )}

      {remixes.length > 0 && (
        <Collapsible open={showRemixesDisplay} onOpenChange={setShowRemixesDisplay}>
          <Card className="glass-card">
            <CardContent className="pt-4">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-0 h-auto hover:bg-transparent mb-3">
                  <div className="flex items-center gap-2">
                    <Music className="h-4 w-4 text-primary" />
                    <Label className="cursor-pointer">Remixes</Label>
                    <Badge variant="secondary">{remixes.length}</Badge>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </CollapsibleTrigger>
              
              <CollapsibleContent className="space-y-3">
                {remixes.map((remix, index) => {
                  const remixDisplayTitle = remix.title || `Remix ${index + 1}`;
                  const isEditing = editingRemixId === remix.id;

                  return (
                    <Card key={remix.id} className="glass-card border-primary/10">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              onClick={() => playTrack({
                                id: remix.id,
                                title: `${postTitle} - ${remixDisplayTitle}`,
                                artist: artistName,
                                avatarUrl: artistAvatar,
                                audioUrl: remix.remix_url,
                              })}
                              className="h-8 w-8 shrink-0"
                            >
                              <Play className="h-4 w-4" />
                            </Button>
                            {isEditing ? (
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <Input
                                  value={editingRemixTitle}
                                  onChange={(e) => setEditingRemixTitle(e.target.value)}
                                  placeholder="Remix name..."
                                  className="h-7 text-xs"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleUpdateRemixTitle(remix.id)}
                                  className="h-7 px-2"
                                >
                                  Save
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditingRemixId(null);
                                    setEditingRemixTitle('');
                                  }}
                                  className="h-7 px-2"
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <div className="flex-1 min-w-0 flex items-center gap-2">
                                <Badge variant="outline" className="text-xs truncate">
                                  {remixDisplayTitle}
                                </Badge>
                                {isOwner && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setEditingRemixId(remix.id);
                                      setEditingRemixTitle(remix.title || '');
                                    }}
                                    className="h-6 px-2 text-xs"
                                  >
                                    Edit
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                          {isOwner && !isEditing && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDeleteRemix(remix.id)}
                              className="h-6 w-6 text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </CollapsibleContent>
            </CardContent>
          </Card>
        </Collapsible>
      )}
    </div>
  );
}
