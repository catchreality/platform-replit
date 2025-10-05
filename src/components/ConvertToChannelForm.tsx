import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ConvertToChannelFormProps {
  profile: any;
}

export default function ConvertToChannelForm({ profile }: ConvertToChannelFormProps) {
  const [channelName, setChannelName] = useState(profile?.display_name || profile?.handle || '');
  const [description, setDescription] = useState(profile?.bio || '');
  const [groupName, setGroupName] = useState('');
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  // Load available groups
  useState(() => {
    const loadGroups = async () => {
      const { data, error } = await supabase
        .from('channel_groups')
        .select('*')
        .order('name');
      
      if (!error && data) {
        setGroups(data);
      }
    };
    loadGroups();
  });

  const handleConvert = async () => {
    if (!channelName.trim() || !groupName.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide a channel name and select a group.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Create the channel
      const { data: channelData, error: channelError } = await supabase
        .from('channels')
        .insert({
          name: channelName.trim(),
          description: description.trim() || null,
          group_name: groupName,
          user_id: profile.user_id,
          avatar_url: profile.avatar_url,
          banner_url: profile.banner_url
        })
        .select()
        .single();

      if (channelError) throw channelError;

      // Migrate all video and music posts to the new channel
      const { error: postsError } = await supabase
        .from('posts')
        .update({ channel_id: channelData.id })
        .eq('author_id', profile.user_id)
        .in('content_type', ['video', 'music']);

      if (postsError) {
        console.error('Error migrating posts:', postsError);
        toast({
          title: "Warning",
          description: "Channel created but some content may not have been migrated",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Channel created!",
          description: "Profile converted to channel with all video and music content migrated."
        });
      }

      // Navigate to the new channel page
      navigate(`/channel/${channelData.id}`);
    } catch (error: any) {
      console.error('Conversion error:', error);
      toast({
        title: "Conversion failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="channelName">Channel Name</Label>
        <Input
          id="channelName"
          value={channelName}
          onChange={(e) => setChannelName(e.target.value)}
          placeholder="Enter channel name"
        />
      </div>

      <div>
        <Label htmlFor="groupName">Channel Group</Label>
        <Select value={groupName} onValueChange={setGroupName}>
          <SelectTrigger>
            <SelectValue placeholder="Select a group" />
          </SelectTrigger>
          <SelectContent>
            {groups.map((group) => (
              <SelectItem key={group.id} value={group.name}>
                {group.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground mt-1">
          The channel will appear in this group in the Watch section
        </p>
      </div>

      <div>
        <Label htmlFor="description">Description (Optional)</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your channel"
          rows={3}
        />
      </div>

      <div className="bg-muted/50 p-4 rounded-lg">
        <p className="text-sm text-muted-foreground">
          This will create a new channel in the Watch section and migrate all video and music content from this profile to the channel. 
          The profile will remain active and separate from the channel.
        </p>
      </div>

      <Button 
        onClick={handleConvert} 
        disabled={loading || !channelName.trim() || !groupName.trim()}
        className="w-full bg-gradient-orb"
      >
        {loading ? "Converting..." : "Convert to Channel"}
      </Button>
    </div>
  );
}
