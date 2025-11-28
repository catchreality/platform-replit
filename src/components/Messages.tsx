import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/components/ui/use-toast';
import { Send, ArrowLeft, MessageCircle, Plus, Video } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import NewMessageDialog from './NewMessageDialog';
import DraggableVideoChat from './DraggableVideoChat';
import { useLocation } from 'react-router-dom';

interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: string;
  read_at: string | null;
  created_at: string;
  sender?: {
    display_name: string | null;
    handle: string;
    avatar_url: string | null;
  } | null;
}

interface Conversation {
  id: string;
  participant_1: string;
  participant_2: string;
  last_message_at: string;
  other_participant?: {
    display_name: string | null;
    handle: string;
    avatar_url: string | null;
  } | null;
  last_message?: {
    content: string;
    sender_id: string;
  } | null;
  unread_count: number;
}

interface MessagesProps {
  user: User;
}

const Messages: React.FC<MessagesProps> = ({ user }) => {
  const { toast } = useToast();
  const location = useLocation();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewMessageDialog, setShowNewMessageDialog] = useState(false);
  const [showVideoChat, setShowVideoChat] = useState(false);
  const [connectionRequests, setConnectionRequests] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadConversations();
    loadConnectionRequests();
    setupRealtimeSubscription();
  }, [user.id]);

  const loadConnectionRequests = async () => {
    try {
      const { data, error } = await supabase
        .from('connections')
        .select(`
          *,
          requester:profiles!connections_requester_id_fkey(display_name, handle, avatar_url)
        `)
        .eq('recipient_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setConnectionRequests(data || []);
    } catch (error) {
      console.error('Error loading connection requests:', error);
    }
  };

  const handleAcceptConnection = async (connectionId: string) => {
    try {
      const { error } = await supabase
        .from('connections')
        .update({ status: 'accepted' })
        .eq('id', connectionId);

      if (error) throw error;

      toast({
        title: "Connection accepted",
        description: "You are now connected!",
      });

      loadConnectionRequests();
    } catch (error) {
      console.error('Error accepting connection:', error);
      toast({
        title: "Error",
        description: "Failed to accept connection request",
        variant: "destructive",
      });
    }
  };

  const handleRejectConnection = async (connectionId: string) => {
    try {
      const { error } = await supabase
        .from('connections')
        .delete()
        .eq('id', connectionId);

      if (error) throw error;

      toast({
        title: "Connection rejected",
        description: "Connection request has been declined.",
      });

      loadConnectionRequests();
    } catch (error) {
      console.error('Error rejecting connection:', error);
      toast({
        title: "Error",
        description: "Failed to reject connection request",
        variant: "destructive",
      });
    }
  };

  const loadConversations = async () => {
    try {
      // Get conversations with profile data - only where user is a participant
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
        .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`)
        .order('last_message_at', { ascending: false });

      if (conversationsError) throw conversationsError;

      // Get profiles for participants
      const participantIds = conversationsData?.flatMap(conv => [conv.participant_1, conv.participant_2]) || [];
      const uniqueParticipantIds = [...new Set(participantIds)];

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, display_name, handle, avatar_url')
        .in('user_id', uniqueParticipantIds);

      if (profilesError) throw profilesError;

      // Get last messages
      const conversationIds = conversationsData?.map(conv => conv.id) || [];
      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select('id, content, sender_id, created_at')
        .in('id', conversationsData?.map(conv => conv.last_message_id).filter(Boolean) || []);

      if (messagesError) throw messagesError;

      const profilesMap = new Map(profilesData?.map(profile => [profile.user_id, profile]) || []);
      const messagesMap = new Map(messagesData?.map(message => [message.id, message]) || []);

      const conversationsWithOtherParticipant = conversationsData?.map(conv => {
        const otherParticipantId = conv.participant_1 === user.id ? conv.participant_2 : conv.participant_1;
        const otherParticipant = profilesMap.get(otherParticipantId);
        const lastMessage = conv.last_message_id ? messagesMap.get(conv.last_message_id) : null;

        return {
          ...conv,
          other_participant: otherParticipant ? {
            display_name: otherParticipant.display_name,
            handle: otherParticipant.handle,
            avatar_url: otherParticipant.avatar_url
          } : null,
          last_message: lastMessage ? {
            content: lastMessage.content,
            sender_id: lastMessage.sender_id
          } : null,
          unread_count: 0 // We'll implement this later
        };
      }) || [];

      setConversations(conversationsWithOtherParticipant);
      
      // Check if we should open a conversation with a specific user from navigation
      const locationState = location.state as { selectedUserId?: string } | null;
      if (locationState?.selectedUserId) {
        const conversationWithUser = conversationsWithOtherParticipant.find(conv => 
          conv.participant_1 === locationState.selectedUserId || 
          conv.participant_2 === locationState.selectedUserId
        );
        
        if (conversationWithUser) {
          setSelectedConversation(conversationWithUser);
          loadMessages(conversationWithUser.id);
        }
        
        // Clear the location state
        window.history.replaceState({}, document.title);
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
      toast({
        title: "Error",
        description: "Failed to load conversations",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (conversationId: string) => {
    try {
      // Get the conversation to find the other participant
      const conversation = conversations.find(c => c.id === conversationId);
      if (!conversation) return;

      const otherParticipantId = conversation.participant_1 === user.id 
        ? conversation.participant_2 
        : conversation.participant_1;

      // Get messages between the two participants
      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},recipient_id.eq.${otherParticipantId}),and(sender_id.eq.${otherParticipantId},recipient_id.eq.${user.id})`)
        .order('created_at', { ascending: true });

      if (messagesError) throw messagesError;

      // Get sender profiles
      const senderIds = [...new Set(messagesData?.map(msg => msg.sender_id) || [])];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, display_name, handle, avatar_url')
        .in('user_id', senderIds);

      if (profilesError) throw profilesError;

      const profilesMap = new Map(profilesData?.map(profile => [profile.user_id, profile]) || []);

      const messagesWithSender = messagesData?.map(msg => {
        const sender = profilesMap.get(msg.sender_id);
        return {
          ...msg,
          sender: sender ? {
            display_name: sender.display_name,
            handle: sender.handle,
            avatar_url: sender.avatar_url
          } : null
        };
      }) || [];

      setMessages(messagesWithSender);

      // Mark messages as read
      const unreadMessages = messagesWithSender.filter(msg => 
        msg.recipient_id === user.id && !msg.read_at
      );

      if (unreadMessages.length > 0) {
        await supabase
          .from('messages')
          .update({ read_at: new Date().toISOString() })
          .in('id', unreadMessages.map(msg => msg.id));
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      toast({
        title: "Error",
        description: "Failed to load messages",
        variant: "destructive",
      });
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const otherParticipantId = selectedConversation.participant_1 === user.id 
      ? selectedConversation.participant_2 
      : selectedConversation.participant_1;

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          recipient_id: otherParticipantId,
          content: newMessage.trim(),
          message_type: 'text'
        });

      if (error) throw error;

      setNewMessage('');
      await loadMessages(selectedConversation.id);
      await loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    }
  };

  const setupRealtimeSubscription = () => {
    const messagesChannel = supabase
      .channel('messages-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `or(sender_id.eq.${user.id},recipient_id.eq.${user.id})`
        },
        () => {
          if (selectedConversation) {
            loadMessages(selectedConversation.id);
          }
          loadConversations();
        }
      )
      .subscribe();

    const connectionsChannel = supabase
      .channel('connections-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'connections',
          filter: `recipient_id=eq.${user.id}`
        },
        () => {
          loadConnectionRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(connectionsChannel);
    };
  };

  if (loading) {
    return <div className="text-center py-8">Loading conversations...</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
      {/* Conversations List */}
      <div className="lg:col-span-1">
        <Card className="glass-card h-full">
          <CardContent className="p-0">
            <div className="border-b border-border/50 p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" />
                  Messages
                </h3>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowVideoChat(true)}
                  >
                    <Video className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setShowNewMessageDialog(true)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
            <ScrollArea className="h-[500px]">
              {/* Connection Requests Section */}
              {connectionRequests.length > 0 && (
                <div className="border-b border-border/50 p-4 bg-accent/20">
                  <h4 className="font-semibold text-sm mb-3">Connection Requests</h4>
                  {connectionRequests.map((request) => (
                    <div key={request.id} className="mb-3 p-3 bg-background rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={request.requester?.avatar_url || ''} />
                          <AvatarFallback>
                            {request.requester?.display_name?.[0] || request.requester?.handle?.[0] || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm">
                            {request.requester?.display_name || request.requester?.handle}
                          </p>
                          {request.message && (
                            <p className="text-xs text-muted-foreground truncate">
                              {request.message}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <Button
                          size="sm"
                          onClick={() => handleAcceptConnection(request.id)}
                          className="flex-1"
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRejectConnection(request.id)}
                          className="flex-1"
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Conversations List */}
              {conversations.length === 0 && connectionRequests.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <p className="text-muted-foreground">No conversations yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Connect with others to start messaging!
                  </p>
                </div>
              ) : (
                <div className="space-y-1 p-2">
                  {conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      onClick={() => {
                        setSelectedConversation(conversation);
                        loadMessages(conversation.id);
                      }}
                      className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors hover:bg-muted/50 ${
                        selectedConversation?.id === conversation.id ? 'bg-muted' : ''
                      }`}
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={conversation.other_participant?.avatar_url || ''} />
                        <AvatarFallback>
                          {conversation.other_participant?.display_name?.[0] || 
                           conversation.other_participant?.handle?.[0] || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium truncate">
                            {conversation.other_participant?.display_name || 
                             `@${conversation.other_participant?.handle}`}
                          </p>
                          {conversation.unread_count > 0 && (
                            <Badge variant="secondary" className="ml-2">
                              {conversation.unread_count}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {conversation.last_message?.content || 'No messages yet'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(conversation.last_message_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Message Thread */}
      <div className="lg:col-span-2">
        <Card className="glass-card h-full">
          <CardContent className="p-0 flex flex-col h-full">
            {selectedConversation ? (
              <>
                {/* Header */}
                <div className="border-b border-border/50 p-4 flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedConversation(null)}
                    className="lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={selectedConversation.other_participant?.avatar_url || ''} />
                    <AvatarFallback>
                      {selectedConversation.other_participant?.display_name?.[0] || 
                       selectedConversation.other_participant?.handle?.[0] || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">
                      {selectedConversation.other_participant?.display_name || 
                       `@${selectedConversation.other_participant?.handle}`}
                    </p>
                  </div>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {messages.map((message) => {
                      const isOwnMessage = message.sender_id === user.id;
                      return (
                        <div
                          key={message.id}
                          className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[70%] rounded-lg px-3 py-2 ${
                              isOwnMessage
                                ? 'bg-primary text-primary-foreground ml-12'
                                : 'bg-muted mr-12'
                            }`}
                          >
                            <p className="text-sm">{message.content}</p>
                            <p className={`text-xs mt-1 ${
                              isOwnMessage ? 'text-primary-foreground/70' : 'text-muted-foreground'
                            }`}>
                              {new Date(message.created_at).toLocaleTimeString([], { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Message Input */}
                <div className="border-t border-border/50 p-4">
                  <div className="flex gap-2">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..."
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          sendMessage();
                        }
                      }}
                      className="flex-1"
                    />
                    <Button onClick={sendMessage} disabled={!newMessage.trim()}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">Select a conversation to start messaging</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* New Message Dialog */}
      <NewMessageDialog
        isOpen={showNewMessageDialog}
        onClose={() => setShowNewMessageDialog(false)}
        currentUser={user}
        onMessageSent={() => {
          loadConversations();
        }}
      />

      {/* Video Chat */}
      <DraggableVideoChat
        isOpen={showVideoChat}
        onClose={() => setShowVideoChat(false)}
      />
    </div>
  );
};

export default Messages;