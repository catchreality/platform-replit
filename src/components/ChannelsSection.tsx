import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { Search, ChevronDown, ChevronRight, MoreVertical, Edit, Trash2, FolderOpen, Plus } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import EditChannelDialog from "./EditChannelDialog";
import { CreateGroupDialog } from "./CreateGroupDialog";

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
  const { toast } = useToast();
  const { isAdmin } = useIsAdmin();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [deletingChannel, setDeletingChannel] = useState<Channel | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<string | null>(null);
  const [createGroupDialogOpen, setCreateGroupDialogOpen] = useState(false);

  useEffect(() => {
    loadChannels();
    getCurrentUser();
  }, []);

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUserId(user?.id || null);
  };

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
    
    // Groups default to collapsed
    setOpenGroups(new Set());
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

  const canEditChannel = (channel: Channel) => {
    return currentUserId === channel.user_id || isAdmin;
  };

  const handleDeleteChannel = async () => {
    if (!deletingChannel) return;

    try {
      const { error } = await supabase
        .from('channels')
        .delete()
        .eq('id', deletingChannel.id);

      if (error) throw error;

      toast({
        title: "Channel deleted",
        description: "The channel has been deleted successfully"
      });

      loadChannels();
    } catch (error: any) {
      console.error('Error deleting channel:', error);
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setDeletingChannel(null);
    }
  };

  const handleDeleteGroup = async () => {
    if (!deletingGroup) return;

    try {
      const { error } = await supabase
        .from('channels')
        .delete()
        .eq('group_name', deletingGroup);

      if (error) throw error;

      toast({
        title: "Group deleted",
        description: `All channels in "${deletingGroup}" have been deleted`
      });

      loadChannels();
    } catch (error: any) {
      console.error('Error deleting group:', error);
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setDeletingGroup(null);
    }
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
        <Button
          onClick={() => setCreateGroupDialogOpen(true)}
          variant="outline"
          size="icon"
          className="glass-card border-border/50"
          title="Create new group"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-2">
        {Object.entries(groupedChannels).map(([groupName, groupChannels]) => {
          const canDeleteGroup = groupChannels.every(ch => canEditChannel(ch));
          
          return (
            <Collapsible
              key={groupName}
              open={openGroups.has(groupName)}
              onOpenChange={() => toggleGroup(groupName)}
            >
              <Card className="overflow-hidden">
                <CollapsibleTrigger asChild>
                  <div className="flex items-center justify-between p-4 hover:bg-accent cursor-pointer">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="font-semibold">{groupName}</span>
                      <span className="text-sm text-muted-foreground">
                        {groupChannels.length} {groupChannels.length === 1 ? 'channel' : 'channels'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/group/${encodeURIComponent(groupName)}`);
                        }}
                      >
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                      {canDeleteGroup && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/group/${encodeURIComponent(groupName)}`);
                              }}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Group
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingGroup(groupName);
                              }}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete Group
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                      {openGroups.has(groupName) ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="space-y-2 p-2">
                    {groupChannels.map((channel) => (
                      <div key={channel.id} className="flex items-center gap-2 group">
                        <Button
                          variant="ghost"
                          className="flex-1 justify-start gap-3 h-auto py-3"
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
                        {canEditChannel(channel) && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setEditingChannel(channel)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setDeletingChannel(channel)}
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          );
        })}
        
        {Object.keys(groupedChannels).length === 0 && (
          <Card className="p-8 text-center text-muted-foreground">
            {searchQuery ? "No channels found matching your search" : "No channels available yet"}
          </Card>
        )}
      </div>

      {/* Edit Channel Dialog */}
      <EditChannelDialog
        open={!!editingChannel}
        onOpenChange={(open) => !open && setEditingChannel(null)}
        channel={editingChannel}
        onChannelUpdated={loadChannels}
      />

      {/* Delete Channel Confirmation */}
      <AlertDialog open={!!deletingChannel} onOpenChange={(open) => !open && setDeletingChannel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Channel</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingChannel?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteChannel} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Group Confirmation */}
      <AlertDialog open={!!deletingGroup} onOpenChange={(open) => !open && setDeletingGroup(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Group</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the group "{deletingGroup}" and ALL its channels? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteGroup} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Group
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CreateGroupDialog
        open={createGroupDialogOpen}
        onOpenChange={setCreateGroupDialogOpen}
        onGroupCreated={loadChannels}
      />
    </div>
  );
}
