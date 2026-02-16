'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function StoreError({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error('[Store Error Boundary]', error);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 text-center"
    >
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">
          Something went wrong
        </h2>
        <p className="text-muted-foreground max-w-md">
          We encountered an unexpected error while loading this page. Please try
          again.
        </p>
      </div>

      <Button onClick={reset} size="lg">
        Try Again
      </Button>
    </div>
  );
}
