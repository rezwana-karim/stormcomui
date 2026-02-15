'use client';

import { useState, useMemo, useEffect } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useAsyncOperation } from '@/hooks/useAsyncOperation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CheckCircle2, Clock, AlertTriangle, Calendar, CreditCard } from 'lucide-react';
import { toast } from 'sonner';

interface Subscription {
  id: string;
  planId: string;
  planName: string;
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  amount: number;
  interval: 'month' | 'year';
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  trialEnd?: string;
  features: string[];
}

// Helper function to generate mock subscription dates
function getMockSubscriptions(): Subscription[] {
  const now = Date.now();
  return [
    {
      id: 'sub1',
      planId: 'plan_pro',
      planName: 'Pro Plan',
      status: 'active',
      amount: 49.99,
      interval: 'month',
      currentPeriodStart: new Date(now - 15 * 24 * 60 * 60 * 1000).toISOString(),
      currentPeriodEnd: new Date(now + 15 * 24 * 60 * 60 * 1000).toISOString(),
      cancelAtPeriodEnd: false,
      features: [
        'Unlimited products',
        'Advanced analytics',
        'Priority support',
        'Custom domain',
        'API access',
      ],
    },
    {
      id: 'sub2',
      planId: 'plan_starter',
      planName: 'Starter Plan',
      status: 'trialing',
      amount: 19.99,
      interval: 'month',
      currentPeriodStart: new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString(),
      currentPeriodEnd: new Date(now + 23 * 24 * 60 * 60 * 1000).toISOString(),
      trialEnd: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
      cancelAtPeriodEnd: false,
      features: [
        'Up to 100 products',
        'Basic analytics',
        'Email support',
      ],
    },
    {
      id: 'sub3',
      planId: 'plan_business',
      planName: 'Business Plan',
      status: 'canceled',
      amount: 99.99,
      interval: 'month',
      currentPeriodStart: new Date(now - 20 * 24 * 60 * 60 * 1000).toISOString(),
      currentPeriodEnd: new Date(now + 10 * 24 * 60 * 60 * 1000).toISOString(),
      cancelAtPeriodEnd: true,
      features: [
        'Unlimited everything',
        'White-label solution',
        'Dedicated support',
        'Custom integrations',
      ],
    },
  ];
}

export function SubscriptionsList() {
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);
  // Track current timestamp with periodic updates to ensure accurate "days until renewal"
  // calculations even if the component stays mounted for extended periods.
  // Updates every hour to balance accuracy with React Compiler purity requirements.
  const [currentTimestamp, setCurrentTimestamp] = useState(() => Date.now());
  const { execute, loading: canceling } = useAsyncOperation();

  // Update timestamp periodically (every hour) to keep renewal calculations accurate
  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentTimestamp(Date.now());
    }, 60 * 60 * 1000); // Update every hour
    return () => clearInterval(intervalId);
  }, []);

  const { data, loading, refetch } = useApiQuery<{ data?: Subscription[]; subscriptions?: Subscription[] }>({
    url: '/api/subscriptions',
    onError: () => {
      console.log('Using mock subscriptions data');
    },
  });

  // Memoize mock subscriptions to avoid recalculating on every render
  const mockSubscriptions = useMemo(() => getMockSubscriptions(), []);
  
  const subscriptions = data?.data || data?.subscriptions || mockSubscriptions;

  const handleCancel = async (subscriptionId: string) => {
    if (!confirm('Are you sure you want to cancel this subscription? You will retain access until the end of the current billing period.')) {
      return;
    }

    const result = await execute(async () => {
      const response = await fetch('/api/subscriptions/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriptionId }),
      });

      if (!response.ok) {
        throw new Error('Failed to cancel');
      }
      return response.json();
    });

    if (result) {
      toast.success('Your subscription will end at the current period.');
      refetch();
    }
  };

  const getStatusBadge = (status: Subscription['status']) => {
    switch (status) {
      case 'active':
        return <Badge variant="default" className="bg-green-600"><CheckCircle2 className="h-3 w-3 mr-1" />Active</Badge>;
      case 'trialing':
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Trial</Badge>;
      case 'canceled':
        return <Badge variant="outline">Canceled</Badge>;
      case 'past_due':
        return <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" />Past Due</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  /**
   * Calculate days until renewal.
   * Uses currentTimestamp state which updates hourly to ensure accurate calculations
   * even if the component stays mounted for extended periods.
   * This approach satisfies React Compiler purity requirements while maintaining accuracy.
   */
  const getDaysUntilRenewal = (endDate: string) => {
    const days = Math.ceil((new Date(endDate).getTime() - currentTimestamp) / (1000 * 60 * 60 * 24));
    return Math.max(0, days); // Return 0 if negative (already expired)
  };

  /**
   * Get color coding for days remaining indicator.
   * - Green: More than 14 days (healthy)
   * - Yellow: 5-14 days (upcoming renewal)
   * - Red: Less than 5 days (urgent)
   */
  const getDaysRemainingColor = (days: number) => {
    if (days > 14) return 'text-green-600 bg-green-50 dark:bg-green-900/20';
    if (days > 5) return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20';
    return 'text-red-600 bg-red-50 dark:bg-red-900/20';
  };

  /**
   * Get a user-friendly description of days remaining.
   */
  const getDaysRemainingText = (days: number) => {
    if (days === 0) return 'Renews today';
    if (days === 1) return '1 day remaining';
    if (days <= 7) return `${days} days remaining`;
    const weeks = Math.floor(days / 7);
    const remainingDays = days % 7;
    if (remainingDays === 0) {
      return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} remaining`;
    }
    return `${weeks} ${weeks === 1 ? 'week' : 'weeks'}, ${remainingDays} day${remainingDays === 1 ? '' : 's'} remaining`;
  };

  if (loading) {
    return <div className="text-center py-8">Loading subscriptions...</div>;
  }

  return (
    <>
      {subscriptions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No active subscriptions</h3>
            <p className="text-muted-foreground text-center mb-6">
              Subscribe to a plan to unlock premium features
            </p>
            <Button>Browse Plans</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((sub) => (
            <Card key={sub.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{sub.planName}</CardTitle>
                  {getStatusBadge(sub.status)}
                </div>
                <CardDescription>
                  ${sub.amount} / {sub.interval}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 space-y-4">
                <div className="space-y-3">
                  {/* Days Remaining Display */}
                  {sub.status !== 'canceled' && !sub.cancelAtPeriodEnd ? (
                    <div className={`rounded-lg p-3 ${getDaysRemainingColor(getDaysUntilRenewal(sub.currentPeriodEnd))}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold uppercase opacity-75">Days remaining</div>
                          <div className="text-2xl font-bold mt-1">{getDaysUntilRenewal(sub.currentPeriodEnd)}</div>
                          <div className="text-xs mt-1 opacity-75">
                            {getDaysRemainingText(getDaysUntilRenewal(sub.currentPeriodEnd))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : sub.cancelAtPeriodEnd ? (
                    <div className="rounded-lg bg-orange-50 dark:bg-orange-900/20 p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold uppercase opacity-75 text-orange-700 dark:text-orange-400">Cancellation Scheduled</div>
                          <div className="text-2xl font-bold mt-1 text-orange-700 dark:text-orange-400">{getDaysUntilRenewal(sub.currentPeriodEnd)}</div>
                          <div className="text-xs mt-1 opacity-75 text-orange-600 dark:text-orange-300">
                            Days until ending
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-3">
                      <div className="text-xs font-semibold uppercase opacity-75">Subscription</div>
                      <div className="text-sm mt-1 font-medium">Canceled</div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center text-muted-foreground">
                    <Calendar className="h-4 w-4 mr-2" />
                    {sub.status === 'trialing' && sub.trialEnd ? (
                      <span>Trial ends {formatDate(sub.trialEnd)}</span>
                    ) : (
                      <span>
                        Period: {formatDate(sub.currentPeriodStart)} → {formatDate(sub.currentPeriodEnd)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-sm font-medium">Features included:</div>
                  <ul className="space-y-1">
                    {sub.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start text-sm text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4 mr-2 mt-0.5 text-green-600 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setSelectedSub(sub)}
                >
                  View Details
                </Button>
                {sub.status === 'active' && !sub.cancelAtPeriodEnd && (
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => handleCancel(sub.id)}
                    disabled={canceling}
                  >
                    {canceling ? 'Canceling...' : 'Cancel'}
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Details Dialog */}
      <Dialog open={!!selectedSub} onOpenChange={() => setSelectedSub(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedSub?.planName} Details</DialogTitle>
            <DialogDescription>Subscription information and billing details</DialogDescription>
          </DialogHeader>
          {selectedSub && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">Status</div>
                  <div className="mt-1">{getStatusBadge(selectedSub.status)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Amount</div>
                  <div className="mt-1 font-semibold">
                    ${selectedSub.amount} / {selectedSub.interval}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Current Period Start</div>
                  <div className="mt-1">{formatDate(selectedSub.currentPeriodStart)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Current Period End</div>
                  <div className="mt-1">{formatDate(selectedSub.currentPeriodEnd)}</div>
                </div>
              </div>

              {/* Days Remaining in Details */}
              {selectedSub.status !== 'canceled' && (
                <div className={`rounded-lg p-4 ${getDaysRemainingColor(getDaysUntilRenewal(selectedSub.currentPeriodEnd))}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold uppercase opacity-75">Days until next payment</div>
                      <div className="text-3xl font-bold mt-2">{getDaysUntilRenewal(selectedSub.currentPeriodEnd)}</div>
                      <div className="text-sm mt-2 opacity-75">
                        {getDaysRemainingText(getDaysUntilRenewal(selectedSub.currentPeriodEnd))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedSub.cancelAtPeriodEnd && (
                <div className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
                  <AlertTriangle className="h-4 w-4 inline mr-2" />
                  This subscription is canceled and will end on {formatDate(selectedSub.currentPeriodEnd)}.
                  You have <span className="font-semibold">{getDaysUntilRenewal(selectedSub.currentPeriodEnd)} days</span> of access remaining.
                </div>
              )}

              <div>
                <div className="text-sm font-medium mb-2">Included Features</div>
                <ul className="space-y-2">
                  {selectedSub.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start text-sm">
                      <CheckCircle2 className="h-4 w-4 mr-2 mt-0.5 text-green-600 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
