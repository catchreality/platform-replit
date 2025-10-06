import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, Video, Music } from 'lucide-react';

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

interface FeedFilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preferences: FeedPreferences;
  onPreferencesChange: (preferences: FeedPreferences) => void;
}

export default function FeedFilterDialog({ 
  open, 
  onOpenChange, 
  preferences, 
  onPreferencesChange 
}: FeedFilterDialogProps) {
  const [localPrefs, setLocalPrefs] = useState<FeedPreferences>(preferences);
  const [isVideoCategoriesOpen, setIsVideoCategoriesOpen] = useState(false);
  const [isMusicCategoriesOpen, setIsMusicCategoriesOpen] = useState(false);

  useEffect(() => {
    setLocalPrefs(preferences);
  }, [preferences]);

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
      <DialogContent className="glass-card max-w-2xl max-h-[80vh] bg-background border border-border/50 z-50">
        <DialogHeader>
          <DialogTitle className="text-xl text-gradient">Feed Preferences</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[500px] pr-4">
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

        <div className="flex justify-end gap-2 pt-4 border-t border-border/50">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-gradient-orb">
            Apply Preferences
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
