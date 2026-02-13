'use client';

/**
 * Media Picker Component
 *
 * Upload and select images for storefront sections and blocks.
 * Features:
 * - Local file upload with preview
 * - Image library/history (if implemented)
 * - Optional: Free image integration (Unsplash/Pexels)
 * - Alt text editor for accessibility
 * - Image URL validation
 *
 * Used in section and block settings forms.
 */

import { useState, useRef, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, Link as LinkIcon, Image as ImageIcon, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MediaPickerProps {
  /** Current image URL (if any) */
  value?: string;
  /** Alt text for the image */
  altText?: string;
  /** Callback when image is selected */
  onChange: (url: string, altText?: string) => void;
  /** Optional callback for alt text changes */
  onAltTextChange?: (altText: string) => void;
  /** Label for the picker button */
  label?: string;
  /** Whether the picker is disabled */
  disabled?: boolean;
  /** Store ID for uploads */
  storeId?: string;
}

export function MediaPicker({
  value,
  altText = '',
  onChange,
  onAltTextChange,
  label = 'Select Image',
  disabled = false,
  storeId,
}: MediaPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'url' | 'library'>('upload');
  const [imageUrl, setImageUrl] = useState(value || '');
  const [tempAltText, setTempAltText] = useState(altText);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [uploadError, setUploadError] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>(value || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file');
      setUploadStatus('error');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image size must be less than 5MB');
      setUploadStatus('error');
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setPreviewUrl(dataUrl);
    };
    reader.readAsDataURL(file);

    // Upload to server
    setUploadStatus('uploading');
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (storeId) {
        formData.append('storeId', storeId);
      }

      const response = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(errorData.error || 'Upload failed');
      }

      const data = await response.json();
      const uploadedUrl = data.url;

      setImageUrl(uploadedUrl);
      setPreviewUrl(uploadedUrl);
      setUploadStatus('success');
      
      // Auto-generate alt text from filename if empty
      if (!tempAltText) {
        const filename = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setTempAltText(filename);
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadError(error instanceof Error ? error.message : 'Upload failed');
      setUploadStatus('error');
      setPreviewUrl('');
    }
  };

  const handleUrlInput = (url: string) => {
    setImageUrl(url);
    setPreviewUrl(url);
    setUploadStatus('idle');
    setUploadError('');
  };

  const handleConfirm = () => {
    if (!imageUrl) {
      setUploadError('Please select or enter an image');
      return;
    }

    onChange(imageUrl, tempAltText);
    if (onAltTextChange) {
      onAltTextChange(tempAltText);
    }
    setIsOpen(false);
  };

  const handleCancel = () => {
    setImageUrl(value || '');
    setPreviewUrl(value || '');
    setTempAltText(altText);
    setUploadStatus('idle');
    setUploadError('');
    setIsOpen(false);
  };

  const handleRemove = () => {
    onChange('', '');
    if (onAltTextChange) {
      onAltTextChange('');
    }
    setImageUrl('');
    setPreviewUrl('');
    setTempAltText('');
    setUploadStatus('idle');
  };

  return (
    <>
      <div className="space-y-2">
        <Label>{label}</Label>
        
        {value ? (
          <div className="space-y-2">
            <div className="relative w-full h-48 border rounded-lg overflow-hidden bg-muted">
              <img
                src={value}
                alt={altText || 'Selected image'}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsOpen(true)}
                disabled={disabled}
                aria-label={`Change ${label ?? 'image'}`}
              >
                Change Image
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRemove}
                disabled={disabled}
                className="text-destructive"
                aria-label="Remove selected image"
              >
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsOpen(true)}
            disabled={disabled}
            className="w-full h-32 border-dashed"
          >
            <div className="flex flex-col items-center gap-2">
              <ImageIcon className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{label}</span>
            </div>
          </Button>
        )}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Select Image</DialogTitle>
            <DialogDescription>
              Upload an image file or provide a URL
            </DialogDescription>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="upload">Upload</TabsTrigger>
              <TabsTrigger value="url">URL</TabsTrigger>
              <TabsTrigger value="library" disabled>
                Library
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <input
                    ref={fileInputRef}
                    id="media-file-input"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileSelect}
                    disabled={uploadStatus === 'uploading'}
                    aria-label="Select image file to upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-32 border-dashed"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadStatus === 'uploading'}
                  >
                    <div className="flex flex-col items-center gap-2">
                      {uploadStatus === 'uploading' ? (
                        <>
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          <span className="text-sm">Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-8 w-8 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            Click to upload or drag and drop
                          </span>
                          <span className="text-xs text-muted-foreground">
                            PNG, JPG, WEBP up to 5MB
                          </span>
                        </>
                      )}
                    </div>
                  </Button>
                </div>

                {uploadStatus === 'success' && (
                  <Alert>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-600">
                      Image uploaded successfully!
                    </AlertDescription>
                  </Alert>
                )}

                {uploadStatus === 'error' && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{uploadError}</AlertDescription>
                  </Alert>
                )}
              </div>
            </TabsContent>

            <TabsContent value="url" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="image-url">Image URL</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="image-url"
                      type="url"
                      placeholder="https://example.com/image.jpg"
                      value={imageUrl}
                      onChange={(e) => handleUrlInput(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter a direct link to an image file
                </p>
              </div>
            </TabsContent>

            <TabsContent value="library" className="space-y-4">
              <div className="text-center py-8 text-muted-foreground">
                <p>Image library coming soon...</p>
                <p className="text-xs mt-2">Store your uploaded images for easy reuse</p>
              </div>
            </TabsContent>
          </Tabs>

          {/* Preview */}
          {previewUrl && (
            <div className="space-y-4 pt-4 border-t">
              <div>
                <Label>Preview</Label>
                <div className={cn(
                  'mt-2 w-full h-48 border rounded-lg overflow-hidden bg-muted',
                  !previewUrl && 'flex items-center justify-center'
                )}>
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={tempAltText || 'Image preview'}
                      className="w-full h-full object-contain"
                      onError={() => {
                        setUploadError('Failed to load image. Please check the URL.');
                        setUploadStatus('error');
                      }}
                    />
                  ) : (
                    <ImageIcon className="h-12 w-12 text-muted-foreground" />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="alt-text">Alt Text (for accessibility)</Label>
                <Input
                  id="alt-text"
                  type="text"
                  placeholder="Describe the image"
                  value={tempAltText}
                  onChange={(e) => setTempAltText(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Describe the image for screen readers and SEO
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={!imageUrl || uploadStatus === 'uploading'}
            >
              Select Image
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
