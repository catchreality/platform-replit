import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { Search, ChevronDown, ChevronRight } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface Channel {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  group_name: string;
  user_id: string;
}

interface GroupedChannels {
  [groupName: string]: Channel[];
}

interface ChannelsSectionProps {
  onChannelSelect?: (channelId: string) => void;
}

export function ChannelsSection({ onChannelSelect }: ChannelsSectionProps) {
  const navigate = useNavigate();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadChannels();
  }, []);

  const loadChannels = async () => {
    const { data, error } = await supabase
      .from("channels")
      .select("*")
      .order("group_name", { ascending: true })
      .order("name", { ascending: true });

    if (error) {
      console.error("Error loading channels:", error);
      return;
    }

    setChannels(data || []);
    
    // Open all groups by default
    const groups = new Set(data?.map(ch => ch.group_name) || []);
    setOpenGroups(groups);
  };

  const toggleGroup = (groupName: string) => {
    const newOpenGroups = new Set(openGroups);
    if (newOpenGroups.has(groupName)) {
      newOpenGroups.delete(groupName);
    } else {
      newOpenGroups.add(groupName);
    }
    setOpenGroups(newOpenGroups);
  };

  const filteredChannels = channels.filter(channel =>
    channel.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    channel.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedChannels = filteredChannels.reduce<GroupedChannels>((acc, channel) => {
    if (!acc[channel.group_name]) {
      acc[channel.group_name] = [];
    }
    acc[channel.group_name].push(channel);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search channels..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        {Object.entries(groupedChannels).map(([groupName, groupChannels]) => (
          <Collapsible
            key={groupName}
            open={openGroups.has(groupName)}
            onOpenChange={() => toggleGroup(groupName)}
          >
            <Card className="overflow-hidden">
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-between p-4 hover:bg-accent"
                >
                  <span className="font-semibold">{groupName}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      {groupChannels.length} {groupChannels.length === 1 ? 'channel' : 'channels'}
                    </span>
                    {openGroups.has(groupName) ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </div>
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="space-y-2 p-2">
                  {groupChannels.map((channel) => (
                    <Button
                      key={channel.id}
                      variant="ghost"
                      className="w-full justify-start gap-3 h-auto py-3"
                      onClick={() => {
                        onChannelSelect?.(channel.id);
                        navigate(`/channel/${channel.id}`);
                      }}
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={channel.avatar_url || undefined} />
                        <AvatarFallback>
                          {channel.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 text-left">
                        <div className="font-medium">{channel.name}</div>
                        {channel.description && (
                          <div className="text-sm text-muted-foreground line-clamp-1">
                            {channel.description}
                          </div>
                        )}
                      </div>
                    </Button>
                  ))}
                </div>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        ))}
        
        {Object.keys(groupedChannels).length === 0 && (
          <Card className="p-8 text-center text-muted-foreground">
            {searchQuery ? "No channels found matching your search" : "No channels available yet"}
          </Card>
        )}
      </div>
    </div>
  );
}
