import { useState, useEffect } from 'react';
import { UserPlus, UserCheck, Clock, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';

interface ConnectionButtonProps {
  targetUserId: string;
  currentUser: User | null;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'sm' | 'default' | 'lg';
}

export default function ConnectionButton({ 
  targetUserId, 
  currentUser, 
  className = '',
  variant = 'outline',
  size = 'sm'
}: ConnectionButtonProps) {
  const [connectionStatus, setConnectionStatus] = useState<'none' | 'pending' | 'accepted' | 'sent'>('none');
  const [loading, setLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [message, setMessage] = useState('');
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser && targetUserId && currentUser.id !== targetUserId) {
      checkConnectionStatus();
    }
  }, [currentUser, targetUserId]);

  const checkConnectionStatus = async () => {
    if (!currentUser) return;

    // Check if there's already a connection request
    const { data } = await supabase
      .from('connections')
      .select('status, requester_id')
      .or(`and(requester_id.eq.${currentUser.id},recipient_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},recipient_id.eq.${currentUser.id})`)
      .single();

    if (data) {
      if (data.status === 'accepted') {
        setConnectionStatus('accepted');
      } else if (data.status === 'pending') {
        setConnectionStatus(data.requester_id === currentUser.id ? 'sent' : 'pending');
      }
    }
  };

  const handleConnect = async () => {
    if (!currentUser) {
      toast({
        title: "Sign in required",
        description: "Please sign in to connect with users.",
        variant: "destructive"
      });
      return;
    }

    if (currentUser.id === targetUserId) {
      return; // Can't connect with yourself
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('connections')
        .insert({
          requester_id: currentUser.id,
          recipient_id: targetUserId,
          message: message || null
        });

      if (error) throw error;

      setConnectionStatus('sent');
      setIsDialogOpen(false);
      setMessage('');
      toast({
        title: "Connection request sent",
        description: "Your connection request has been sent successfully.",
      });
    } catch (error: any) {
      console.error('Error sending connection request:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to send connection request. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptConnection = async () => {
    if (!currentUser) return;

    setLoading(true);

    try {
      const { error } = await supabase
        .from('connections')
        .update({ status: 'accepted' })
        .eq('requester_id', targetUserId)
        .eq('recipient_id', currentUser.id);

      if (error) throw error;

      setConnectionStatus('accepted');
      toast({
        title: "Connection accepted",
        description: "You are now connected with this user.",
      });
    } catch (error) {
      console.error('Error accepting connection:', error);
      toast({
        title: "Error",
        description: "Failed to accept connection. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Don't show connection button for own profile
  if (!currentUser || currentUser.id === targetUserId) {
    return null;
  }

  if (connectionStatus === 'accepted') {
    return (
      <div className="flex gap-2">
        <Button
          variant={variant}
          size={size}
          disabled
          className={className}
        >
          <UserCheck className="h-4 w-4 mr-2" />
          Connected
        </Button>
        <Button
          variant="default"
          size={size}
          onClick={() => navigate('/messages', { state: { selectedUserId: targetUserId } })}
          className={className}
        >
          <MessageCircle className="h-4 w-4 mr-2" />
          Message
        </Button>
      </div>
    );
  }

  if (connectionStatus === 'sent') {
    return (
      <Button
        variant={variant}
        size={size}
        disabled
        className={className}
      >
        <Clock className="h-4 w-4 mr-2" />
        Request Sent
      </Button>
    );
  }

  if (connectionStatus === 'pending') {
    return (
      <Button
        variant="default"
        size={size}
        onClick={handleAcceptConnection}
        disabled={loading}
        className={className}
      >
        <UserCheck className="h-4 w-4 mr-2" />
        Accept Request
      </Button>
    );
  }

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={className}
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Connect
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-card border-border/50">
        <DialogHeader>
          <DialogTitle>Send Connection Request</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="message">Add a personal message (optional)</Label>
            <Textarea
              id="message"
              placeholder="Hi, I'd like to connect with you..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-2"
            />
          </div>
          <div className="flex space-x-2">
            <Button
              onClick={handleConnect}
              disabled={loading}
              className="flex-1"
            >
              Send Request
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}