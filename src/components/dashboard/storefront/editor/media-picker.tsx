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

import { useState, useRef, useEffect, useCallback, ChangeEvent } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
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
import { Upload, Link as LinkIcon, Image as ImageIcon, Loader2, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LibraryImage {
  filename: string;
  url: string;
  size: number;
  createdAt: string;
}

interface MediaPickerProps {
  /** Current image URL (if any) */
  value?: string;
  /** Alt text for the image */
  altText?: string;
  /** Store ID for authorization and uploads */
  storeId: string;
  /** Callback when image is selected */
  onChange: (url: string, altText?: string) => void;
  /** Optional callback for alt text changes */
  onAltTextChange?: (altText: string) => void;
  /** Label for the picker button */
  label?: string;
  /** Whether the picker is disabled */
  disabled?: boolean;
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

  // Library state
  const [libraryImages, setLibraryImages] = useState<LibraryImage[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState<string>('');
  const [deletingFile, setDeletingFile] = useState<string | null>(null);

  const fetchLibrary = useCallback(async () => {
    if (!storeId) return; // Skip if no storeId
    
    setLibraryLoading(true);
    setLibraryError('');
    try {
      const response = await fetch(`/api/media/list?storeId=${encodeURIComponent(storeId)}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to load library');
      const data = await response.json();
      setLibraryImages(data.files || []);
    } catch (err) {
      setLibraryError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLibraryLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (activeTab === 'library' && libraryImages.length === 0 && !libraryLoading) {
      fetchLibrary();
    }
  }, [activeTab, libraryImages.length, libraryLoading, fetchLibrary]);

  const handleLibrarySelect = (image: LibraryImage) => {
    setImageUrl(image.url);
    setPreviewUrl(image.url);
    setUploadStatus('idle');
    setUploadError('');
    if (!tempAltText) {
      const name = image.filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setTempAltText(name);
    }
  };

  const handleDeleteLibraryImage = async (filename: string) => {
    if (!storeId) return; // Skip if no storeId
    
    setDeletingFile(filename);
    try {
      const response = await fetch('/api/media/list', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, storeId }),
      });
      if (!response.ok) throw new Error('Failed to delete');
      setLibraryImages((prev) => prev.filter((img) => img.filename !== filename));
      if (imageUrl === `/uploads/${filename}`) {
        setImageUrl('');
        setPreviewUrl('');
      }
    } catch {
      setUploadError('Failed to delete image');
    } finally {
      setDeletingFile(null);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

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
      } else {
        throw new Error('Store ID is required for upload');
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
              <Image
                src={value}
                alt={altText || 'Selected image'}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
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
              <TabsTrigger value="library">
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
              {libraryLoading ? (
                <div className="grid grid-cols-3 gap-2" role="status" aria-label="Loading image library">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="aspect-square rounded-lg" />
                  ))}
                  <span className="sr-only">Loading image library</span>
                </div>
              ) : libraryError ? (
                <div className="text-center py-8" role="alert">
                  <p className="text-sm text-destructive">{libraryError}</p>
                  <Button variant="outline" size="sm" className="mt-2" onClick={fetchLibrary}>
                    Try Again
                  </Button>
                </div>
              ) : libraryImages.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ImageIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No images uploaded yet</p>
                  <p className="text-xs mt-1">Upload images to build your library</p>
                </div>
              ) : (
                <ScrollArea className="h-[280px]">
                  <div
                    className="grid grid-cols-3 gap-2 p-1"
                    role="listbox"
                    aria-label="Image library"
                  >
                    {libraryImages.map((image) => (
                      <div
                        key={image.filename}
                        role="option"
                        aria-selected={imageUrl === image.url}
                        className={cn(
                          'group relative aspect-square cursor-pointer rounded-lg border-2 overflow-hidden transition-all',
                          imageUrl === image.url
                            ? 'border-primary ring-2 ring-primary/20'
                            : 'border-transparent hover:border-muted-foreground/30',
                        )}
                        onClick={() => handleLibrarySelect(image)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleLibrarySelect(image);
                          }
                        }}
                        tabIndex={0}
                        aria-label={`Select ${image.filename}, ${formatFileSize(image.size)}`}
                      >
                        <Image
                          src={image.url}
                          alt={image.filename}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 200px"
                        />
                        {imageUrl === image.url && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <CheckCircle className="h-6 w-6 text-primary" />
                          </div>
                        )}
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteLibraryImage(image.filename);
                          }}
                          disabled={deletingFile === image.filename}
                          aria-label={`Delete ${image.filename}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                        <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-1.5 py-0.5 text-[10px] text-white truncate opacity-0 group-hover:opacity-100 transition-opacity">
                          {formatFileSize(image.size)}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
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
                    <div className="relative w-full h-full">
                      <Image
                        src={previewUrl}
                        alt={tempAltText || 'Image preview'}
                        fill
                        className="object-contain"
                        sizes="(max-width: 768px) 100vw, 600px"
                        onError={() => {
                          setUploadError('Failed to load image. Please check the URL.');
                          setUploadStatus('error');
                        }}
                      />
                    </div>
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
