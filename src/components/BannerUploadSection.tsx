import { useState } from 'react';
import { Camera, Upload, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useImageGeneration } from '@/hooks/useImageGeneration';
import { useToast } from '@/hooks/use-toast';
import ImageCropper from '@/components/ImageCropper';

interface BannerUploadSectionProps {
  currentBannerUrl?: string;
  onBannerUpload: (file: File) => Promise<void>;
  onBannerGenerated: (blob: Blob) => Promise<void>;
  className?: string;
}

export default function BannerUploadSection({
  currentBannerUrl,
  onBannerUpload,
  onBannerGenerated,
  className = ""
}: BannerUploadSectionProps) {
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [imageToEdit, setImageToEdit] = useState<string>('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const { generateBanner, generating } = useImageGeneration();
  const { toast } = useToast();

  const handleEditExisting = async () => {
    if (currentBannerUrl) {
      try {
        // Fetch the image as a blob to avoid CORS issues
        const response = await fetch(currentBannerUrl);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setImageToEdit(url);
        setPendingFile(null);
        setIsCropperOpen(true);
      } catch (error) {
        console.error('Error loading banner for editing:', error);
        toast({
          title: "Error",
          description: "Failed to load banner for editing",
          variant: "destructive"
        });
      }
    }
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

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a description for your banner",
        variant: "destructive"
      });
      return;
    }

    try {
      const blob = await generateBanner(aiPrompt);
      const url = URL.createObjectURL(blob);
      setImageToEdit(url);
      setPendingFile(null);
      setIsAiDialogOpen(false);
      setAiPrompt('');
      setIsCropperOpen(true);
    } catch (error) {
      console.error('Error generating banner:', error);
    }
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    if (pendingFile) {
      // Convert blob to file with original file name
      const file = new File([croppedBlob], pendingFile.name, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
      await onBannerUpload(file);
    } else {
      // AI generated image
      await onBannerGenerated(croppedBlob);
    }
    
    setPendingFile(null);
    setImageToEdit('');
  };

  return (
    <>
      <div className={`relative h-48 rounded-xl overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 ${className}`}>
        {currentBannerUrl ? (
          <img src={currentBannerUrl} alt="Banner" className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Camera className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-muted-foreground text-sm">Add banner image</p>
            </div>
          </div>
        )}
        
        {/* Upload overlay buttons */}
        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => document.getElementById('banner-upload')?.click()}
              className="bg-background/90 hover:bg-background"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setIsAiDialogOpen(true)}
              className="bg-primary/90 hover:bg-primary text-primary-foreground"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              AI Generate
            </Button>
            {currentBannerUrl && (
              <Button
                size="sm"
                variant="secondary"
                onClick={handleEditExisting}
                className="bg-background/90 hover:bg-background"
              >
                <Camera className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}
          </div>
        </div>
        
        <input
          id="banner-upload"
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
              Generate AI Banner
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="ai-prompt">Describe your banner</Label>
              <Input
                id="ai-prompt"
                placeholder="e.g., futuristic cityscape with neon lights, abstract geometric patterns, nature landscape..."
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

      {/* Image Cropper Dialog */}
      <ImageCropper
        open={isCropperOpen}
        onOpenChange={setIsCropperOpen}
        imageUrl={imageToEdit}
        aspectRatio={3}
        onCropComplete={handleCropComplete}
      />
    </>
  );
}