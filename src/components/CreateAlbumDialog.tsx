import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Crop, Loader2, Upload, Wand2 } from "lucide-react";
import ImageCropper from "./ImageCropper";
import { useFileUpload } from "@/hooks/useFileUpload";

interface CreateAlbumDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
  channelId?: string;
  onAlbumCreated: () => void;
}

export default function CreateAlbumDialog({
  open,
  onOpenChange,
  userId,
  channelId,
  onAlbumCreated,
}: CreateAlbumDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>("");
  const [croppedThumbnail, setCroppedThumbnail] = useState<Blob | null>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [generatingAI, setGeneratingAI] = useState(false);
  const { uploadFile, uploading } = useFileUpload();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setThumbnailFile(file);
    const url = URL.createObjectURL(file);
    setThumbnailPreview(url);
    setCroppedThumbnail(null);
  };

  const handleCropComplete = (blob: Blob) => {
    setCroppedThumbnail(blob);
    setThumbnailPreview(URL.createObjectURL(blob));
  };

  const handleGenerateAI = async () => {
    if (!aiPrompt.trim()) {
      toast.error("Please enter a prompt for AI generation");
      return;
    }

    setGeneratingAI(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-image`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          prompt: aiPrompt,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate image');
      }

      const data = await response.json();
      
      // Convert base64 to blob
      const base64Response = await fetch(data.image);
      const blob = await base64Response.blob();
      
      // Convert blob to file
      const file = new File([blob], `ai-thumbnail-${Date.now()}.png`, { type: 'image/png' });
      
      setThumbnailFile(file);
      const url = URL.createObjectURL(file);
      setThumbnailPreview(url);
      setCroppedThumbnail(null);
      
      toast.success("Image generated successfully");
    } catch (error: any) {
      console.error("Error generating image:", error);
      toast.error("Failed to generate image");
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      toast.error("Please enter an album title");
      return;
    }

    setCreating(true);

    try {
      // Get current user if userId not provided
      let albumUserId = userId;
      if (!albumUserId) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          toast.error("You must be logged in to create an album");
          setCreating(false);
          return;
        }
        albumUserId = user.id;
      }

      let coverPhotoUrl: string | null = null;

      // Upload thumbnail if provided
      if (thumbnailFile || croppedThumbnail) {
        const fileToUpload = croppedThumbnail 
          ? new File([croppedThumbnail], `album-cover-${Date.now()}.jpg`, { type: 'image/jpeg' })
          : thumbnailFile!;

        const result = await uploadFile(fileToUpload, {
          bucket: "posts-media",
          folder: "album-covers",
          allowedTypes: ["image"],
          maxSize: 10,
        });

        coverPhotoUrl = result.url;
      }

      const { error } = await supabase.from("albums").insert({
        title: title.trim(),
        description: description.trim() || null,
        user_id: albumUserId,
        channel_id: channelId || null,
        cover_photo_url: coverPhotoUrl,
      });

      if (error) {
        console.error("Error creating album:", error);
        toast.error("Failed to create album");
      } else {
        toast.success("Album created successfully");
        setTitle("");
        setDescription("");
        setThumbnailFile(null);
        setThumbnailPreview("");
        setCroppedThumbnail(null);
        setAiPrompt("");
        onAlbumCreated();
        onOpenChange(false);
      }
    } catch (error: any) {
      console.error("Error creating album:", error);
      toast.error("Failed to create album");
    } finally {
      setCreating(false);
    }
  };

  const handleClose = () => {
    setTitle("");
    setDescription("");
    setThumbnailFile(null);
    setThumbnailPreview("");
    setCroppedThumbnail(null);
    setAiPrompt("");
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Album</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Album Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter album title"
              />
            </div>
            <div>
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter album description"
                rows={3}
              />
            </div>

            {/* Thumbnail Section */}
            <div className="space-y-2">
              <Label>Album Cover (optional)</Label>
              <Tabs defaultValue="upload" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="upload">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload
                  </TabsTrigger>
                  <TabsTrigger value="ai">
                    <Wand2 className="h-4 w-4 mr-2" />
                    Generate with AI
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="upload" className="space-y-4">
                  {!thumbnailPreview ? (
                    <div>
                      <Label htmlFor="thumbnail-file">Select Image</Label>
                      <Input
                        id="thumbnail-file"
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setShowCropper(true)}
                        >
                          <Crop className="h-4 w-4 mr-2" />
                          Crop Image
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setThumbnailFile(null);
                            setThumbnailPreview("");
                            setCroppedThumbnail(null);
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                      <div className="relative w-full aspect-square max-w-sm bg-muted rounded-lg overflow-hidden">
                        <img
                          src={thumbnailPreview}
                          alt="Thumbnail preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="ai" className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="ai-prompt">Describe the cover image</Label>
                    <Textarea
                      id="ai-prompt"
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="E.g., A beautiful sunset over mountains with vibrant colors"
                      rows={3}
                    />
                    <Button
                      onClick={handleGenerateAI}
                      disabled={generatingAI || !aiPrompt.trim()}
                      className="w-full"
                    >
                      {generatingAI ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Wand2 className="h-4 w-4 mr-2" />
                          Generate Image
                        </>
                      )}
                    </Button>
                  </div>

                  {thumbnailPreview && (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setShowCropper(true)}
                        >
                          <Crop className="h-4 w-4 mr-2" />
                          Crop Image
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setThumbnailFile(null);
                            setThumbnailPreview("");
                            setCroppedThumbnail(null);
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                      <div className="relative w-full aspect-square max-w-sm bg-muted rounded-lg overflow-hidden">
                        <img
                          src={thumbnailPreview}
                          alt="Generated thumbnail"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleCreate} disabled={creating || uploading}>
                {creating || uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Album"
                )}
              </Button>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {thumbnailPreview && (
        <ImageCropper
          open={showCropper}
          onOpenChange={setShowCropper}
          imageUrl={thumbnailPreview}
          aspectRatio={1}
          onCropComplete={handleCropComplete}
        />
      )}
    </>
  );
}
