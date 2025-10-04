import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Edit } from "lucide-react";
import { toast } from "sonner";
import EditGroupDialog from "@/components/EditGroupDialog";
import { useIsAdmin } from "@/hooks/useIsAdmin";

interface ChannelGroup {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  user_id: string;
}

interface Channel {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  group_name: string;
  user_id: string;
}

const Group = () => {
  const { groupName } = useParams<{ groupName: string }>();
  const navigate = useNavigate();
  const { isAdmin } = useIsAdmin();
  const [group, setGroup] = useState<ChannelGroup | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [editingGroup, setEditingGroup] = useState(false);

  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user || null);
    };
    getCurrentUser();
  }, []);

  useEffect(() => {
    if (groupName) {
      loadGroup();
      loadChannels();
    }
  }, [groupName]);

  const loadGroup = async () => {
    const { data, error } = await supabase
      .from("channel_groups")
      .select("*")
      .eq("name", decodeURIComponent(groupName!))
      .maybeSingle();

    if (error) {
      console.error("Error loading group:", error);
      toast.error("Failed to load group");
      return;
    }

    setGroup(data);
  };

  const loadChannels = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("channels")
      .select("*")
      .eq("group_name", decodeURIComponent(groupName!))
      .order("name");

    if (error) {
      console.error("Error loading channels:", error);
      toast.error("Failed to load channels");
      return;
    }

    setChannels(data || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const canEditGroup = currentUser && (
    (group && currentUser.id === group.user_id) || 
    isAdmin ||
    (!group && channels.length > 0 && currentUser.id === channels[0].user_id)
  );

  const displayName = group?.name || decodeURIComponent(groupName!);
  const bannerUrl = group?.banner_url;
  const avatarUrl = group?.avatar_url;
  const description = group?.description;

  return (
    <div className="min-h-screen pb-20">
      {/* Banner */}
      {bannerUrl && (
        <div className="w-full h-48 sm:h-64 relative">
          <img
            src={bannerUrl}
            alt="Group banner"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Group Info */}
      <div className="container mx-auto px-4 -mt-12 relative z-10">
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 mb-6">
          <Avatar className="h-32 w-32 border-4 border-background">
            <AvatarImage src={avatarUrl || undefined} />
            <AvatarFallback className="text-3xl">
              {displayName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="text-center sm:text-left flex-1 mt-6">
            <h1 className="text-3xl font-bold">{displayName}</h1>
            {description && (
              <p className="mt-2 text-muted-foreground">{description}</p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              {channels.length} {channels.length === 1 ? 'channel' : 'channels'}
            </p>
          </div>
          {canEditGroup && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditingGroup(true)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Group
              </Button>
            </div>
          )}
        </div>

        {/* Channels Grid */}
        <div className="mt-8">
          <h2 className="text-2xl font-semibold mb-4">Channels</h2>
          {channels.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                No channels in this group yet
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {channels.map((channel) => (
                <Card 
                  key={channel.id} 
                  className="overflow-hidden cursor-pointer transition-all hover:scale-105 hover:shadow-lg"
                  onClick={() => navigate(`/channel/${channel.id}`)}
                >
                  {channel.banner_url && (
                    <div className="w-full h-32 relative">
                      <img
                        src={channel.banner_url}
                        alt={`${channel.name} banner`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-16 w-16 border-2 border-background">
                        <AvatarImage src={channel.avatar_url || undefined} />
                        <AvatarFallback className="text-lg">
                          {channel.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lg truncate">{channel.name}</h3>
                        {channel.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                            {channel.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Group Dialog */}
      <EditGroupDialog
        open={editingGroup}
        onOpenChange={setEditingGroup}
        groupName={displayName}
        existingGroup={group}
        onGroupUpdated={() => {
          loadGroup();
          loadChannels();
        }}
      />
    </div>
  );
};

export default Group;
