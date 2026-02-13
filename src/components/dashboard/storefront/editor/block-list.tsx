'use client';

/**
 * Block List Component
 *
 * Displays and manages blocks within a content section.
 * Provides:
 * - List of blocks with drag-and-drop reordering
 * - Add/Edit/Delete block functionality
 * - Block type selection
 * - Preview of each block
 *
 * Used in the content section editor.
 */

import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { SortableBlock } from './sortable-block';
import type { Block, BlockType } from '@/lib/storefront/types';
import { createId } from '@paralleldrive/cuid2';

interface BlockListProps {
  blocks: Block[];
  onBlocksChange: (blocks: Block[]) => void;
  storeId: string;
}

const blockTypeOptions: Array<{ value: BlockType; label: string; description: string }> = [
  { value: 'text', label: 'Text', description: 'Rich text content' },
  { value: 'image', label: 'Image', description: 'Single image with caption' },
  { value: 'image-with-text', label: 'Image + Text', description: 'Image and text side by side' },
  { value: 'video', label: 'Video', description: 'Embedded video' },
  { value: 'cta-button', label: 'CTA Button', description: 'Call to action button' },
  { value: 'spacer', label: 'Spacer', description: 'Vertical spacing' },
  { value: 'divider', label: 'Divider', description: 'Horizontal line' },
  { value: 'feature-grid', label: 'Feature Grid', description: 'Grid of features' },
  { value: 'icon-list', label: 'Icon List', description: 'List with icons' },
];

/**
 * Create a default block based on type
 */
function createDefaultBlock(type: BlockType, order: number): Block {
  const id = createId();
  const baseBlock = {
    id,
    type,
    enabled: true,
    order,
  };

  switch (type) {
    case 'text':
      return {
        ...baseBlock,
        type: 'text',
        content: '<p>Enter your text here...</p>',
        alignment: 'left',
        fontSize: 'base',
      };
    case 'image':
      return {
        ...baseBlock,
        type: 'image',
        imageUrl: '',
        altText: '',
        aspectRatio: '16:9',
      };
    case 'image-with-text':
      return {
        ...baseBlock,
        type: 'image-with-text',
        imageUrl: '',
        altText: '',
        imagePosition: 'left',
        title: 'Title',
        content: 'Description...',
      };
    case 'video':
      return {
        ...baseBlock,
        type: 'video',
        videoUrl: '',
        aspectRatio: '16:9',
      };
    case 'cta-button':
      return {
        ...baseBlock,
        type: 'cta-button',
        text: 'Click Me',
        link: '#',
        variant: 'primary',
        alignment: 'center',
        size: 'md',
      };
    case 'spacer':
      return {
        ...baseBlock,
        type: 'spacer',
        height: 40,
      };
    case 'divider':
      return {
        ...baseBlock,
        type: 'divider',
        style: 'solid',
        thickness: 1,
      };
    case 'feature-grid':
      return {
        ...baseBlock,
        type: 'feature-grid',
        columns: 3,
        features: [],
      };
    case 'icon-list':
      return {
        ...baseBlock,
        type: 'icon-list',
        items: [],
      };
    default:
      throw new Error(`Unknown block type: ${type}`);
  }
}

export function BlockList({ blocks, onBlocksChange, storeId }: BlockListProps) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedBlockType, setSelectedBlockType] = useState<BlockType>('text');

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = blocks.findIndex((b) => b.id === active.id);
      const newIndex = blocks.findIndex((b) => b.id === over.id);

      const reorderedBlocks = arrayMove(blocks, oldIndex, newIndex).map((block, idx) => ({
        ...block,
        order: idx,
      }));

      onBlocksChange(reorderedBlocks);
    }
  };

  const handleAddBlock = () => {
    const newBlock = createDefaultBlock(selectedBlockType, blocks.length);
    onBlocksChange([...blocks, newBlock]);
    setShowAddDialog(false);
    setSelectedBlockType('text');
  };

  const handleUpdateBlock = (blockId: string, updates: Partial<Block>) => {
    const updatedBlocks = blocks.map((block) =>
      block.id === blockId ? { ...block, ...updates } as Block : block
    );
    onBlocksChange(updatedBlocks);
  };

  const handleDeleteBlock = (blockId: string) => {
    const updatedBlocks = blocks
      .filter((block) => block.id !== blockId)
      .map((block, idx) => ({ ...block, order: idx }));
    onBlocksChange(updatedBlocks);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-sm">Content Blocks</h3>
          <p className="text-xs text-muted-foreground">
            {blocks.length} block{blocks.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAddDialog(true)}
          data-testid="add-block-button"
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Block
        </Button>
      </div>

      {blocks.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed rounded-lg">
          <p className="text-sm text-muted-foreground mb-2">No blocks yet</p>
          <Button variant="outline" size="sm" onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add First Block
          </Button>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {blocks.map((block) => (
                <SortableBlock
                  key={block.id}
                  block={block}
                  storeId={storeId}
                  onUpdate={(updates) => handleUpdateBlock(block.id, updates)}
                  onDelete={() => handleDeleteBlock(block.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Content Block</DialogTitle>
            <DialogDescription>
              Choose a block type to add to your content section.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Block Type</label>
              <Select value={selectedBlockType} onValueChange={(value) => setSelectedBlockType(value as BlockType)}>
                <SelectTrigger data-testid="block-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {blockTypeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs text-muted-foreground">{option.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddBlock} data-testid="confirm-add-block">
              Add Block
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
