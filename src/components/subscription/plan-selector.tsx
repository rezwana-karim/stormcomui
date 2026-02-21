'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Plan {
  id: string;
  name: string;
  slug: string;
  tier: string;
  description: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  maxProducts: number;
  maxStaff: number;
  storageLimitMb: number;
  maxOrders: number;
  posEnabled: boolean;
  accountingEnabled: boolean;
  customDomainEnabled: boolean;
  apiAccessEnabled: boolean;
  features: string | null;
  badge: string | null;
  trialDays: number;
}

interface PlanSelectorProps {
  currentPlanId?: string;
  billingCycle?: 'MONTHLY' | 'YEARLY';
  onUpgrade?: () => void;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 0,
  }).format(amount);
}

function parseFeatures(features: string | null): string[] {
  if (!features) return [];
  try {
    return JSON.parse(features);
  } catch {
    return features.split(',').map((f) => f.trim()).filter(Boolean);
  }
}

function formatLimit(value: number): string {
  return value === -1 ? 'Unlimited' : value.toLocaleString();
}

export function PlanSelector({ currentPlanId, billingCycle: initialCycle, onUpgrade }: PlanSelectorProps) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [cycle, setCycle] = useState<'MONTHLY' | 'YEARLY'>(initialCycle ?? 'MONTHLY');

  const fetchPlans = useCallback(async () => {
    try {
      const response = await fetch('/api/subscriptions/plans', {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch plans');
      const result = await response.json();
      setPlans(result.plans ?? []);
    } catch {
      toast.error('Failed to load plans');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const handleUpgrade = async (planId: string) => {
    setUpgrading(planId);
    try {
      const response = await fetch('/api/subscriptions/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId,
          billingCycle: cycle,
          gateway: 'sslcommerz', // Always use SSLCommerz (free plans handled automatically in API)
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Upgrade failed';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorMessage;
        } catch {
          console.error('Non-JSON error response:', errorText);
        }
        toast.error(errorMessage);
        return;
      }

      const result = await response.json();

      // If payment requires redirect (SSLCommerz, Stripe, etc.)
      if (result.requiresRedirect && result.checkoutUrl) {
        toast.info('Redirecting to payment gateway...');
        window.location.href = result.checkoutUrl;
        return;
      }

      // If payment completed instantly (free plans)
      if (result.success) {
        toast.success('Plan upgraded successfully!');
        // Refresh the page to show updated subscription
        window.location.reload();
        return;
      }

      toast.success('Plan upgraded successfully!');
      onUpgrade?.();
    } catch (error) {
      console.error('Upgrade error:', error);
      toast.error('Failed to upgrade plan');
    } finally {
      setUpgrading(null);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-40" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-8 w-32" />
              {[1, 2, 3].map((j) => (
                <Skeleton key={j} className="h-4 w-full" />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-2" role="radiogroup" aria-label="Billing cycle">
        <Button
          variant={cycle === 'MONTHLY' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setCycle('MONTHLY')}
          role="radio"
          aria-checked={cycle === 'MONTHLY'}
        >
          Monthly
        </Button>
        <Button
          variant={cycle === 'YEARLY' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setCycle('YEARLY')}
          role="radio"
          aria-checked={cycle === 'YEARLY'}
        >
          Yearly
          <Badge variant="secondary" className="ml-2">Save 20%</Badge>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          const price = cycle === 'MONTHLY' ? plan.monthlyPrice : plan.yearlyPrice;
          const features = parseFeatures(plan.features);

          return (
            <Card
              key={plan.id}
              className={isCurrent ? 'border-primary ring-1 ring-primary' : undefined}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  <div className="flex gap-1">
                    {isCurrent && <Badge>Current</Badge>}
                    {plan.badge && <Badge variant="secondary">{plan.badge}</Badge>}
                  </div>
                </div>
                {plan.description && (
                  <CardDescription>{plan.description}</CardDescription>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                <div>
                  <span className="text-3xl font-bold">{formatCurrency(price)}</span>
                  <span className="text-muted-foreground text-sm">
                    /{cycle === 'MONTHLY' ? 'mo' : 'yr'}
                  </span>
                </div>

                <ul className="space-y-2 text-sm" aria-label={`${plan.name} features`}>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                    {formatLimit(plan.maxProducts)} products
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                    {formatLimit(plan.maxStaff)} staff members
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                    {formatLimit(plan.maxOrders)} orders/month
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                    {plan.storageLimitMb >= 1024
                      ? `${(plan.storageLimitMb / 1024).toFixed(0)} GB`
                      : `${plan.storageLimitMb} MB`}{' '}
                    storage
                  </li>
                  {plan.posEnabled && (
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                      POS system
                    </li>
                  )}
                  {plan.customDomainEnabled && (
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                      Custom domain
                    </li>
                  )}
                  {plan.apiAccessEnabled && (
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                      API access
                    </li>
                  )}
                  {features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>

                {plan.trialDays > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {plan.trialDays}-day free trial
                  </p>
                )}
              </CardContent>

              <CardFooter>
                <Button
                  className="w-full"
                  variant={isCurrent ? 'outline' : 'default'}
                  disabled={isCurrent || upgrading !== null}
                  onClick={() => handleUpgrade(plan.id)}
                >
                  {upgrading === plan.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                  {isCurrent ? 'Current plan' : 'Select plan'}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
