'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  ArrowUpCircle,
} from 'lucide-react';
import { toast } from 'sonner';

interface SubscriptionItem {
  id: string;
  storeId: string;
  status: string;
  billingCycle: string;
  currentPrice: number;
  currentPeriodEnd: string | null;
  autoRenew: boolean;
  failedPaymentCount: number;
  plan: { name: string; slug: string; tier: string };
  store: { id: string; name: string; slug: string; email: string };
}

interface PaginatedResult {
  subscriptions: SubscriptionItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  tier: string;
  monthlyPrice: number;
  yearlyPrice: number;
  description: string | null;
  maxProducts: number;
  maxStaff: number;
  isActive: boolean;
}

const STATUS_OPTIONS = ['', 'TRIAL', 'ACTIVE', 'GRACE_PERIOD', 'PAST_DUE', 'EXPIRED', 'SUSPENDED', 'CANCELLED'];

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  ACTIVE: 'default',
  TRIAL: 'secondary',
  GRACE_PERIOD: 'outline',
  PAST_DUE: 'destructive',
  EXPIRED: 'destructive',
  SUSPENDED: 'destructive',
  CANCELLED: 'outline',
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: string | null): string {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function SubscriptionsTable() {
  const [data, setData] = useState<PaginatedResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [actionDialog, setActionDialog] = useState<{
    type: 'extend' | 'suspend' | 'reactivate' | 'upgrade';
    storeId: string;
    storeName: string;
    currentPlanId?: string;
    currentBillingCycle?: string;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [extendDays, setExtendDays] = useState('30');
  const [actionReason, setActionReason] = useState('');
  const [availablePlans, setAvailablePlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status) params.set('status', status);
    if (search) params.set('search', search);

    try {
      const response = await fetch(`/api/admin/subscriptions?${params}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch');
      const result: PaginatedResult = await response.json();
      setData(result);
    } catch {
      toast.error('Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    // Fetch available subscription plans
    const fetchPlans = async () => {
      try {
        const response = await fetch('/api/subscription-plans');
        if (!response.ok) throw new Error('Failed to fetch plans');
        const result = await response.json();
        setAvailablePlans(result.plans ?? []);
      } catch {
        toast.error('Failed to load subscription plans');
      }
    };
    fetchPlans();
  }, []);

  const handleSearch = () => {
    setSearch(searchInput);
    setPage(1);
  };

  const handleAction = async () => {
    if (!actionDialog || !actionReason.trim()) {
      toast.error('Please provide a reason');
      return;
    }

    if (actionDialog.type === 'upgrade' && !selectedPlanId) {
      toast.error('Please select a plan');
      return;
    }

    setActionLoading(true);
    try {
      const body: Record<string, unknown> = {
        action: actionDialog.type,
        storeId: actionDialog.storeId,
        reason: actionReason,
      };

      if (actionDialog.type === 'extend') {
        body.days = parseInt(extendDays);
      }

      if (actionDialog.type === 'upgrade') {
        body.newPlanId = selectedPlanId;
        body.billingCycle = selectedBillingCycle;
      }

      const response = await fetch('/api/admin/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const result = await response.json();
      if (!response.ok) {
        toast.error(result.error ?? 'Action failed');
        return;
      }

      toast.success(result.message);
      setActionDialog(null);
      setActionReason('');
      setSelectedPlanId('');
      setSelectedBillingCycle('MONTHLY');
      fetchData();
    } catch {
      toast.error('Something went wrong');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExport = async (type: string) => {
    try {
      const response = await fetch(`/api/admin/subscriptions/export?type=${type}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-export-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    } catch {
      toast.error('Export failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Input
            placeholder="Search stores..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            aria-label="Search subscriptions by store name or email"
          />
          <Button variant="outline" size="icon" onClick={handleSearch} aria-label="Search">
            <Search className="h-4 w-4" />
          </Button>
        </div>

        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="w-40" aria-label="Filter by status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s || 'all'} value={s || 'all'}>
                {s || 'All statuses'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport('subscriptions')}>
            <Download className="h-4 w-4 mr-1" aria-hidden="true" />
            Subscriptions CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('payments')}>
            <Download className="h-4 w-4 mr-1" aria-hidden="true" />
            Payments CSV
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Store</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Period End</TableHead>
              <TableHead>Auto-Renew</TableHead>
              <TableHead className="w-28">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : data?.subscriptions.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{sub.store.name}</p>
                        <p className="text-xs text-muted-foreground">{sub.store.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{sub.plan.name}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANTS[sub.status] ?? 'outline'}>
                        {sub.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {formatCurrency(sub.currentPrice)}/{sub.billingCycle === 'YEARLY' ? 'yr' : 'mo'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(sub.currentPeriodEnd)}
                    </TableCell>
                    <TableCell>
                      {sub.autoRenew ? (
                        <Badge variant="outline" className="text-green-600">Yes</Badge>
                      ) : (
                        <Badge variant="outline" className="text-red-600">No</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Upgrade/Change Plan"
                          aria-label={`Upgrade plan for ${sub.store.name}`}
                          onClick={() =>
                            setActionDialog({
                              type: 'upgrade',
                              storeId: sub.storeId,
                              storeName: sub.store.name,
                              currentPlanId: sub.plan.slug,
                              currentBillingCycle: sub.billingCycle,
                            })
                          }
                        >
                          <ArrowUpCircle className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Extend subscription"
                          aria-label={`Extend subscription for ${sub.store.name}`}
                          onClick={() =>
                            setActionDialog({
                              type: 'extend',
                              storeId: sub.storeId,
                              storeName: sub.store.name,
                            })
                          }
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        {sub.status !== 'SUSPENDED' ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Suspend subscription"
                            aria-label={`Suspend subscription for ${sub.store.name}`}
                            onClick={() =>
                              setActionDialog({
                                type: 'suspend',
                                storeId: sub.storeId,
                                storeName: sub.store.name,
                              })
                            }
                          >
                            <Pause className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Reactivate subscription"
                            aria-label={`Reactivate subscription for ${sub.store.name}`}
                            onClick={() =>
                              setActionDialog({
                                type: 'reactivate',
                                storeId: sub.storeId,
                                storeName: sub.store.name,
                              })
                            }
                          >
                            <Play className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
            {!loading && data?.subscriptions.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No subscriptions found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {data && data.totalPages > 1 && (
        <nav className="flex items-center justify-between" aria-label="Subscription table pagination">
          <p className="text-sm text-muted-foreground">
            Page {data.page} of {data.totalPages} ({data.total} subscriptions)
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4 mr-1" aria-hidden="true" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              disabled={page >= data.totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      )}

      <Dialog
        open={!!actionDialog}
        onOpenChange={(open) => {
          if (!open) {
            setActionDialog(null);
            setActionReason('');
            setSelectedPlanId('');
            setSelectedBillingCycle('MONTHLY');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.type === 'extend' && 'Extend Subscription'}
              {actionDialog?.type === 'suspend' && 'Suspend Subscription'}
              {actionDialog?.type === 'reactivate' && 'Reactivate Subscription'}
              {actionDialog?.type === 'upgrade' && 'Upgrade/Change Plan'}
            </DialogTitle>
            <DialogDescription>
              {actionDialog?.type === 'extend' &&
                `Extend the subscription for ${actionDialog.storeName}.`}
              {actionDialog?.type === 'suspend' &&
                `Suspend the subscription for ${actionDialog.storeName}. The store will lose access.`}
              {actionDialog?.type === 'reactivate' &&
                `Reactivate the subscription for ${actionDialog.storeName}.`}
              {actionDialog?.type === 'upgrade' &&
                `Change the subscription plan for ${actionDialog.storeName}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {actionDialog?.type === 'extend' && (
              <div className="space-y-2">
                <Label htmlFor="extend-days">Number of days to extend</Label>
                <Input
                  id="extend-days"
                  type="number"
                  min="1"
                  max="365"
                  value={extendDays}
                  onChange={(e) => setExtendDays(e.target.value)}
                />
              </div>
            )}

            {actionDialog?.type === 'upgrade' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="plan-select">Select New Plan</Label>
                  <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                    <SelectTrigger id="plan-select">
                      <SelectValue placeholder="Choose a plan..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availablePlans.map((plan) => (
                        <SelectItem key={plan.id} value={plan.id}>
                          <div className="flex flex-col">
                            <span className="font-medium">{plan.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {plan.tier} • {plan.maxProducts} products • {plan.maxStaff} staff
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="billing-cycle">Billing Cycle</Label>
                  <Select
                    value={selectedBillingCycle}
                    onValueChange={(v) => setSelectedBillingCycle(v as 'MONTHLY' | 'YEARLY')}
                  >
                    <SelectTrigger id="billing-cycle">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MONTHLY">Monthly</SelectItem>
                      <SelectItem value="YEARLY">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {selectedPlanId && (
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <p className="text-sm font-medium mb-2">Price Preview</p>
                    {(() => {
                      const plan = availablePlans.find((p) => p.id === selectedPlanId);
                      if (!plan) return null;
                      const price = selectedBillingCycle === 'MONTHLY' ? plan.monthlyPrice : plan.yearlyPrice;
                      return (
                        <p className="text-sm text-muted-foreground">
                          {formatCurrency(price)}/{selectedBillingCycle === 'YEARLY' ? 'yr' : 'mo'}
                        </p>
                      );
                    })()}
                  </div>
                )}
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="action-reason">Reason</Label>
              <textarea
                id="action-reason"
                className="flex min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                placeholder="Provide a reason for this action..."
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                aria-required="true"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button
              variant={actionDialog?.type === 'suspend' ? 'destructive' : 'default'}
              onClick={handleAction}
              disabled={actionLoading || !actionReason.trim()}
            >
              {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
