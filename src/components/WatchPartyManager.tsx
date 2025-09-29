import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Users, Play, Calendar, ExternalLink, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import WatchPartyController from './WatchPartyController';
import SynchronizedWatchParty from './SynchronizedWatchParty';
import WatchPartyInviteDialog from './WatchPartyInviteDialog';

interface WatchPartyManagerProps {
  selectedPost?: any;
  onClose: () => void;
  roomUrl?: string;
}

const WatchPartyManager: React.FC<WatchPartyManagerProps> = ({ selectedPost, onClose, roomUrl }) => {
  const [activeParty, setActiveParty] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [isHost, setIsHost] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [partyTitle, setPartyTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [user, setUser] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
    };
    getUser();
  }, []);

  // Check for existing active party
  useEffect(() => {
    if (!user || !selectedPost) return;

    const checkActiveParty = async () => {
      try {
        // Check if user is already in a party for this video
        const { data: existingParty, error } = await supabase
          .from('watch_parties')
          .select(`
            *,
            watch_party_participants (
              user_id,
              profiles (display_name, handle, avatar_url)
            )
          `)
          .eq('video_id', selectedPost.id)
          .eq('is_active', true)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error checking active party:', error);
          return;
        }

        if (existingParty) {
          setActiveParty(existingParty);
          setIsHost(existingParty.host_id === user.id);
          setParticipants(existingParty.watch_party_participants || []);
        }
      } catch (error) {
        console.error('Error checking active party:', error);
      }
    };

    checkActiveParty();
  }, [user, selectedPost]);

  // Subscribe to party updates
  useEffect(() => {
    if (!activeParty) return;

    const channel = supabase
      .channel(`watch-party-participants-${activeParty.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'watch_party_participants',
          filter: `party_id=eq.${activeParty.id}`
        },
        async () => {
          // Reload participants
          const { data } = await supabase
            .from('watch_party_participants')
            .select(`
              user_id,
              profiles (display_name, handle, avatar_url)
            `)
            .eq('party_id', activeParty.id)
            .eq('is_active', true);
          
          setParticipants(data || []);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeParty]);

  const createWatchParty = async () => {
    if (!user || !selectedPost || !partyTitle.trim()) return;

    setCreating(true);
    try {
      // Create watch party
      const { data: party, error: partyError } = await supabase
        .from('watch_parties')
        .insert({
          host_id: user.id,
          title: partyTitle,
          video_url: selectedPost.media_url,
          video_id: selectedPost.id
        })
        .select()
        .single();

      if (partyError) throw partyError;

      // Add host as participant
      const { error: participantError } = await supabase
        .from('watch_party_participants')
        .insert({
          party_id: party.id,
          user_id: user.id
        });

      if (participantError) throw participantError;

      // Initialize party state
      const { error: stateError } = await supabase
        .from('watch_party_state')
        .insert({
          party_id: party.id,
          playback_time: 0,
          is_playing: false,
          updated_by: user.id
        });

      if (stateError) throw stateError;

      setActiveParty(party);
      setIsHost(true);
      setShowCreateDialog(false);
      setPartyTitle('');

      toast({
        title: "Watch Party Created!",
        description: "Invite your connections to join the party"
      });

    } catch (error) {
      console.error('Error creating watch party:', error);
      toast({
        title: "Error",
        description: "Failed to create watch party",
        variant: "destructive"
      });
    } finally {
      setCreating(false);
    }
  };

  const joinWatchParty = async () => {
    if (!user || !activeParty) return;

    try {
      await supabase
        .from('watch_party_participants')
        .upsert({
          party_id: activeParty.id,
          user_id: user.id,
          is_active: true
        });

      toast({
        title: "Joined Watch Party!",
        description: `You're now watching with ${participants.length} other(s)`
      });

    } catch (error) {
      console.error('Error joining watch party:', error);
      toast({
        title: "Error",
        description: "Failed to join watch party",
        variant: "destructive"
      });
    }
  };

  const leaveWatchParty = async () => {
    if (!user || !activeParty) return;

    try {
      if (isHost) {
        // Host ending the party
        await supabase
          .from('watch_parties')
          .update({ is_active: false })
          .eq('id', activeParty.id);
      } else {
        // Participant leaving
        await supabase
          .from('watch_party_participants')
          .update({ is_active: false })
          .eq('party_id', activeParty.id)
          .eq('user_id', user.id);
      }

      setActiveParty(null);
      setParticipants([]);
      setIsHost(false);
      onClose();

      toast({
        title: isHost ? "Watch Party Ended" : "Left Watch Party",
        description: isHost ? "The party has been ended for all participants" : "You've left the watch party"
      });

    } catch (error) {
      console.error('Error leaving watch party:', error);
      toast({
        title: "Error",
        description: "Failed to leave watch party",
        variant: "destructive"
      });
    }
  };

  if (!selectedPost) return null;

  const isParticipant = activeParty && (isHost || participants.some(p => p.user_id === user?.id));

  return (
    <div className="space-y-6">
      {!activeParty ? (
        // No active party - show create option
        <Card className="glass-card border-primary/20 p-6 text-center space-y-4">
          <div className="space-y-2">
            <Users className="h-12 w-12 mx-auto text-primary" />
            <h3 className="text-lg font-semibold">Start a Watch Party</h3>
            <p className="text-muted-foreground">
              Watch "{selectedPost.body || 'this video'}" together with your connections
            </p>
          </div>

          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Play className="h-4 w-4 mr-2" />
                Create Watch Party
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Watch Party</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="party-title">Party Title</Label>
                  <Input
                    id="party-title"
                    placeholder="Enter a title for your watch party"
                    value={partyTitle}
                    onChange={(e) => setPartyTitle(e.target.value)}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={createWatchParty} disabled={!partyTitle.trim() || creating}>
                    {creating ? 'Creating...' : 'Create Party'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </Card>
      ) : (
        // Active party exists
        <div className="space-y-4">
          {/* Party Info */}
          <Card className="glass-card border-primary/20 p-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold">{activeParty.title}</h3>
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  <span>Created {new Date(activeParty.created_at).toLocaleTimeString()}</span>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Badge variant={isHost ? "default" : "secondary"}>
                  {isHost ? "Host" : "Participant"}
                </Badge>
                <Badge variant="outline">
                  <Users className="h-3 w-3 mr-1" />
                  {participants.length}
                </Badge>
              </div>
            </div>

            {!isParticipant ? (
              <Button onClick={joinWatchParty} className="w-full">
                <ExternalLink className="h-4 w-4 mr-2" />
                Join Watch Party
              </Button>
            ) : (
              <Button variant="destructive" onClick={leaveWatchParty} className="w-full">
                {isHost ? "End Party" : "Leave Party"}
              </Button>
            )}
          </Card>

          {/* Video Controller (only if participant) */}
          {isParticipant && (
            roomUrl ? (
              <SynchronizedWatchParty
                partyId={activeParty.id}
                videoUrl={selectedPost.media_url}
                isHost={isHost}
                participants={participants}
                roomUrl={roomUrl}
                onInvite={() => setShowInviteDialog(true)}
              />
            ) : (
              <WatchPartyController
                partyId={activeParty.id}
                videoUrl={selectedPost.media_url}
                isHost={isHost}
                participants={participants}
                onInvite={() => setShowInviteDialog(true)}
              />
            )
          )}

          {/* Invite Dialog */}
          <WatchPartyInviteDialog
            isOpen={showInviteDialog}
            onClose={() => setShowInviteDialog(false)}
            partyId={activeParty.id}
            partyTitle={activeParty.title}
          />
        </div>
      )}
    </div>
  );
};

export default WatchPartyManager;