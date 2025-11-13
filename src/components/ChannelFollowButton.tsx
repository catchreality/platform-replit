import { useState, useEffect } from 'react';
import { UserPlus, UserMinus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';

interface ChannelFollowButtonProps {
  channelId: string;
  currentUser: User | null;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'sm' | 'default' | 'lg';
}

export default function ChannelFollowButton({ 
  channelId, 
  currentUser, 
  className = '',
  variant = 'outline',
  size = 'sm'
}: ChannelFollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (currentUser && channelId) {
      checkFollowStatus();
    }
  }, [currentUser, channelId]);

  const checkFollowStatus = async () => {
    if (!currentUser) return;

    const { data } = await supabase
      .from('channel_follows' as any)
      .select('id')
      .eq('user_id', currentUser.id)
      .eq('channel_id', channelId)
      .single();

    setIsFollowing(!!data);
  };

  const handleFollow = async () => {
    if (!currentUser) {
      toast({
        title: "Sign in required",
        description: "Please sign in to follow channels.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      if (isFollowing) {
        // Unfollow
        const { error } = await supabase
          .from('channel_follows' as any)
          .delete()
          .eq('user_id', currentUser.id)
          .eq('channel_id', channelId);

        if (error) throw error;

        setIsFollowing(false);
        toast({
          title: "Unfollowed",
          description: "You are no longer following this channel.",
        });
      } else {
        // Follow
        const { error } = await supabase
          .from('channel_follows' as any)
          .insert({
            user_id: currentUser.id,
            channel_id: channelId
          });

        if (error) throw error;

        setIsFollowing(true);
        toast({
          title: "Following",
          description: "You are now following this channel.",
        });
      }
    } catch (error) {
      console.error('Error toggling channel follow:', error);
      toast({
        title: "Error",
        description: "Failed to update follow status. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleFollow}
      disabled={loading}
      className={className}
    >
      {isFollowing ? (
        <>
          <UserMinus className="h-4 w-4 mr-2" />
          Unfollow
        </>
      ) : (
        <>
          <UserPlus className="h-4 w-4 mr-2" />
          Follow
        </>
      )}
    </Button>
  );
}
