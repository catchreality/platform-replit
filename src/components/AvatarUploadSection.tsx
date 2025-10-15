import { useState } from 'react';
import { Camera, Upload, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useImageGeneration } from '@/hooks/useImageGeneration';
import { useToast } from '@/hooks/use-toast';
import ImageCropper from '@/components/ImageCropper';

interface AvatarUploadSectionProps {
  currentAvatarUrl?: string;
  onAvatarUpload: (file: File) => Promise<void>;
  onAvatarGenerated: (blob: Blob) => Promise<void>;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function AvatarUploadSection({
  currentAvatarUrl,
  onAvatarUpload,
  onAvatarGenerated,
  className = "",
  size = 'lg'
}: AvatarUploadSectionProps) {
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [imageToEdit, setImageToEdit] = useState<string>('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const { generateImage, generating } = useImageGeneration();
  const { toast } = useToast();

  const sizeClasses = {
    sm: 'h-16 w-16',
    md: 'h-24 w-24',
    lg: 'h-32 w-32'
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToEdit(reader.result as string);
        setIsCropperOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditExisting = async () => {
    if (currentAvatarUrl) {
      try {
        // Fetch the image as a blob to avoid CORS issues
        const response = await fetch(currentAvatarUrl);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setImageToEdit(url);
        setPendingFile(null);
        setIsCropperOpen(true);
      } catch (error) {
        console.error('Error loading avatar for editing:', error);
        toast({
          title: "Error",
          description: "Failed to load avatar for editing",
          variant: "destructive"
        });
      }
    }
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a description for your avatar",
        variant: "destructive"
      });
      return;
    }

    try {
      const blob = await generateImage(aiPrompt, 'thumbnail');
      const url = URL.createObjectURL(blob);
      setImageToEdit(url);
      setPendingFile(null);
      setIsAiDialogOpen(false);
      setAiPrompt('');
      setIsCropperOpen(true);
    } catch (error) {
      console.error('Error generating avatar:', error);
    }
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    if (pendingFile) {
      // Convert blob to file with original file name
      const file = new File([croppedBlob], pendingFile.name, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
      await onAvatarUpload(file);
    } else {
      // AI generated or existing image being re-cropped
      await onAvatarGenerated(croppedBlob);
    }
    
    setPendingFile(null);
    setImageToEdit('');
  };

  return (
    <>
      <div className={`relative ${className}`}>
        <Avatar className={`${sizeClasses[size]} border-4 border-background`}>
          <AvatarImage src={currentAvatarUrl} />
          <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20">
            <Camera className="h-8 w-8 text-muted-foreground" />
          </AvatarFallback>
        </Avatar>
        
        {/* Upload overlay buttons */}
        <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
          <div className="flex flex-col gap-1">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => document.getElementById('avatar-upload')?.click()}
              className="bg-background/90 hover:bg-background h-7 text-xs px-2"
            >
              <Upload className="h-3 w-3 mr-1" />
              Upload
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setIsAiDialogOpen(true)}
              className="bg-primary/90 hover:bg-primary text-primary-foreground h-7 text-xs px-2"
            >
              <Sparkles className="h-3 w-3 mr-1" />
              AI
            </Button>
            {currentAvatarUrl && (
              <Button
                size="sm"
                variant="secondary"
                onClick={handleEditExisting}
                className="bg-background/90 hover:bg-background h-7 text-xs px-2"
              >
                <Camera className="h-3 w-3 mr-1" />
                Edit
              </Button>
            )}
          </div>
        </div>
        
        <input
          id="avatar-upload"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />
      </div>

      {/* AI Generation Dialog */}
      <Dialog open={isAiDialogOpen} onOpenChange={setIsAiDialogOpen}>
        <DialogContent className="glass-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Generate AI Avatar
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="ai-prompt">Describe your avatar</Label>
              <Input
                id="ai-prompt"
                placeholder="e.g., professional portrait, anime character, abstract art..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !generating && handleAiGenerate()}
              />
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setIsAiDialogOpen(false)}
                disabled={generating}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleAiGenerate}
                disabled={generating || !aiPrompt.trim()}
                className="flex-1 bg-primary hover:bg-primary/90"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Cropper Dialog - 1:1 aspect ratio for avatar */}
      <ImageCropper
        open={isCropperOpen}
        onOpenChange={setIsCropperOpen}
        imageUrl={imageToEdit}
        aspectRatio={1}
        onCropComplete={handleCropComplete}
      />
    </>
  );
}
