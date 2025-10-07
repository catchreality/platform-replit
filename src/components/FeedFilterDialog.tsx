import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, Video, Music, Save, Trash2, Edit2, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';

const videoCategories = ['Sport', 'Film', 'Documentary', 'Art', 'Education', 'Dance', 'Comedy', 'Travel', 'Gaming', 'Technology', 'Showreels', 'Events', 'Corporate', 'Podcasts', 'AI'];
const musicCategories = ['Pop', 'Rock', 'Hip-Hop', 'EDM', 'R&B/Soul', 'Country', 'Latin', 'Reggae', 'Afrobeats', 'Jazz', 'Blues', 'Classical', 'Folk/Acoustic', 'Metal', 'Punk', 'Indie/Alternative'];

export interface FeedPreferences {
  favoriteChannels: boolean;
  recent: boolean;
  popular: boolean;
  following: boolean;
  followers: boolean;
  categories: string[];
}

export interface PreferenceGroup {
  id: string;
  name: string;
  preferences: FeedPreferences;
}

interface FeedFilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preferences: FeedPreferences;
  onPreferencesChange: (preferences: FeedPreferences) => void;
  userId: string | null;
  onGroupsChanged?: () => void;
}

export default function FeedFilterDialog({ 
  open, 
  onOpenChange, 
  preferences, 
  onPreferencesChange,
  userId,
  onGroupsChanged
}: FeedFilterDialogProps) {
  const [localPrefs, setLocalPrefs] = useState<FeedPreferences>(preferences);
  const [isVideoCategoriesOpen, setIsVideoCategoriesOpen] = useState(false);
  const [isMusicCategoriesOpen, setIsMusicCategoriesOpen] = useState(false);
  const [savedGroups, setSavedGroups] = useState<PreferenceGroup[]>([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setLocalPrefs(preferences);
  }, [preferences]);

  useEffect(() => {
    if (open && userId) {
      loadSavedGroups();
    }
  }, [open, userId]);

  const loadSavedGroups = async () => {
    if (!userId) return;
    
    const { data, error } = await supabase
      .from('feed_preference_groups')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading preference groups:', error);
      return;
    }

    setSavedGroups(data.map(group => ({
      id: group.id,
      name: group.name,
      preferences: group.preferences as unknown as FeedPreferences
    })));
  };

  const saveNewGroup = async () => {
    if (!userId || !newGroupName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a name for the preference group",
        variant: "destructive"
      });
      return;
    }

    if (savedGroups.length >= 5) {
      toast({
        title: "Limit Reached",
        description: "You can only save up to 5 preference groups",
        variant: "destructive"
      });
      return;
    }

    const { error } = await supabase
      .from('feed_preference_groups')
      .insert({
        user_id: userId,
        name: newGroupName.trim(),
        preferences: localPrefs as any
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to save preference group",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Success",
      description: "Preference group saved successfully"
    });

    setNewGroupName('');
    await loadSavedGroups();
    onGroupsChanged?.();
  };

  const updateGroup = async (groupId: string) => {
    if (!userId) return;

    const { error } = await supabase
      .from('feed_preference_groups')
      .update({
        preferences: localPrefs as any
      })
      .eq('id', groupId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update preference group",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Success",
      description: "Preference group updated successfully"
    });

    setEditingGroupId(null);
    await loadSavedGroups();
    onGroupsChanged?.();
  };

  const deleteGroup = async (groupId: string) => {
    if (!userId) return;

    const { error } = await supabase
      .from('feed_preference_groups')
      .delete()
      .eq('id', groupId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete preference group",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Success",
      description: "Preference group deleted successfully"
    });

    await loadSavedGroups();
    onGroupsChanged?.();
  };

  const loadGroup = (group: PreferenceGroup) => {
    setLocalPrefs(group.preferences);
    setEditingGroupId(group.id);
  };

  const handleSave = () => {
    onPreferencesChange(localPrefs);
    onOpenChange(false);
  };

  const toggleCategory = (category: string) => {
    setLocalPrefs(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category]
    }));
  };

  const selectedVideoCount = localPrefs.categories.filter(c => videoCategories.includes(c)).length;
  const selectedMusicCount = localPrefs.categories.filter(c => musicCategories.includes(c)).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card max-w-3xl max-h-[85vh] bg-background border border-border/50 z-50">
        <DialogHeader>
          <DialogTitle className="text-xl text-gradient">Feed Preferences</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="preferences" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="preferences">Current Preferences</TabsTrigger>
            <TabsTrigger value="saved">Saved Groups ({savedGroups.length}/5)</TabsTrigger>
          </TabsList>

          <TabsContent value="preferences" className="mt-4">
            <ScrollArea className="h-[450px] pr-4">
              <div className="space-y-6">
            {/* Priority Toggles */}
            <div className="space-y-3">
              <h3 className="font-semibold text-sm text-muted-foreground">FEED PRIORITIES</h3>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="favoriteChannels"
                  checked={localPrefs.favoriteChannels}
                  onCheckedChange={(checked) => 
                    setLocalPrefs(prev => ({ ...prev, favoriteChannels: checked as boolean }))
                  }
                />
                <Label htmlFor="favoriteChannels" className="cursor-pointer">
                  Favourite Channels
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="recent"
                  checked={localPrefs.recent}
                  onCheckedChange={(checked) => 
                    setLocalPrefs(prev => ({ ...prev, recent: checked as boolean }))
                  }
                />
                <Label htmlFor="recent" className="cursor-pointer">
                  Recent
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="popular"
                  checked={localPrefs.popular}
                  onCheckedChange={(checked) => 
                    setLocalPrefs(prev => ({ ...prev, popular: checked as boolean }))
                  }
                />
                <Label htmlFor="popular" className="cursor-pointer">
                  Popular
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="following"
                  checked={localPrefs.following}
                  onCheckedChange={(checked) => 
                    setLocalPrefs(prev => ({ ...prev, following: checked as boolean }))
                  }
                />
                <Label htmlFor="following" className="cursor-pointer">
                  Following
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="followers"
                  checked={localPrefs.followers}
                  onCheckedChange={(checked) => 
                    setLocalPrefs(prev => ({ ...prev, followers: checked as boolean }))
                  }
                />
                <Label htmlFor="followers" className="cursor-pointer">
                  Followers
                </Label>
              </div>
            </div>

            {/* Video Categories Section */}
            <div className="space-y-3">
              <Collapsible open={isVideoCategoriesOpen} onOpenChange={setIsVideoCategoriesOpen}>
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      <Video className="h-4 w-4 text-muted-foreground" />
                      <h3 className="font-semibold text-sm text-muted-foreground">
                        VIDEO CATEGORIES {selectedVideoCount > 0 && `(${selectedVideoCount} selected)`}
                      </h3>
                    </div>
                    <ChevronDown className={`h-4 w-4 transition-transform ${isVideoCategoriesOpen ? 'rotate-180' : ''}`} />
                  </div>
                </CollapsibleTrigger>
                
                <CollapsibleContent className="mt-3">
                  <div className="flex flex-wrap gap-2">
                    {videoCategories.map((category) => {
                      const isSelected = localPrefs.categories.includes(category);
                      return (
                        <Badge
                          key={category}
                          variant={isSelected ? "default" : "outline"}
                          className={`cursor-pointer transition-colors ${
                            isSelected 
                              ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                              : 'hover:bg-accent'
                          }`}
                          onClick={() => toggleCategory(category)}
                        >
                          {category}
                        </Badge>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>

            {/* Music Categories Section */}
            <div className="space-y-3">
              <Collapsible open={isMusicCategoriesOpen} onOpenChange={setIsMusicCategoriesOpen}>
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      <Music className="h-4 w-4 text-muted-foreground" />
                      <h3 className="font-semibold text-sm text-muted-foreground">
                        MUSIC CATEGORIES {selectedMusicCount > 0 && `(${selectedMusicCount} selected)`}
                      </h3>
                    </div>
                    <ChevronDown className={`h-4 w-4 transition-transform ${isMusicCategoriesOpen ? 'rotate-180' : ''}`} />
                  </div>
                </CollapsibleTrigger>
                
                <CollapsibleContent className="mt-3">
                  <div className="flex flex-wrap gap-2">
                    {musicCategories.map((category) => {
                      const isSelected = localPrefs.categories.includes(category);
                      return (
                        <Badge
                          key={category}
                          variant={isSelected ? "default" : "outline"}
                          className={`cursor-pointer transition-colors ${
                            isSelected 
                              ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                              : 'hover:bg-accent'
                          }`}
                          onClick={() => toggleCategory(category)}
                        >
                          {category}
                        </Badge>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          </div>
        </ScrollArea>

        <div className="flex justify-between items-center gap-2 pt-4 border-t border-border/50">
          <div className="flex gap-2 flex-1">
            <Input
              placeholder="Name this preference group..."
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              className="flex-1"
              disabled={!userId || savedGroups.length >= 5}
            />
            <Button 
              onClick={saveNewGroup}
              disabled={!userId || !newGroupName.trim() || savedGroups.length >= 5}
              variant="outline"
            >
              <Save className="h-4 w-4 mr-2" />
              Save Group
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-gradient-orb">
              Apply
            </Button>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="saved" className="mt-4">
        <ScrollArea className="h-[450px] pr-4">
          {savedGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <Save className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="font-semibold text-lg mb-2">No Saved Groups</h3>
              <p className="text-muted-foreground text-sm">
                Save your current preferences as a group to quickly switch between different filter sets
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedGroups.map((group) => (
                <Card key={group.id} className="glass-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">{group.name}</h4>
                      <div className="flex flex-wrap gap-1">
                        {group.preferences.favoriteChannels && <Badge variant="outline" className="text-xs">Favorites</Badge>}
                        {group.preferences.recent && <Badge variant="outline" className="text-xs">Recent</Badge>}
                        {group.preferences.popular && <Badge variant="outline" className="text-xs">Popular</Badge>}
                        {group.preferences.following && <Badge variant="outline" className="text-xs">Following</Badge>}
                        {group.preferences.followers && <Badge variant="outline" className="text-xs">Followers</Badge>}
                        {group.preferences.categories.length > 0 && (
                          <Badge variant="outline" className="text-xs">
                            {group.preferences.categories.length} categories
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => loadGroup(group)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteGroup(group.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {editingGroupId === group.id && (
                    <div className="mt-3 pt-3 border-t border-border/50 flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => updateGroup(group.id)}
                        className="flex-1"
                      >
                        Update with Current Settings
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingGroupId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="flex justify-end gap-2 pt-4 border-t border-border/50">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </TabsContent>
    </Tabs>
      </DialogContent>
    </Dialog>
  );
}
