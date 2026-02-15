'use client';

/**
 * Custom CSS Editor
 *
 * Monaco-powered CSS editor for advanced theme customization.
 * Provides syntax highlighting, validation, and live preview.
 */

import { useState, useCallback, useId } from 'react';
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
import { Code2, Save, RotateCcw, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MAX_CUSTOM_CSS_LENGTH } from '@/lib/storefront/validation';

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
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const editorLabelId = useId();

  const isOverLimit = localValue.length > MAX_CUSTOM_CSS_LENGTH;

  const handleEditorChange = useCallback((newValue: string | undefined) => {
    const val = newValue || '';
    setLocalValue(val);
    setHasChanges(val !== (value || ''));
  }, [value]);

  const handleSave = () => {
    if (isOverLimit) return;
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
      setShowCloseConfirm(true);
      return;
    }
    setIsOpen(open);
  };

  const confirmClose = () => {
    setShowCloseConfirm(false);
    setLocalValue(value || '');
    setHasChanges(false);
    setIsOpen(false);
  };

  const handleOpen = () => {
    setLocalValue(value || '');
    setHasChanges(false);
    setIsOpen(true);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={handleOpen}
          >
            <Code2 className="h-4 w-4 mr-2" aria-hidden="true" />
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
              <Label id={editorLabelId} className="text-sm mb-2 block">CSS Code</Label>
              <div
                className="border rounded-md overflow-hidden h-full"
                role="group"
                aria-labelledby={editorLabelId}
              >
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
                    ariaLabel: 'Custom CSS code editor',
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                {isOverLimit ? (
                  <span className="text-destructive" role="alert">
                    CSS exceeds maximum length ({localValue.length.toLocaleString()}/{MAX_CUSTOM_CSS_LENGTH.toLocaleString()} characters)
                  </span>
                ) : hasChanges ? (
                  <span className="text-amber-600 dark:text-amber-400">
                    Unsaved changes ({localValue.length.toLocaleString()}/{MAX_CUSTOM_CSS_LENGTH.toLocaleString()} characters)
                  </span>
                ) : (
                  <span>{localValue.length.toLocaleString()}/{MAX_CUSTOM_CSS_LENGTH.toLocaleString()} characters</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  disabled={!hasChanges}
                >
                  <RotateCcw className="h-4 w-4 mr-2" aria-hidden="true" />
                  Reset
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleSave}
                  disabled={!hasChanges || isOverLimit}
                >
                  <Save className="h-4 w-4 mr-2" aria-hidden="true" />
                  Apply CSS
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved CSS changes. Closing will discard them. Do you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={confirmClose}>Discard changes</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/**
 * Inline Custom CSS Editor (for theme settings panel)
 */
export function InlineCustomCSSEditor({ value, onChange }: Omit<CustomCSSEditorProps, 'onSave'>) {
  const editorLabelId = useId();
  const charCount = value?.length ?? 0;
  const isOverLimit = charCount > MAX_CUSTOM_CSS_LENGTH;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label id={editorLabelId}>Custom CSS</Label>
        <span className="text-xs text-muted-foreground">
          {value && value.trim() ? `${value.split('\n').length} lines` : 'Empty'}
        </span>
      </div>
      <div
        className="border rounded-md overflow-hidden"
        role="group"
        aria-labelledby={editorLabelId}
      >
        <Editor
          height="300px"
          defaultLanguage="css"
          theme="vs-dark"
          value={value || ''}
          onChange={(val) => {
            const newVal = val || '';
            if (newVal.length <= MAX_CUSTOM_CSS_LENGTH) {
              onChange(newVal);
            }
          }}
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
            ariaLabel: 'Custom CSS code editor',
          }}
        />
      </div>
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Add custom CSS to override theme styles. Use with caution.
        </p>
        {isOverLimit ? (
          <p className="text-xs text-destructive" role="alert">
            {charCount.toLocaleString()}/{MAX_CUSTOM_CSS_LENGTH.toLocaleString()} characters (over limit)
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {charCount.toLocaleString()}/{MAX_CUSTOM_CSS_LENGTH.toLocaleString()} characters
          </p>
        )}
      </div>
    </div>
  );
}
