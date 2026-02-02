/**
 * Product Sync Progress Component
 * 
 * Displays batch sync progress with real-time updates:
 * - Progress bar showing completion percentage
 * - Status badge
 * - Item counts (synced, errors)
 * - Auto-refresh while in progress
 * - Collapsible error details
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle2, 
  Clock, 
  XCircle, 
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface BatchJobError {
  productId: string;
  productName: string;
  error: string;
}

interface BatchJobStatus {
  id: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  totalItems: number;
  successCount: number;
  errorCount: number;
  progress: number;
  errors: BatchJobError[] | null;
  startedAt: string | null;
  completedAt: string | null;
}

interface ProductSyncProgressProps {
  batchJobId: string;
  onComplete?: () => void;
}

export function ProductSyncProgress({ batchJobId, onComplete }: ProductSyncProgressProps) {
  const [status, setStatus] = useState<BatchJobStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [isErrorsOpen, setIsErrorsOpen] = useState(false);

  // Fetch batch status
  const fetchStatus = async () => {
    try {
      const response = await fetch(
        `/api/integrations/facebook/products/batch-status?batchJobId=${batchJobId}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch batch status');
      }

      const data: BatchJobStatus = await response.json();
      setStatus(data);

      // Call onComplete when job finishes
      if (
        data.status === 'completed' &&
        onComplete && 
        status?.status === 'in_progress'
      ) {
        onComplete();
      }
    } catch (error) {
      console.error('Error fetching batch status:', error);
      toast.error('Failed to load sync status');
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchJobId]);

  // Auto-refresh while in progress
  useEffect(() => {
    if (!status || status.status !== 'in_progress') {
      return;
    }

    const interval = setInterval(() => {
      fetchStatus();
    }, 3000); // Refresh every 3 seconds

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status?.status]);

  // Get status variant
  const getStatusVariant = (): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (!status) return 'secondary';
    
    switch (status.status) {
      case 'completed':
        return status.errorCount > 0 ? 'outline' : 'default';
      case 'in_progress':
        return 'secondary';
      case 'failed':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  // Get status icon
  const getStatusIcon = () => {
    if (!status) return <Clock className="h-4 w-4" />;
    
    switch (status.status) {
      case 'completed':
        return status.errorCount > 0 ? (
          <AlertCircle className="h-4 w-4" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        );
      case 'in_progress':
        return <RefreshCw className="h-4 w-4 animate-spin" />;
      case 'failed':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  // Get status label
  const getStatusLabel = () => {
    if (!status) return 'Loading...';
    
    switch (status.status) {
      case 'completed':
        return status.errorCount > 0 ? 'Completed with Errors' : 'Completed';
      case 'in_progress':
        return 'In Progress';
      case 'failed':
        return 'Failed';
      case 'pending':
        return 'Pending';
      default:
        return status.status;
    }
  };

  if (loading || !status) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Product Sync Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Product Sync Status</CardTitle>
          <Badge variant={getStatusVariant()} className="flex items-center gap-1.5">
            {getStatusIcon()}
            {getStatusLabel()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div className="space-y-2">
          <Progress value={status.progress} className="h-2" />
          <p className="text-sm text-muted-foreground">
            {status.successCount} of {status.totalItems} synced
            {status.errorCount > 0 && (
              <span className="text-destructive font-medium">
                {' '}
                · {status.errorCount} error{status.errorCount > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>

        {/* Timestamps */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          {status.startedAt && (
            <div>
              <p className="text-muted-foreground">Started At</p>
              <p className="font-medium">
                {format(new Date(status.startedAt), 'MMM dd, yyyy HH:mm')}
              </p>
            </div>
          )}
          {status.completedAt && (
            <div>
              <p className="text-muted-foreground">Completed At</p>
              <p className="font-medium">
                {format(new Date(status.completedAt), 'MMM dd, yyyy HH:mm')}
              </p>
            </div>
          )}
        </div>

        {/* Auto-refresh indicator */}
        {status.status === 'in_progress' && (
          <Alert>
            <RefreshCw className="h-4 w-4 animate-spin" />
            <AlertTitle>Auto-refreshing</AlertTitle>
            <AlertDescription>
              Status updates every 3 seconds while sync is in progress
            </AlertDescription>
          </Alert>
        )}

        {/* Error Details */}
        {status.errorCount > 0 && status.errors && status.errors.length > 0 && (
          <Collapsible open={isErrorsOpen} onOpenChange={setIsErrorsOpen}>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle className="flex items-center justify-between">
                <span>Sync Errors ({status.errorCount})</span>
                <CollapsibleTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="h-auto p-0 hover:bg-transparent"
                  >
                    {isErrorsOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
              </AlertTitle>
              <CollapsibleContent className="mt-2">
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {status.errors.map((error, index) => (
                    <div 
                      key={index}
                      className="border-t border-destructive/20 pt-2 first:border-t-0 first:pt-0"
                    >
                      <p className="font-medium text-sm">{error.productName}</p>
                      <p className="text-xs text-destructive/90 mt-0.5">
                        {error.error}
                      </p>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Alert>
          </Collapsible>
        )}

        {/* Success message */}
        {status.status === 'completed' && status.errorCount === 0 && (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Sync Completed Successfully</AlertTitle>
            <AlertDescription>
              All {status.totalItems} product{status.totalItems > 1 ? 's' : ''} synced to Facebook
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
