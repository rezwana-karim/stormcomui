'use client';

/**
 * Editor Error Boundary
 *
 * Catches rendering errors in the visual editor and provides
 * a user-friendly fallback with retry option.
 *
 * Usage:
 *   <EditorErrorBoundary>
 *     <EditorLayout ... />
 *   </EditorErrorBoundary>
 */

import { Component, type ReactNode, type ErrorInfo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCcw, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface EditorErrorBoundaryProps {
  children: ReactNode;
  storeId?: string;
}

interface EditorErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class EditorErrorBoundary extends Component<
  EditorErrorBoundaryProps,
  EditorErrorBoundaryState
> {
  constructor(props: EditorErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): EditorErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[EditorErrorBoundary] Caught error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
          <Card className="max-w-md w-full">
            <CardHeader className="text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <CardTitle className="text-lg">
                Editor Error
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                Something went wrong while loading the visual editor.
                Your saved data is safe.
              </p>

              {this.state.error && (
                <pre className="rounded-md bg-muted p-3 text-xs text-muted-foreground overflow-auto max-h-24">
                  {this.state.error.message}
                </pre>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={this.handleRetry}
                >
                  <RefreshCcw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
                {this.props.storeId && (
                  <Button variant="default" className="flex-1" asChild>
                    <Link
                      href={`/dashboard/stores/${this.props.storeId}/appearance`}
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back to Editor
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
