import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/components/ui/use-toast';
import { Send, ArrowLeft, MessageCircle, Search, Users, UserCheck } from 'lucide-react';
import type { User } from '@supabase/supabase-js';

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
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [connections, setConnections] = useState<any[]>([]);
  const [filteredConnections, setFilteredConnections] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadConversations();
    loadConnections();
    setupRealtimeSubscription();
  }, [user.id]);

  useEffect(() => {
    // Filter connections based on search query
    if (searchQuery.trim() === '') {
      setFilteredConnections(connections);
    } else {
      const filtered = connections.filter(connection => 
        connection.other_participant?.handle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        connection.other_participant?.display_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredConnections(filtered);
    }
  }, [searchQuery, connections]);

  const loadConnections = async () => {
    try {
      // Get accepted connections
      const { data: connectionsData, error } = await supabase
        .from('connections')
        .select('*')
        .eq('status', 'accepted')
        .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order('updated_at', { ascending: false });

      if (error) throw error;

      // Get profiles for other participants
      const participantIds = connectionsData?.map(conn => 
        conn.requester_id === user.id ? conn.recipient_id : conn.requester_id
      ) || [];

      if (participantIds.length > 0) {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, display_name, handle, avatar_url, is_verified')
          .in('user_id', participantIds);

        if (profilesError) throw profilesError;

        const profilesMap = new Map(profilesData?.map(profile => [profile.user_id, profile]) || []);

        const connectionsWithProfiles = connectionsData?.map(conn => {
          const otherParticipantId = conn.requester_id === user.id ? conn.recipient_id : conn.requester_id;
          const otherParticipant = profilesMap.get(otherParticipantId);
          
          return {
            ...conn,
            other_participant: otherParticipant ? {
              display_name: otherParticipant.display_name,
              handle: otherParticipant.handle,
              avatar_url: otherParticipant.avatar_url,
              is_verified: otherParticipant.is_verified
            } : null
          };
        }).filter(conn => conn.other_participant) || [];

        // Sort alphabetically by display name or handle
        connectionsWithProfiles.sort((a, b) => {
          const nameA = (a.other_participant?.display_name || a.other_participant?.handle || '').toLowerCase();
          const nameB = (b.other_participant?.display_name || b.other_participant?.handle || '').toLowerCase();
          return nameA.localeCompare(nameB);
        });

        setConnections(connectionsWithProfiles);
        setFilteredConnections(connectionsWithProfiles);
      } else {
        setConnections([]);
        setFilteredConnections([]);
      }
    } catch (error) {
      console.error('Error loading connections:', error);
      setConnections([]);
      setFilteredConnections([]);
    }
  };

  const loadConversations = async () => {
    try {
      // Get conversations with profile data
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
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
    const channel = supabase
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

    return () => {
      supabase.removeChannel(channel);
    };
  };

  if (loading) {
    return <div className="text-center py-8">Loading conversations...</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[600px]">
      {/* Conversations List */}
      <div className="lg:col-span-1">
        <Card className="glass-card h-full">
          <CardContent className="p-0">
            <div className="border-b border-border/50 p-4">
              <h3 className="font-semibold flex items-center gap-2 mb-3">
                <MessageCircle className="h-4 w-4" />
                Messages
              </h3>
              
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 text-sm"
                />
              </div>
            </div>
            <ScrollArea className="h-[500px]">
              {conversations.length === 0 ? (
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
                          <p className="font-medium truncate text-sm">
                            {conversation.other_participant?.display_name || 
                             `@${conversation.other_participant?.handle}`}
                          </p>
                          {conversation.unread_count > 0 && (
                            <Badge variant="secondary" className="ml-2 text-xs">
                              {conversation.unread_count}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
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

      {/* Connections List */}
      <div className="lg:col-span-1">
        <Card className="glass-card h-full">
          <CardContent className="p-0">
            <div className="border-b border-border/50 p-4">
              <h3 className="font-semibold flex items-center gap-2">
                <UserCheck className="h-4 w-4" />
                Connections ({connections.length})
              </h3>
            </div>
            <ScrollArea className="h-[500px]">
              {filteredConnections.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <Users className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-muted-foreground text-sm">
                    {searchQuery ? 'No connections match search' : 'No connections yet'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1 p-2">
                  {filteredConnections.map((connection) => (
                    <div
                      key={connection.id}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={connection.other_participant?.avatar_url || ''} />
                        <AvatarFallback className="text-xs">
                          {connection.other_participant?.display_name?.[0] || 
                           connection.other_participant?.handle?.[0] || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <p className="font-medium truncate text-sm">
                            {connection.other_participant?.display_name || 
                             `@${connection.other_participant?.handle}`}
                          </p>
                          {connection.other_participant?.is_verified && (
                            <Badge className="bg-primary text-xs">✓</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          @{connection.other_participant?.handle}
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
    </div>
  );
};

export default Messages;