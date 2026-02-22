'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Sparkles, Zap, Crown } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  tier: string;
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
  dedicatedSupport: boolean;
  features: string | null;
  badge: string | null;
}

interface TrialStatus {
  isTrialExpired: boolean;
  trialEndsAt: string | null;
  hasActiveSubscription: boolean;
  currentPlanSlug: string | null;
}

export function TrialExpirationGuard({ storeId }: { storeId: string | null }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [trialStatus, setTrialStatus] = useState<TrialStatus | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [selectedCycle, setSelectedCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (status === 'authenticated' && storeId) {
      checkTrialStatus();
      loadPlans();
    }
  }, [status, storeId]);

  async function checkTrialStatus() {
    try {
      const response = await fetch(`/api/subscription/trial-status?storeId=${storeId}`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setTrialStatus(data);
      }
    } catch (error) {
      console.error('Failed to check trial status:', error);
    }
  }

  async function loadPlans() {
    try {
      const response = await fetch('/api/subscription/plans', {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        // Filter out free plan and only show paid plans
        const paidPlans = data.plans.filter((p: SubscriptionPlan) => 
          p.slug !== 'free' && p.monthlyPrice > 0
        );
        setPlans(paidPlans);
      }
    } catch (error) {
      console.error('Failed to load plans:', error);
    }
  }

  async function handleSelectPlan() {
    if (!selectedPlan || !storeId) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/subscription/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          storeId,
          planId: selectedPlan,
          billingCycle: selectedCycle,
        }),
      });

      if (response.ok) {
        // Refresh the page to reload with new subscription
        window.location.reload();
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to upgrade plan');
      }
    } catch (error) {
      console.error('Failed to select plan:', error);
      alert('Failed to select plan. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  // Don't show modal if trial hasn't expired or user already has active subscription
  if (!trialStatus?.isTrialExpired || trialStatus?.hasActiveSubscription) {
    return null;
  }

  const getPlanIcon = (tier: string) => {
    switch (tier.toUpperCase()) {
      case 'BASIC':
        return <Sparkles className="h-5 w-5" />;
      case 'PRO':
        return <Zap className="h-5 w-5" />;
      case 'ENTERPRISE':
        return <Crown className="h-5 w-5" />;
      default:
        return null;
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const getFeaturesList = (plan: SubscriptionPlan): string[] => {
    const features: string[] = [];
    
    features.push(`${plan.maxProducts} products`);
    features.push(`${plan.maxStaff} staff members`);
    features.push(`${Math.round(plan.storageLimitMb / 1024)} GB storage`);
    features.push(`${plan.maxOrders} orders/month`);
    
    if (plan.posEnabled) features.push('POS system');
    if (plan.accountingEnabled) features.push('Accounting');
    if (plan.customDomainEnabled) features.push('Custom domain');
    if (plan.apiAccessEnabled) features.push('API access');
    if (plan.dedicatedSupport) features.push('Dedicated support');
    
    // Add custom features from JSON
    if (plan.features) {
      try {
        const customFeatures = JSON.parse(plan.features);
        if (Array.isArray(customFeatures)) {
          features.push(...customFeatures);
        }
      } catch (e) {
        // Ignore parsing errors
      }
    }
    
    return features;
  };

  return (
    <Dialog open={true} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-5xl max-h-[90vh] overflow-y-auto"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl">Your Free Trial Has Ended</DialogTitle>
          <DialogDescription className="text-base">
            Your 7-day free trial has expired. To continue using all features, please select a plan below.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 md:grid-cols-3 py-6">
          {plans.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const price = selectedCycle === 'MONTHLY' ? plan.monthlyPrice : plan.yearlyPrice;
            const features = getFeaturesList(plan);

            return (
              <Card
                key={plan.id}
                className={`relative cursor-pointer transition-all ${
                  isSelected ? 'ring-2 ring-primary shadow-lg' : 'hover:shadow-md'
                }`}
                onClick={() => setSelectedPlan(plan.id)}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge variant="default" className="shadow-sm">
                      {plan.badge}
                    </Badge>
                  </div>
                )}
                
                <CardHeader className="text-center pb-4">
                  <div className="flex justify-center mb-2">
                    {getPlanIcon(plan.tier)}
                  </div>
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <CardDescription>
                    <span className="text-3xl font-bold text-foreground">
                      {formatPrice(price)}
                    </span>
                    <span className="text-muted-foreground">
                      /{selectedCycle === 'MONTHLY' ? 'month' : 'year'}
                    </span>
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-2">
                  {features.slice(0, 8).map((feature, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <Check className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                  {features.length > 8 && (
                    <p className="text-xs text-muted-foreground">
                      +{features.length - 8} more features
                    </p>
                  )}
                </CardContent>

                <CardFooter>
                  <Button
                    variant={isSelected ? 'default' : 'outline'}
                    className="w-full"
                    onClick={() => setSelectedPlan(plan.id)}
                  >
                    {isSelected ? 'Selected' : 'Select Plan'}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-4 py-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedCycle('MONTHLY')}
            className={selectedCycle === 'MONTHLY' ? 'bg-primary/10' : ''}
          >
            Monthly
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedCycle('YEARLY')}
            className={selectedCycle === 'YEARLY' ? 'bg-primary/10' : ''}
          >
            Yearly (Save up to 20%)
          </Button>
        </div>

        <DialogFooter className="flex-row gap-2 justify-between">
          <p className="text-sm text-muted-foreground">
            You can upgrade or downgrade your plan at any time.
          </p>
          <Button
            onClick={handleSelectPlan}
            disabled={!selectedPlan || isLoading}
            size="lg"
          >
            {isLoading ? 'Processing...' : 'Continue with Selected Plan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
