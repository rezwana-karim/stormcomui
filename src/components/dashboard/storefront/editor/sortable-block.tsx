'use client';

/**
 * Sortable Block Component
 *
 * Individual block item with drag-and-drop functionality.
 * Provides:
 * - Drag handle for reordering
 * - Block-specific preview
 * - Enable/disable toggle
 * - Edit and delete actions
 * - Expandable settings panel
 *
 * Used within BlockList component.
 */

import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Eye, EyeOff, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MediaPicker } from './media-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import type { Block } from '@/lib/storefront/types';

interface SortableBlockProps {
  block: Block;
  onUpdate: (updates: Partial<Block>) => void;
  onDelete: () => void;
  storeId: string;
}

/**
 * Get block type label for display
 */
function getBlockTypeLabel(type: Block['type']): string {
  const labels: Record<Block['type'], string> = {
    text: 'Text',
    image: 'Image',
    'image-with-text': 'Image + Text',
    video: 'Video',
    'cta-button': 'CTA Button',
    spacer: 'Spacer',
    divider: 'Divider',
    'feature-grid': 'Feature Grid',
    'icon-list': 'Icon List',
  };
  return labels[type];
}

/**
 * Render block preview
 */
function BlockPreview({ block }: { block: Block }) {
  switch (block.type) {
    case 'text': {
      const textContent = block.content
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .trim();
      return (
        <p className="text-xs text-muted-foreground line-clamp-2">
          {textContent || 'Empty text block'}
        </p>
      );
    }
    case 'image':
      return (
        <div className="text-xs text-muted-foreground">
          {block.imageUrl ? '🖼️ Image uploaded' : '📷 No image'}
          {block.altText && <span className="ml-2">Alt: {block.altText}</span>}
        </div>
      );
    case 'image-with-text':
      return (
        <div className="text-xs text-muted-foreground">
          <div className="font-medium">{block.title}</div>
          <div className="line-clamp-1">{block.content}</div>
        </div>
      );
    case 'video':
      return (
        <div className="text-xs text-muted-foreground">
          {block.videoUrl ? `🎥 ${block.videoUrl}` : '🎬 No video URL'}
        </div>
      );
    case 'cta-button':
      return (
        <div className="text-xs text-muted-foreground">
          Button: &quot;{block.text}&quot; → {block.link}
        </div>
      );
    case 'spacer':
      return <div className="text-xs text-muted-foreground">Height: {block.height}px</div>;
    case 'divider':
      return (
        <div className="text-xs text-muted-foreground">
          {block.style} • {block.thickness}px
        </div>
      );
    case 'feature-grid':
      return (
        <div className="text-xs text-muted-foreground">
          {block.features.length} features • {block.columns} columns
        </div>
      );
    case 'icon-list':
      return <div className="text-xs text-muted-foreground">{block.items.length} items</div>;
    default:
      return null;
  }
}

/**
 * Render block settings form
 */
function BlockSettings({ block, onUpdate, storeId }: { block: Block; onUpdate: (updates: Partial<Block>) => void; storeId: string }) {
  switch (block.type) {
    case 'text':
      return (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Content</Label>
            <Textarea
              value={block.content}
              onChange={(e) => onUpdate({ content: e.target.value })}
              rows={4}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-2">
            <Label>Alignment</Label>
            <Select value={block.alignment} onValueChange={(value) => onUpdate({ alignment: value as typeof block.alignment })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Left</SelectItem>
                <SelectItem value="center">Center</SelectItem>
                <SelectItem value="right">Right</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Font Size</Label>
            <Select value={block.fontSize} onValueChange={(value) => onUpdate({ fontSize: value as typeof block.fontSize })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sm">Small</SelectItem>
                <SelectItem value="base">Base</SelectItem>
                <SelectItem value="lg">Large</SelectItem>
                <SelectItem value="xl">Extra Large</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );

    case 'image':
      return (
        <div className="space-y-3">
          <MediaPicker
            value={block.imageUrl}
            altText={block.altText}
            storeId={storeId}
            onChange={(url, altText) => onUpdate({ imageUrl: url, altText: altText || '' })}
            label="Select Image"
          />
          <div className="space-y-2">
            <Label>Caption (optional)</Label>
            <Input
              value={block.caption || ''}
              onChange={(e) => onUpdate({ caption: e.target.value })}
              placeholder="Image caption"
            />
          </div>
          <div className="space-y-2">
            <Label>Link (optional)</Label>
            <Input
              value={block.link || ''}
              onChange={(e) => onUpdate({ link: e.target.value })}
              placeholder="https://example.com"
            />
          </div>
          <div className="space-y-2">
            <Label>Aspect Ratio</Label>
            <Select value={block.aspectRatio} onValueChange={(value) => onUpdate({ aspectRatio: value as typeof block.aspectRatio })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="16:9">16:9 (Widescreen)</SelectItem>
                <SelectItem value="4:3">4:3 (Standard)</SelectItem>
                <SelectItem value="1:1">1:1 (Square)</SelectItem>
                <SelectItem value="auto">Auto</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );

    case 'cta-button':
      return (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Button Text</Label>
            <Input
              value={block.text}
              onChange={(e) => onUpdate({ text: e.target.value })}
              placeholder="Click Me"
            />
          </div>
          <div className="space-y-2">
            <Label>Link URL</Label>
            <Input
              value={block.link}
              onChange={(e) => onUpdate({ link: e.target.value })}
              placeholder="https://example.com"
            />
          </div>
          <div className="space-y-2">
            <Label>Variant</Label>
            <Select value={block.variant} onValueChange={(value) => onUpdate({ variant: value as typeof block.variant })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="primary">Primary</SelectItem>
                <SelectItem value="secondary">Secondary</SelectItem>
                <SelectItem value="outline">Outline</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Size</Label>
            <Select value={block.size} onValueChange={(value) => onUpdate({ size: value as typeof block.size })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sm">Small</SelectItem>
                <SelectItem value="md">Medium</SelectItem>
                <SelectItem value="lg">Large</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );

    case 'spacer':
      return (
        <div className="space-y-2">
          <Label>Height (pixels)</Label>
          <Input
            type="number"
            value={block.height}
            onChange={(e) => onUpdate({ height: parseInt(e.target.value, 10) || 40 })}
            min={0}
            max={500}
          />
        </div>
      );

    case 'divider':
      return (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Style</Label>
            <Select value={block.style} onValueChange={(value) => onUpdate({ style: value as typeof block.style })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="solid">Solid</SelectItem>
                <SelectItem value="dashed">Dashed</SelectItem>
                <SelectItem value="dotted">Dotted</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Thickness (pixels)</Label>
            <Input
              type="number"
              value={block.thickness}
              onChange={(e) => onUpdate({ thickness: parseInt(e.target.value, 10) || 1 })}
              min={1}
              max={10}
            />
          </div>
        </div>
      );

    default:
      return (
        <div className="text-sm text-muted-foreground py-4 text-center">
          Settings for this block type are not yet implemented.
        </div>
      );
  }
}

export function SortableBlock({ block, onUpdate, onDelete, storeId }: SortableBlockProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          'bg-card border rounded-lg overflow-hidden transition-shadow',
          isDragging && 'opacity-50 shadow-lg',
          !block.enabled && 'opacity-60'
        )}
        data-block-id={block.id}
      >
        {/* Block Header */}
        <div className="flex items-center gap-2 p-3 bg-muted/50">
          <button
            className="cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground"
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{getBlockTypeLabel(block.type)}</span>
              <span className="text-xs text-muted-foreground">#{block.order + 1}</span>
            </div>
            {!isExpanded && <BlockPreview block={block} />}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onUpdate({ enabled: !block.enabled })}
              aria-label={block.enabled ? 'Disable block' : 'Enable block'}
            >
              {block.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-expanded={isExpanded}
              aria-label={isExpanded ? 'Collapse block settings' : 'Expand block settings'}
            >
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDeleteDialog(true)}
              className="text-destructive hover:text-destructive"
              aria-label={`Delete ${getBlockTypeLabel(block.type)} block`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Block Settings (Expanded) */}
        {isExpanded && (
          <div className="p-4 border-t">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Enabled</Label>
                <Switch checked={block.enabled} onCheckedChange={(checked) => onUpdate({ enabled: checked })} />
              </div>

              <BlockSettings block={block} onUpdate={onUpdate} storeId={storeId} />
            </div>
          </div>
        )}
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Block?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this {getBlockTypeLabel(block.type).toLowerCase()} block? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
