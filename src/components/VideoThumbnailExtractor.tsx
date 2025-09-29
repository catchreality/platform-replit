import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageIcon, Loader2, X } from 'lucide-react';
import { useVideoThumbnail } from '@/hooks/useVideoThumbnail';

interface VideoThumbnailExtractorProps {
  videoFile: File;
  onThumbnailSelect: (file: File) => void;
  selectedThumbnail?: File;
  onRemoveThumbnail?: () => void;
}

export default function VideoThumbnailExtractor({ 
  videoFile, 
  onThumbnailSelect, 
  selectedThumbnail,
  onRemoveThumbnail 
}: VideoThumbnailExtractorProps) {
  const [thumbnailOptions, setThumbnailOptions] = useState<File[]>([]);
  const [thumbnailPreviews, setThumbnailPreviews] = useState<string[]>([]);
  const { extractMultipleThumbnails, extracting } = useVideoThumbnail();

  const generateThumbnailOptions = async () => {
    try {
      const thumbnails = await extractMultipleThumbnails(videoFile, 3);
      setThumbnailOptions(thumbnails);
      
      // Create preview URLs
      const previews = thumbnails.map(file => URL.createObjectURL(file));
      setThumbnailPreviews(previews);
    } catch (error) {
      console.error('Error generating thumbnails:', error);
    }
  };

  const handleThumbnailSelect = (thumbnail: File) => {
    onThumbnailSelect(thumbnail);
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-lg flex items-center space-x-2">
          <ImageIcon className="h-5 w-5 text-accent" />
          <span>Extract Thumbnail from Video</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {selectedThumbnail ? (
          <div className="relative">
            <img 
              src={URL.createObjectURL(selectedThumbnail)} 
              alt="Selected thumbnail"
              className="w-full max-h-48 object-cover rounded-lg mb-4" 
            />
            <div className="flex items-center justify-between bg-muted rounded-lg p-3 mb-4">
              <span className="text-sm font-medium">Extracted thumbnail</span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={onRemoveThumbnail}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {thumbnailOptions.length === 0 ? (
              <div className="text-center">
                <Button 
                  onClick={generateThumbnailOptions}
                  disabled={extracting}
                  variant="outline"
                  className="glass-card"
                >
                  {extracting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Extracting...
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-4 w-4 mr-2" />
                      Extract Thumbnails from Video
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground mt-2">
                  Get thumbnail images from different moments in your video
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <h4 className="text-sm font-medium">Choose a thumbnail:</h4>
                <div className="grid grid-cols-3 gap-2">
                  {thumbnailPreviews.map((preview, index) => (
                    <div 
                      key={index}
                      className="relative cursor-pointer rounded-lg overflow-hidden border-2 border-transparent hover:border-primary transition-colors"
                      onClick={() => handleThumbnailSelect(thumbnailOptions[index])}
                    >
                      <img 
                        src={preview} 
                        alt={`Thumbnail option ${index + 1}`}
                        className="w-full h-20 object-cover"
                      />
                      <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button size="sm" variant="secondary">
                          Select
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}