'use client';

/**
 * Custom CSS Editor
 *
 * Monaco-powered CSS editor for advanced theme customization.
 * Provides syntax highlighting, validation, and live preview.
 */

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Code2, Save, RotateCcw, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

// Dynamic import Monaco to reduce bundle size
const Editor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] flex items-center justify-center bg-muted/30 rounded-md border">
      <p className="text-sm text-muted-foreground">Loading editor...</p>
    </div>
  ),
});

interface CustomCSSEditorProps {
  value?: string;
  onChange: (value: string) => void;
  onSave?: () => void;
}

export function CustomCSSEditor({ value, onChange, onSave }: CustomCSSEditorProps) {
  const [localValue, setLocalValue] = useState(value || '');
  const [hasChanges, setHasChanges] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleEditorChange = (newValue: string | undefined) => {
    const val = newValue || '';
    setLocalValue(val);
    setHasChanges(val !== value);
  };

  const handleSave = () => {
    onChange(localValue);
    setHasChanges(false);
    onSave?.();
  };

  const handleReset = () => {
    setLocalValue(value || '');
    setHasChanges(false);
  };

  const handleClose = (open: boolean) => {
    if (!open && hasChanges) {
      const confirmed = window.confirm(
        'You have unsaved changes. Are you sure you want to close?'
      );
      if (!confirmed) return;
    }
    setIsOpen(open);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start"
        >
          <Code2 className="h-4 w-4 mr-2" />
          Custom CSS
          {value && value.trim() && (
            <span className="ml-auto text-xs text-muted-foreground">
              {value.split('\n').length} lines
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Custom CSS Editor</DialogTitle>
          <DialogDescription>
            Add custom CSS to override theme styles. Changes apply to your entire storefront.
          </DialogDescription>
        </DialogHeader>

        <Alert className="my-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Advanced feature:</strong> Use CSS selectors carefully. Invalid CSS may break your storefront design.
            Test changes in preview mode before publishing.
          </AlertDescription>
        </Alert>

        <div className="flex-1 min-h-0 flex flex-col gap-4">
          <div className="flex-1 min-h-0">
            <Label className="text-sm mb-2 block">CSS Code</Label>
            <div className="border rounded-md overflow-hidden h-full">
              <Editor
                height="100%"
                defaultLanguage="css"
                theme="vs-dark"
                value={localValue}
                onChange={handleEditorChange}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  tabSize: 2,
                  automaticLayout: true,
                  formatOnPaste: true,
                  formatOnType: true,
                  padding: { top: 12, bottom: 12 },
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              {hasChanges && (
                <span className="text-amber-600 dark:text-amber-400">
                  Unsaved changes
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={!hasChanges}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={handleSave}
                disabled={!hasChanges}
              >
                <Save className="h-4 w-4 mr-2" />
                Apply CSS
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Inline Custom CSS Editor (for theme settings panel)
 */
export function InlineCustomCSSEditor({ value, onChange }: Omit<CustomCSSEditorProps, 'onSave'>) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor="custom-css">Custom CSS</Label>
        <span className="text-xs text-muted-foreground">
          {value && value.trim() ? `${value.split('\n').length} lines` : 'Empty'}
        </span>
      </div>
      <div className="border rounded-md overflow-hidden">
        <Editor
          height="300px"
          defaultLanguage="css"
          theme="vs-dark"
          value={value || ''}
          onChange={(val) => onChange(val || '')}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            tabSize: 2,
            formatOnPaste: true,
            formatOnType: true,
            padding: { top: 8, bottom: 8 },
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Add custom CSS to override theme styles. Use with caution.
      </p>
    </div>
  );
}
