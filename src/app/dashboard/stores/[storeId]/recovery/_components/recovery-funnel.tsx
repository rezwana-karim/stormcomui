'use client';

/**
 * Recovery Funnel Component
 * 
 * Displays the recovery funnel visualization.
 * 
 * @module components/recovery-funnel
 */

import { cn } from '@/lib/utils';
import { ArrowDown } from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

interface FunnelData {
  stage: string;
  count: number;
  rate: number;
  dropoff: number;
}

interface RecoveryFunnelProps {
  data: FunnelData[];
}

// ============================================================================
// Component
// ============================================================================

export function RecoveryFunnel({ data }: RecoveryFunnelProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  const maxCount = Math.max(...data.map((d) => d.count));

  return (
    <div className="space-y-2">
      {data.map((stage, index) => {
        const width = maxCount > 0 ? (stage.count / maxCount) * 100 : 0;
        const isLast = index === data.length - 1;

        return (
          <div key={stage.stage}>
            {/* Stage Bar */}
            <div className="relative">
              <div
                className={cn(
                  'relative h-16 rounded-lg transition-all duration-300',
                  index === 0
                    ? 'bg-orange-500/20'
                    : index === data.length - 1
                    ? 'bg-green-500/20'
                    : 'bg-blue-500/20'
                )}
                style={{ width: `${Math.max(width, 10)}%` }}
              >
                <div
                  className={cn(
                    'absolute inset-0 rounded-lg',
                    index === 0
                      ? 'bg-orange-500/30'
                      : index === data.length - 1
                      ? 'bg-green-500/30'
                      : 'bg-blue-500/30'
                  )}
                  style={{ width: `${stage.rate}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-between px-4">
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{stage.stage}</span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-medium',
                        index === 0
                          ? 'bg-orange-500/20 text-orange-700 dark:text-orange-300'
                          : index === data.length - 1
                          ? 'bg-green-500/20 text-green-700 dark:text-green-300'
                          : 'bg-blue-500/20 text-blue-700 dark:text-blue-300'
                      )}
                    >
                      {stage.rate.toFixed(1)}%
                    </span>
                  </div>
                  <span className="text-lg font-bold">{stage.count.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Dropoff Indicator */}
            {!isLast && stage.dropoff > 0 && (
              <div className="flex items-center gap-2 py-1 pl-4">
                <ArrowDown className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {stage.dropoff.toFixed(1)}% dropoff
                </span>
              </div>
            )}
          </div>
        );
      })}

      {/* Summary Stats */}
      <div className="mt-6 grid grid-cols-3 gap-4 rounded-lg border p-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-orange-600">
            {data[0]?.count.toLocaleString() ?? 0}
          </div>
          <div className="text-xs text-muted-foreground">Total Abandoned</div>
        </div>
        <div className="text-center border-x">
          <div className="text-2xl font-bold text-green-600">
            {data[data.length - 1]?.count.toLocaleString() ?? 0}
          </div>
          <div className="text-xs text-muted-foreground">Total Recovered</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold">
            {data[data.length - 1]?.rate.toFixed(1) ?? 0}%
          </div>
          <div className="text-xs text-muted-foreground">Overall Rate</div>
        </div>
      </div>
    </div>
  );
}
