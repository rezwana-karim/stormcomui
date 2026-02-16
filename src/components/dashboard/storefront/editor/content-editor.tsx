'use client';

/**
 * Content Section Editor
 *
 * Editor for the flexible content section that supports blocks.
 * Provides configuration for:
 * - Section title and subtitle
 * - Block management (via BlockList)
 * - Background color
 * - Padding and max width
 *
 * Used in section-settings-panel.tsx
 */

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BlockList } from './block-list';
import type { ContentSection, Block } from '@/lib/storefront/types';

interface ContentEditorProps {
  content: ContentSection;
  onChange: (content: Partial<ContentSection>) => void;
  storeId: string;
}

export function ContentEditor({ content, onChange, storeId }: ContentEditorProps) {
  const handleBlocksChange = (blocks: Block[]) => {
    onChange({ blocks });
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="content-title">Section Title (Optional)</Label>
          <Input
            id="content-title"
            value={content.title || ''}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="e.g., Why Choose Us"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="content-subtitle">Section Subtitle (Optional)</Label>
          <Input
            id="content-subtitle"
            value={content.subtitle || ''}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            placeholder="e.g., We deliver excellence"
          />
        </div>
      </div>

      {/* Block Management */}
      <div className="space-y-2">
        <BlockList blocks={content.blocks} onBlocksChange={handleBlocksChange} storeId={storeId} />
      </div>

      {/* Layout Settings */}
      <div className="space-y-4 pt-4 border-t">
        <h4 className="font-semibold text-sm">Layout Settings</h4>

        <div className="space-y-2">
          <Label htmlFor="content-padding">Padding</Label>
          <Select
            value={content.padding || 'md'}
            onValueChange={(value) => onChange({ padding: value as ContentSection['padding'] })}
          >
            <SelectTrigger id="content-padding">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="sm">Small</SelectItem>
              <SelectItem value="md">Medium</SelectItem>
              <SelectItem value="lg">Large</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="content-max-width">Max Width</Label>
          <Select
            value={content.maxWidth || '6xl'}
            onValueChange={(value) => onChange({ maxWidth: value as ContentSection['maxWidth'] })}
          >
            <SelectTrigger id="content-max-width">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="full">Full Width</SelectItem>
              <SelectItem value="xl">Extra Large (1280px)</SelectItem>
              <SelectItem value="2xl">2XL (1536px)</SelectItem>
              <SelectItem value="4xl">4XL (2304px)</SelectItem>
              <SelectItem value="6xl">6XL (3072px)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="content-bg-color">Background Color (Optional)</Label>
          <Input
            id="content-bg-color"
            type="color"
            value={content.backgroundColor || '#ffffff'}
            onChange={(e) => onChange({ backgroundColor: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            Leave as white for transparent background
          </p>
        </div>
      </div>
    </div>
  );
}
