import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Search, Send, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

interface WatchPartyInviteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  partyId: string;
  partyTitle: string;
}

const WatchPartyInviteDialog: React.FC<WatchPartyInviteDialogProps> = ({
  isOpen,
  onClose,
  partyId,
  partyTitle
}) => {
  const [connections, setConnections] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [inviting, setInviting] = useState(false);
  const [currentParticipants, setCurrentParticipants] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  // Load user connections
  useEffect(() => {
    if (!isOpen) return;

    const loadConnections = async () => {
      try {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) return;

        // Get accepted connections
        const { data: connectionData, error } = await supabase
          .from('connections')
          .select(`
            *,
            requester_profile:profiles!connections_requester_id_fkey(user_id, display_name, handle, avatar_url),
            recipient_profile:profiles!connections_recipient_id_fkey(user_id, display_name, handle, avatar_url)
          `)
          .eq('status', 'accepted')
          .or(`requester_id.eq.${user.user.id},recipient_id.eq.${user.user.id}`);

        if (error) throw error;

        // Process connections to get the other user's profile
        const processedConnections = connectionData?.map(conn => {
          const isRequester = conn.requester_id === user.user.id;
          return isRequester ? conn.recipient_profile : conn.requester_profile;
        }) || [];

        setConnections(processedConnections);

        // Load current participants
        const { data: participantData, error: participantError } = await supabase
          .from('watch_party_participants')
          .select('user_id')
          .eq('party_id', partyId)
          .eq('is_active', true);

        if (participantError) throw participantError;

        const participantIds = new Set(participantData?.map(p => p.user_id) || []);
        setCurrentParticipants(participantIds);

      } catch (error) {
        console.error('Error loading connections:', error);
        toast({
          title: "Error",
          description: "Failed to load connections",
          variant: "destructive"
        });
      }
    };

    loadConnections();
  }, [isOpen, partyId]);

  // Filter connections based on search
  const filteredConnections = connections.filter(conn =>
    conn.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conn.handle?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleUserSelection = (userId: string) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const sendInvites = async () => {
    if (selectedUsers.size === 0) return;

    setInviting(true);
    try {
      const invitePromises = Array.from(selectedUsers).map(async (userId) => {
        // Add user to party participants
        const { error } = await supabase
          .from('watch_party_participants')
          .upsert({
            party_id: partyId,
            user_id: userId,
            is_active: true
          });

        if (error) throw error;

        // Send a message notification (optional)
        const { data: currentUser } = await supabase.auth.getUser();
        if (currentUser.user) {
          await supabase
            .from('messages')
            .insert({
              sender_id: currentUser.user.id,
              recipient_id: userId,
              content: `🎬 You've been invited to join "${partyTitle}" watch party! Check the Watch section to join.`,
              message_type: 'watch_party_invite'
            });
        }
      });

      await Promise.all(invitePromises);

      toast({
        title: "Invites Sent!",
        description: `Invited ${selectedUsers.size} user(s) to the watch party`,
      });

      setSelectedUsers(new Set());
      onClose();

    } catch (error) {
      console.error('Error sending invites:', error);
      toast({
        title: "Error",
        description: "Failed to send invites",
        variant: "destructive"
      });
    } finally {
      setInviting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Invite to Watch Party</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search connections..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Selected count */}
          {selectedUsers.size > 0 && (
            <Badge variant="secondary">
              {selectedUsers.size} user(s) selected
            </Badge>
          )}

          {/* Connections list */}
          <div className="max-h-60 overflow-y-auto space-y-2">
            {filteredConnections.length === 0 ? (
              <div className="text-center text-muted-foreground py-4">
                {searchTerm ? 'No connections found' : 'No connections to invite'}
              </div>
            ) : (
              filteredConnections.map((connection) => {
                const isSelected = selectedUsers.has(connection.user_id);
                const isAlreadyParticipant = currentParticipants.has(connection.user_id);

                return (
                  <div
                    key={connection.user_id}
                    className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-primary/10 border-primary' 
                        : isAlreadyParticipant
                        ? 'bg-muted border-muted-foreground/20 cursor-not-allowed'
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => !isAlreadyParticipant && toggleUserSelection(connection.user_id)}
                  >
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={connection.avatar_url} />
                        <AvatarFallback>
                          {connection.display_name?.charAt(0) || connection.handle?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div>
                        <div className="font-medium text-sm">
                          {connection.display_name || connection.handle}
                        </div>
                        {connection.display_name && (
                          <div className="text-xs text-muted-foreground">
                            @{connection.handle}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center">
                      {isAlreadyParticipant ? (
                        <Badge variant="outline" className="text-xs">
                          Already joined
                        </Badge>
                      ) : isSelected ? (
                        <Check className="h-4 w-4 text-primary" />
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={sendInvites}
              disabled={selectedUsers.size === 0 || inviting}
            >
              <Send className="h-4 w-4 mr-2" />
              {inviting ? 'Sending...' : `Invite ${selectedUsers.size || ''}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WatchPartyInviteDialog;