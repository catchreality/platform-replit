import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConvertToChannelFormProps {
  profile: any;
}

export default function ConvertToChannelForm({ profile }: ConvertToChannelFormProps) {
  const [channelName, setChannelName] = useState(profile?.display_name || profile?.handle || '');
  const [description, setDescription] = useState(profile?.bio || '');
  const [groupName, setGroupName] = useState('');
  const [customGroupName, setCustomGroupName] = useState('');
  const [groups, setGroups] = useState<any[]>([]);
  const [groupPopoverOpen, setGroupPopoverOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [migrateContent, setMigrateContent] = useState(true);
  const [keepProfile, setKeepProfile] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  // Load available groups
  useEffect(() => {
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
  }, []);

  const handleConvert = async () => {
    const finalGroupName = customGroupName || groupName;
    
    if (!channelName.trim() || !finalGroupName.trim()) {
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
          group_name: finalGroupName,
          user_id: profile.user_id,
          avatar_url: profile.avatar_url,
          banner_url: profile.banner_url
        })
        .select()
        .single();

      if (channelError) throw channelError;

      // Migrate content if option is selected
      if (migrateContent) {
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
        }
      }

      toast({
        title: "Channel created!",
        description: migrateContent 
          ? "Channel created with video and music content migrated." 
          : "Channel created successfully."
      });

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
        <Popover open={groupPopoverOpen} onOpenChange={setGroupPopoverOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={groupPopoverOpen}
              className="w-full justify-between"
            >
              {customGroupName || groupName || "Select or create a group..."}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-full p-0">
            <Command>
              <CommandInput 
                placeholder="Search or type new group..." 
                value={customGroupName}
                onValueChange={setCustomGroupName}
              />
              <CommandEmpty>
                Press Enter to create "{customGroupName}"
              </CommandEmpty>
              <CommandGroup>
                {groups.map((group) => (
                  <CommandItem
                    key={group.id}
                    value={group.name}
                    onSelect={(currentValue) => {
                      setGroupName(currentValue);
                      setCustomGroupName('');
                      setGroupPopoverOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        groupName === group.name ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {group.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </Command>
          </PopoverContent>
        </Popover>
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

      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <Checkbox 
            id="migrateContent" 
            checked={migrateContent}
            onCheckedChange={(checked) => setMigrateContent(checked as boolean)}
          />
          <Label htmlFor="migrateContent" className="cursor-pointer">
            Migrate content to channel (copy all video and music posts)
          </Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox 
            id="keepProfile" 
            checked={keepProfile}
            onCheckedChange={(checked) => setKeepProfile(checked as boolean)}
          />
          <Label htmlFor="keepProfile" className="cursor-pointer">
            Keep user profile (profile remains active alongside the channel)
          </Label>
        </div>
      </div>

      <div className="bg-muted/50 p-4 rounded-lg">
        <p className="text-sm text-muted-foreground">
          This will create a new channel in the Watch section. 
          {migrateContent && " All video and music content will be copied to the channel."}
          {keepProfile ? " The profile will remain active." : " The profile functionality will be preserved."}
        </p>
      </div>

      <Button 
        onClick={handleConvert} 
        disabled={loading || !channelName.trim() || (!groupName.trim() && !customGroupName.trim())}
        className="w-full bg-gradient-orb"
      >
        {loading ? "Converting..." : "Convert to Channel"}
      </Button>
    </div>
  );
}
