import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Send, Users, Search } from 'lucide-react';
import type { User } from '@supabase/supabase-js';

interface Connection {
  id: string;
  user_id: string;
  handle: string;
  display_name?: string;
  avatar_url?: string;
}

interface NewMessageDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onMessageSent: () => void;
}

const NewMessageDialog: React.FC<NewMessageDialogProps> = ({
  isOpen,
  onClose,
  currentUser,
  onMessageSent
}) => {
  const { toast } = useToast();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedConnections, setSelectedConnections] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingConnections, setLoadingConnections] = useState(true);

  useEffect(() => {
    if (isOpen) {
      loadConnections();
    }
  }, [isOpen, currentUser.id]);

  const loadConnections = async () => {
    setLoadingConnections(true);
    try {
      // Get accepted connections
      const { data: connectionsData, error: connectionsError } = await supabase
        .from('connections')
        .select('requester_id, recipient_id')
        .eq('status', 'accepted')
        .or(`requester_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`);

      if (connectionsError) throw connectionsError;

      // Get user IDs of connections
      const connectionIds = connectionsData?.map(conn => 
        conn.requester_id === currentUser.id ? conn.recipient_id : conn.requester_id
      ) || [];

      if (connectionIds.length === 0) {
        setConnections([]);
        return;
      }

      // Get profiles for connections
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, handle, display_name, avatar_url')
        .in('user_id', connectionIds);

      if (profilesError) throw profilesError;

      setConnections(profilesData?.map(profile => ({
        id: profile.user_id,
        user_id: profile.user_id,
        handle: profile.handle,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url
      })) || []);
    } catch (error) {
      console.error('Error loading connections:', error);
      toast({
        title: "Error",
        description: "Failed to load connections",
        variant: "destructive"
      });
    } finally {
      setLoadingConnections(false);
    }
  };

  const filteredConnections = connections.filter(conn =>
    conn.handle.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conn.display_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleConnectionToggle = (connectionId: string) => {
    setSelectedConnections(prev =>
      prev.includes(connectionId)
        ? prev.filter(id => id !== connectionId)
        : [...prev, connectionId]
    );
  };

  const sendMessages = async () => {
    if (!message.trim() || selectedConnections.length === 0) return;

    setLoading(true);
    try {
      if (selectedConnections.length === 1) {
        // Send individual message
        const { error } = await supabase
          .from('messages')
          .insert({
            sender_id: currentUser.id,
            recipient_id: selectedConnections[0],
            content: message.trim(),
            message_type: 'text'
          });

        if (error) throw error;
      } else {
        // Send group messages (individual messages to each recipient)
        const messagePromises = selectedConnections.map(recipientId =>
          supabase
            .from('messages')
            .insert({
              sender_id: currentUser.id,
              recipient_id: recipientId,
              content: `[Group Message] ${message.trim()}`,
              message_type: 'text'
            })
        );

        const results = await Promise.all(messagePromises);
        const errors = results.filter(result => result.error);
        
        if (errors.length > 0) {
          throw new Error('Some messages failed to send');
        }
      }

      toast({
        title: "Messages sent",
        description: `Message sent to ${selectedConnections.length} ${selectedConnections.length === 1 ? 'person' : 'people'}`
      });

      // Reset form
      setMessage('');
      setSelectedConnections([]);
      onMessageSent();
      onClose();
    } catch (error) {
      console.error('Error sending messages:', error);
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] glass-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            New Message
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search connections */}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search connections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Connections list */}
          <div className="border rounded-lg">
            <div className="p-3 border-b">
              <h3 className="font-medium flex items-center gap-2">
                <Users className="h-4 w-4" />
                Select Recipients ({selectedConnections.length})
              </h3>
            </div>
            
            <ScrollArea className="h-48">
              {loadingConnections ? (
                <div className="p-4 text-center text-muted-foreground">
                  Loading connections...
                </div>
              ) : filteredConnections.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">
                  {connections.length === 0 ? 'No connections found' : 'No connections match your search'}
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {filteredConnections.map((connection) => (
                    <div
                      key={connection.id}
                      className="flex items-center space-x-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                      onClick={() => handleConnectionToggle(connection.id)}
                    >
                      <Checkbox
                        checked={selectedConnections.includes(connection.id)}
                        onChange={() => {}} // Controlled by parent div click
                      />
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={connection.avatar_url || ''} />
                        <AvatarFallback>
                          {connection.display_name?.[0] || connection.handle[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium text-sm">
                          {connection.display_name || connection.handle}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          @{connection.handle}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Message input */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Message</label>
            <Textarea
              placeholder={selectedConnections.length > 1 
                ? "Type your group message..." 
                : "Type your message..."}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              onClick={sendMessages}
              disabled={loading || !message.trim() || selectedConnections.length === 0}
              className="bg-gradient-orb"
            >
              {loading ? 'Sending...' : 'Send Message'}
              <Send className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NewMessageDialog;