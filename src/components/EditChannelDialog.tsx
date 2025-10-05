import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Check, ChevronsUpDown, Upload, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface EditChannelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channel: any;
  onChannelUpdated: () => void;
}

export default function EditChannelDialog({ open, onOpenChange, channel, onChannelUpdated }: EditChannelDialogProps) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [groupName, setGroupName] = useState('');
  const [searchValue, setSearchValue] = useState('');
  const [existingGroups, setExistingGroups] = useState<string[]>([]);
  const [openGroupCombo, setOpenGroupCombo] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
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
    if (!name.trim() || !groupName.trim()) {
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-md">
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
            <Label>Group *</Label>
            <Popover open={openGroupCombo} onOpenChange={setOpenGroupCombo}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={openGroupCombo}
                  className="w-full justify-between"
                >
                  {groupName || "Select or create group..."}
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
                onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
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
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? 'Updating...' : 'Update Channel'}
            </Button>
          </div>
        </form>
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
    </Dialog>
  );
}
