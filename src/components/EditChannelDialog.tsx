import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Check, ChevronsUpDown, Upload, Trash2, X, UserPlus } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import ImageCropper from '@/components/ImageCropper';

interface Profile {
  user_id: string;
  handle: string;
  display_name: string | null;
  avatar_url: string | null;
  email: string | null;
}

interface Collaborator {
  id: string;
  user_id: string;
  profiles: Profile;
}

interface EditChannelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channel: any;
  onChannelUpdated: () => void;
  collaborators?: Collaborator[];
  allProfiles?: Profile[];
  adminSearchQuery?: string;
  setAdminSearchQuery?: (query: string) => void;
  onAddCollaborator?: (userId: string, showAvatar?: boolean) => void;
  onRemoveCollaborator?: (collaboratorId: string) => void;
  isOwner?: boolean;
  displayCollaborators?: Collaborator[];
  collaboratorSearchQuery?: string;
  setCollaboratorSearchQuery?: (query: string) => void;
  onAddDisplayCollaborator?: (userId: string) => void;
  onRemoveDisplayCollaborator?: (collaboratorId: string) => void;
}

export default function EditChannelDialog({ 
  open, 
  onOpenChange, 
  channel, 
  onChannelUpdated,
  collaborators = [],
  allProfiles = [],
  adminSearchQuery = "",
  setAdminSearchQuery = () => {},
  onAddCollaborator = () => {},
  onRemoveCollaborator = () => {},
  isOwner = false,
  displayCollaborators = [],
  collaboratorSearchQuery = "",
  setCollaboratorSearchQuery = () => {},
  onAddDisplayCollaborator = () => {},
  onRemoveDisplayCollaborator = () => {}
}: EditChannelDialogProps) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAdminToAdd, setSelectedAdminToAdd] = useState<{userId: string, showAvatar: boolean} | null>(null);
  const [groupName, setGroupName] = useState('');
  const [searchValue, setSearchValue] = useState('');
  const [existingGroups, setExistingGroups] = useState<string[]>([]);
  const [openGroupCombo, setOpenGroupCombo] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isBannerCropperOpen, setIsBannerCropperOpen] = useState(false);
  const [isAvatarCropperOpen, setIsAvatarCropperOpen] = useState(false);
  const [imageToEdit, setImageToEdit] = useState<string>("");
  const [pendingBannerFile, setPendingBannerFile] = useState<File | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadExistingGroups();
  }, []);

  useEffect(() => {
    if (channel && open) {
      setName(channel.name || '');
      setDescription(channel.description || '');
      setGroupName(channel.group_name || '');
      setAvatarFile(null);
      setBannerFile(null);
    }
  }, [channel, open]);

  const loadExistingGroups = async () => {
    // Fetch from both channel_groups and channels tables to get all unique group names
    const [groupsResult, channelsResult] = await Promise.all([
      supabase.from('channel_groups').select('name').order('name'),
      supabase.from('channels').select('group_name').order('group_name')
    ]);
    
    const groupNames = new Set<string>();
    
    // Add groups from channel_groups table
    if (!groupsResult.error && groupsResult.data) {
      groupsResult.data.forEach(g => groupNames.add(g.name));
    }
    
    // Add unique group names from channels table
    if (!channelsResult.error && channelsResult.data) {
      channelsResult.data.forEach(c => {
        if (c.group_name) groupNames.add(c.group_name);
      });
    }
    
    setExistingGroups(Array.from(groupNames).sort());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      let avatarUrl = channel.avatar_url;
      let bannerUrl = channel.banner_url;

      // Upload avatar if new one selected
      if (avatarFile) {
        const avatarExt = avatarFile.name.split('.').pop();
        const avatarPath = `${user.id}/channel-avatar-${Date.now()}.${avatarExt}`;
        const { error: avatarError } = await supabase.storage
          .from('avatars')
          .upload(avatarPath, avatarFile, { upsert: true });
        
        if (avatarError) throw avatarError;
        
        const { data: avatarData } = supabase.storage
          .from('avatars')
          .getPublicUrl(avatarPath);
        avatarUrl = avatarData.publicUrl;
      }

      // Upload banner if new one selected
      if (bannerFile) {
        const bannerExt = bannerFile.name.split('.').pop();
        const bannerPath = `${user.id}/channel-banner-${Date.now()}.${bannerExt}`;
        const { error: bannerError } = await supabase.storage
          .from('banners')
          .upload(bannerPath, bannerFile, { upsert: true });
        
        if (bannerError) throw bannerError;
        
        const { data: bannerData } = supabase.storage
          .from('banners')
          .getPublicUrl(bannerPath);
        bannerUrl = bannerData.publicUrl;
      }

      const { error: updateError } = await supabase
        .from('channels')
        .update({
          name: name.trim(),
          description: description.trim(),
          group_name: groupName.trim(),
          avatar_url: avatarUrl,
          banner_url: bannerUrl,
        })
        .eq('id', channel.id);

      if (updateError) throw updateError;

      toast({
        title: "Channel updated",
        description: "Your channel has been updated successfully"
      });

      onChannelUpdated();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating channel:', error);
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToEdit(reader.result as string);
        setIsAvatarCropperOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarCropComplete = (croppedBlob: Blob) => {
    const file = new File([croppedBlob], pendingAvatarFile?.name || 'avatar.jpg', {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
    setAvatarFile(file);
    setPendingAvatarFile(null);
    setImageToEdit('');
  };

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToEdit(reader.result as string);
        setIsBannerCropperOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBannerCropComplete = (croppedBlob: Blob) => {
    const file = new File([croppedBlob], pendingBannerFile?.name || 'banner.jpg', {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
    setBannerFile(file);
    setPendingBannerFile(null);
    setImageToEdit('');
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('channels')
        .delete()
        .eq('id', channel.id);

      if (error) throw error;

      toast({
        title: "Channel deleted",
        description: "Channel has been deleted successfully"
      });

      onChannelUpdated();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error deleting channel:', error);
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      setShowDeleteDialog(false);
    }
  };

  const filteredProfiles = allProfiles.filter(profile => {
    const searchLower = adminSearchQuery.toLowerCase();
    return (
      profile.handle.toLowerCase().includes(searchLower) ||
      (profile.display_name || "").toLowerCase().includes(searchLower) ||
      (profile.email || "").toLowerCase().includes(searchLower)
    );
  });

  const filteredCollaboratorProfiles = allProfiles.filter(profile => {
    const searchLower = collaboratorSearchQuery.toLowerCase();
    return (
      profile.handle.toLowerCase().includes(searchLower) ||
      (profile.display_name || "").toLowerCase().includes(searchLower) ||
      (profile.email || "").toLowerCase().includes(searchLower)
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Channel</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Channel Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter channel name"
              required
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your channel"
              rows={3}
            />
          </div>

          <div>
            <Label>Group</Label>
            <Popover open={openGroupCombo} onOpenChange={setOpenGroupCombo}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={openGroupCombo}
                  className="w-full justify-between"
                >
                  {groupName || "No Group"}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0">
                <Command shouldFilter={false}>
                  <CommandInput 
                    placeholder="Search or type new group..." 
                    value={searchValue}
                    onValueChange={setSearchValue}
                  />
                  <CommandEmpty>
                    <div 
                      className="px-2 py-1.5 text-sm cursor-pointer hover:bg-accent"
                      onClick={() => {
                        if (searchValue.trim()) {
                          setGroupName(searchValue.trim());
                          setSearchValue('');
                          setOpenGroupCombo(false);
                        }
                      }}
                    >
                      Create "{searchValue}"
                    </div>
                  </CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      key="no-group"
                      value="no-group"
                      onSelect={() => {
                        setGroupName("");
                        setSearchValue('');
                        setOpenGroupCombo(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          !groupName ? "opacity-100" : "opacity-0"
                        )}
                      />
                      No Group
                    </CommandItem>
                    {existingGroups
                      .filter(group => 
                        group.toLowerCase().includes(searchValue.toLowerCase())
                      )
                      .map((group) => (
                        <CommandItem
                          key={group}
                          value={group}
                          onSelect={() => {
                            setGroupName(group);
                            setSearchValue('');
                            setOpenGroupCombo(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              groupName === group ? "opacity-100" : "opacity-0"
                            )}
                          />
                          {group}
                        </CommandItem>
                      ))}
                  </CommandGroup>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label htmlFor="avatar">Avatar</Label>
            <div className="flex items-center gap-2">
              <Input
                id="avatar"
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('avatar')?.click()}
                className="w-full"
              >
                <Upload className="h-4 w-4 mr-2" />
                {avatarFile ? avatarFile.name : 'Upload new avatar'}
              </Button>
            </div>
          </div>

          <div>
            <Label htmlFor="banner">Banner</Label>
            <div className="flex items-center gap-2">
              <Input
                id="banner"
                type="file"
                accept="image/*"
                onChange={handleBannerUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('banner')?.click()}
                className="w-full"
              >
                <Upload className="h-4 w-4 mr-2" />
                {bannerFile ? bannerFile.name : 'Upload new banner'}
              </Button>
            </div>
          </div>

          <div className="flex gap-2">
            {isOwner && (
              <Button 
                type="button" 
                variant="destructive" 
                onClick={() => setShowDeleteDialog(true)}
                disabled={loading}
                className="flex-1"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            )}
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? 'Updating...' : 'Update Channel'}
            </Button>
          </div>
        </form>

        {/* Channel Admins Section */}
        {isOwner && (
          <div className="mt-6 pt-6 border-t space-y-4">
            <div>
              <h3 className="text-xl font-bold mb-2">Channel Admins</h3>
              <p className="text-sm text-muted-foreground">
                Channel admins can edit channel settings, access the admin tab, and create posts on the feed.
              </p>
              <p className="text-xs text-muted-foreground mt-1 italic">
                Note: Master admin (Ian Burke) has universal access across the entire platform.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <Label>Add Channel Admin</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Search by handle or email to find users
                </p>
              </div>
              
              <Input
                type="text"
                placeholder="Search by handle or email..."
                value={adminSearchQuery}
                onChange={(e) => setAdminSearchQuery(e.target.value)}
                className="w-full"
              />

              {adminSearchQuery && (
                <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-2">
                  {filteredProfiles
                    .filter(p => 
                      p.user_id !== channel?.user_id && 
                      !collaborators.some(c => c.user_id === p.user_id)
                    )
                    .map((profile) => (
                      <Card key={profile.user_id} className="p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 flex-1">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={profile.avatar_url || undefined} />
                              <AvatarFallback className="text-xs">
                                {(profile.display_name || profile.handle).slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <p className="text-sm font-medium">
                                {profile.display_name || profile.handle}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                @{profile.handle}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2">
                              <Checkbox
                                id={`show-avatar-${profile.user_id}`}
                                checked={selectedAdminToAdd?.userId === profile.user_id && selectedAdminToAdd?.showAvatar}
                                onCheckedChange={(checked) => 
                                  setSelectedAdminToAdd({userId: profile.user_id, showAvatar: checked as boolean})
                                }
                              />
                              <Label htmlFor={`show-avatar-${profile.user_id}`} className="text-xs cursor-pointer whitespace-nowrap">
                                Show avatar
                              </Label>
                            </div>
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => {
                                const showAvatar = selectedAdminToAdd?.userId === profile.user_id ? selectedAdminToAdd.showAvatar : false;
                                onAddCollaborator(profile.user_id, showAvatar);
                                setAdminSearchQuery("");
                                setSelectedAdminToAdd(null);
                              }}
                              type="button"
                            >
                              <UserPlus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  {filteredProfiles.filter(p => 
                    p.user_id !== channel?.user_id && 
                    !collaborators.some(c => c.user_id === p.user_id)
                  ).length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No users found matching "{adminSearchQuery}"
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Current Channel Admins</Label>
              {collaborators.length === 0 ? (
                <p className="text-sm text-muted-foreground">No additional admins yet. You are the only channel admin.</p>
              ) : (
                <div className="space-y-2">
                  {collaborators.map((collab) => (
                    <Card key={collab.id}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={collab.profiles.avatar_url || undefined} />
                              <AvatarFallback className="text-xs">
                                {(collab.profiles.display_name || collab.profiles.handle).slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">
                                {collab.profiles.display_name || collab.profiles.handle}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                @{collab.profiles.handle}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRemoveCollaborator(collab.id)}
                            title="Remove admin access"
                            type="button"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Channel Collaborators Section */}
        {isOwner && (
          <div className="mt-6 pt-6 border-t space-y-4">
            <div>
              <h3 className="text-xl font-bold mb-2">Channel Collaborators</h3>
              <p className="text-sm text-muted-foreground">
                Collaborators are featured on the channel page. They may or may not have admin permissions.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <Label>Add Collaborator</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Search by handle or email to find users
                </p>
              </div>
              
              <Input
                type="text"
                placeholder="Search by handle or email..."
                value={collaboratorSearchQuery}
                onChange={(e) => setCollaboratorSearchQuery(e.target.value)}
                className="w-full"
              />

              {collaboratorSearchQuery && (
                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto border rounded-lg p-2">
                  {filteredCollaboratorProfiles
                    .filter(p => 
                      p.user_id !== channel?.user_id && 
                      !displayCollaborators.some(c => c.user_id === p.user_id)
                    )
                    .map((profile) => (
                      <Button
                        key={profile.user_id}
                        variant="outline"
                        size="sm"
                        className="justify-start h-auto py-2"
                        onClick={() => {
                          onAddDisplayCollaborator(profile.user_id);
                          setCollaboratorSearchQuery("");
                        }}
                        type="button"
                      >
                        <Avatar className="h-6 w-6 mr-2">
                          <AvatarImage src={profile.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">
                            {(profile.display_name || profile.handle).slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-left">
                          <p className="text-sm font-medium">
                            {profile.display_name || profile.handle}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            @{profile.handle}
                          </p>
                        </div>
                      </Button>
                    ))}
                  {filteredCollaboratorProfiles.filter(p => 
                    p.user_id !== channel?.user_id && 
                    !displayCollaborators.some(c => c.user_id === p.user_id)
                  ).length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No users found matching "{collaboratorSearchQuery}"
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Current Collaborators</Label>
              {displayCollaborators.length === 0 ? (
                <p className="text-sm text-muted-foreground">No collaborators added yet.</p>
              ) : (
                <div className="space-y-2">
                  {displayCollaborators.map((collab) => (
                    <Card key={collab.id}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={collab.profiles.avatar_url || undefined} />
                              <AvatarFallback className="text-xs">
                                {(collab.profiles.display_name || collab.profiles.handle).slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">
                                {collab.profiles.display_name || collab.profiles.handle}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                @{collab.profiles.handle}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRemoveDisplayCollaborator(collab.id)}
                            title="Remove collaborator"
                            type="button"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Channel</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this channel? This action cannot be undone.
              All content associated with this channel will remain but will no longer be linked to it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Channel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Banner Cropper Dialog */}
      <ImageCropper
        open={isBannerCropperOpen}
        onOpenChange={setIsBannerCropperOpen}
        imageUrl={imageToEdit}
        aspectRatio={3}
        onCropComplete={handleBannerCropComplete}
      />

      {/* Avatar Cropper Dialog */}
      <ImageCropper
        open={isAvatarCropperOpen}
        onOpenChange={setIsAvatarCropperOpen}
        imageUrl={imageToEdit}
        aspectRatio={1}
        onCropComplete={handleAvatarCropComplete}
      />
    </Dialog>
  );
}
