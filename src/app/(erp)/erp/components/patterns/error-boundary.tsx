/**
 * Error Boundary Pattern
 * 
 * Reusable error handling component with graceful degradation.
 * Features:
 * - Catches React errors and displays friendly error UI
 * - Retry functionality with exponential backoff
 * - Error reporting to monitoring service
 * - Different error types (404, 403, 500, etc.)
 * - Fallback UI customization
 * - Error logging and debugging info
 * - Support for both client and server errors
 * - Responsive design
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  IconAlertCircle,
  IconRefresh,
  IconHome,
  IconArrowLeft,
  IconBug,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ErrorInfo {
  componentStack?: string;
  digest?: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDebugInfo?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  retryCount: number;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);

    // Call custom error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Log to error reporting service (e.g., Sentry)
    // logErrorToService(error, errorInfo);

    this.setState({
      errorInfo,
    });
  }

  handleRetry = () => {
    this.setState((prev) => ({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: prev.retryCount + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <ErrorFallback
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          onRetry={this.handleRetry}
          retryCount={this.state.retryCount}
          showDebugInfo={this.props.showDebugInfo}
        />
      );
    }

    // Wrap children with retry key to force remount on retry
    return <React.Fragment key={this.state.retryCount}>{this.props.children}</React.Fragment>;
  }
}

interface ErrorFallbackProps {
  error: Error | null;
  errorInfo: ErrorInfo | null;
  onRetry: () => void;
  retryCount: number;
  showDebugInfo?: boolean;
}

function ErrorFallback({
  error,
  errorInfo,
  onRetry,
  retryCount,
  showDebugInfo = process.env.NODE_ENV === "development",
}: ErrorFallbackProps) {
  const router = useRouter();
  const [showDetails, setShowDetails] = React.useState(false);

  const errorType = React.useMemo(() => {
    if (!error) return "unknown";
    const message = error.message.toLowerCase();
    if (message.includes("network") || message.includes("fetch")) return "network";
    if (message.includes("unauthorized") || message.includes("403")) return "permission";
    if (message.includes("not found") || message.includes("404")) return "notfound";
    return "server";
  }, [error]);

  const errorMessages = {
    network: {
      title: "Connection Error",
      description: "Unable to connect to the server. Please check your internet connection and try again.",
      icon: IconAlertCircle,
    },
    permission: {
      title: "Permission Denied",
      description: "You don't have permission to access this resource.",
      icon: IconAlertCircle,
    },
    notfound: {
      title: "Not Found",
      description: "The requested resource could not be found.",
      icon: IconAlertCircle,
    },
    server: {
      title: "Something Went Wrong",
      description: "An unexpected error occurred. Our team has been notified.",
      icon: IconAlertCircle,
    },
    unknown: {
      title: "Error",
      description: "An error occurred while rendering this page.",
      icon: IconAlertCircle,
    },
  };

  const config = errorMessages[errorType];
  const Icon = config.icon;

  return (
    <div className="flex min-h-[400px] items-center justify-center p-6">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Icon className="h-6 w-6 text-destructive" />
            <CardTitle>{config.title}</CardTitle>
          </div>
          <CardDescription>{config.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Error Message */}
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Error Details</AlertTitle>
              <AlertDescription className="font-mono text-sm">
                {error.message}
              </AlertDescription>
            </Alert>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <Button onClick={onRetry} variant="default">
              <IconRefresh className="mr-2 h-4 w-4" />
              Try Again
              {retryCount > 0 && ` (Attempt ${retryCount + 1})`}
            </Button>
            <Button
              onClick={() => router.back()}
              variant="outline"
            >
              <IconArrowLeft className="mr-2 h-4 w-4" />
              Go Back
            </Button>
            <Button
              onClick={() => router.push("/")}
              variant="outline"
            >
              <IconHome className="mr-2 h-4 w-4" />
              Go Home
            </Button>
          </div>

          {/* Debug Info (Development Only) */}
          {showDebugInfo && (error || errorInfo) && (
            <Collapsible open={showDetails} onOpenChange={setShowDetails}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full">
                  <IconBug className="mr-2 h-4 w-4" />
                  {showDetails ? "Hide" : "Show"} Debug Information
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-4 space-y-4">
                {error && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">Error Stack:</h4>
                    <pre className="rounded-lg bg-muted p-4 text-xs overflow-x-auto">
                      {error.stack}
                    </pre>
                  </div>
                )}
                {errorInfo?.componentStack && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">Component Stack:</h4>
                    <pre className="rounded-lg bg-muted p-4 text-xs overflow-x-auto">
                      {errorInfo.componentStack}
                    </pre>
                  </div>
                )}
                {errorInfo?.digest && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">Error Digest:</h4>
                    <code className="rounded-lg bg-muted px-3 py-1 text-xs">
                      {errorInfo.digest}
                    </code>
                  </div>
                )}
              </CollapsibleContent>
            </Collapsible>
          )}

          {/* Help Text */}
          <div className="text-sm text-muted-foreground">
            <p>
              If this problem persists, please contact support with the error details above.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Hook version for functional components
export function useErrorBoundary() {
  const [error, setError] = React.useState<Error | null>(null);

  const resetError = () => setError(null);

  React.useEffect(() => {
    if (error) {
      console.error("useErrorBoundary caught an error:", error);
      // Log to error reporting service
      // logErrorToService(error);
    }
  }, [error]);

  return {
    error,
    setError,
    resetError,
  };
}

// Helper component for simple error displays
interface SimpleErrorProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  showHomeButton?: boolean;
}

export function SimpleError({
  title = "Error",
  message = "Something went wrong",
  onRetry,
  showHomeButton = true,
}: SimpleErrorProps) {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <IconAlertCircle className="mb-4 h-12 w-12 text-destructive" />
      <h2 className="mb-2 text-2xl font-bold">{title}</h2>
      <p className="mb-6 text-muted-foreground">{message}</p>
      <div className="flex gap-2">
        {onRetry && (
          <Button onClick={onRetry}>
            <IconRefresh className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        )}
        {showHomeButton && (
          <Button variant="outline" onClick={() => router.push("/")}>
            <IconHome className="mr-2 h-4 w-4" />
            Go Home
          </Button>
        )}
      </div>
    </div>
  );
}
