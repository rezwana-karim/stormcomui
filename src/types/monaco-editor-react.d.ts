declare module '@monaco-editor/react' {
  import type { ComponentType } from 'react';

  export interface EditorProps {
    height?: string | number;
    width?: string | number;
    defaultLanguage?: string;
    defaultValue?: string;
    language?: string;
    value?: string;
    theme?: string;
    options?: Record<string, unknown>;
    onChange?: (value: string | undefined) => void;
    onMount?: (editor: unknown, monaco: unknown) => void;
    onValidate?: (markers: unknown[]) => void;
    className?: string;
    loading?: React.ReactNode;
    line?: number;
    path?: string;
    saveViewState?: boolean;
    keepCurrentModel?: boolean;
  }

  const Editor: ComponentType<EditorProps>;
  export default Editor;
}
