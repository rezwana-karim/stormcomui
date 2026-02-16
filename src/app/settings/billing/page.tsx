"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CreditCard,
  Loader2,
  Sparkles,
  Calendar,
  Shield,
  Zap,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Plan {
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
  features: string | null;
  badge: string | null;
}

interface DashboardData {
  subscription: {
    id: string;
    storeId: string;
    planId: string;
    status: string;
    billingCycle: string;
    currentPrice: number;
    autoRenew: boolean;
    cancelAtPeriodEnd: boolean;
    currentPeriodEnd: string | null;
    trialEndsAt: string | null;
    failedPaymentCount: number;
    plan: Plan;
  } | null;
  currentPlan: string;
  status: string;
  expiryDate: string | null;
  remainingDays: number;
  isExpiringSoon: boolean;
  featureLimits: {
    maxProducts: number;
    maxStaff: number;
    storageLimitMb: number;
    maxOrders: number;
    posEnabled: boolean;
    accountingEnabled: boolean;
    customDomainEnabled: boolean;
    apiAccessEnabled: boolean;
  };
  usage: {
    productsUsed: number;
    staffUsed: number;
    ordersUsed: number;
  };
}

const TIER_ORDER: Record<string, number> = {
  FREE: 0,
  BASIC: 1,
  PRO: 2,
  ENTERPRISE: 3,
  CUSTOM: 4,
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  TRIAL: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  GRACE_PERIOD: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  PAST_DUE: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  EXPIRED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  SUSPENDED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  CANCELLED: "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-400",
};

function formatPrice(amount: number): string {
  return `৳${amount.toLocaleString("en-BD")}`;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "N/A";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl p-6">
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-3 text-muted-foreground">Loading billing information...</span>
          </div>
        </div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}

function BillingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [upgradeDialog, setUpgradeDialog] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [upgrading, setUpgrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [dashRes, plansRes] = await Promise.all([
        fetch("/api/subscriptions/current"),
        fetch("/api/subscriptions/plans"),
      ]);

      if (dashRes.ok) {
        const dashData = await dashRes.json();
        setDashboard(dashData);
      }

      if (plansRes.ok) {
        const plansData = await plansRes.json();
        setPlans(plansData.plans ?? plansData ?? []);
      }
    } catch {
      setError("Failed to load billing data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle redirect params from SSLCommerz callbacks
  useEffect(() => {
    const upgraded = searchParams.get("upgraded");
    const cancelled = searchParams.get("cancelled");
    const errorParam = searchParams.get("error");

    if (upgraded === "true") {
      setSuccessMessage("Your subscription has been upgraded successfully!");
      fetchData();
      // Clean URL
      router.replace("/settings/billing", { scroll: false });
    } else if (cancelled === "true") {
      setError("Payment was cancelled. Your subscription was not changed.");
      router.replace("/settings/billing", { scroll: false });
    } else if (errorParam) {
      const errorMessages: Record<string, string> = {
        payment_failed: "Payment failed. Please try again.",
        invalid_signature: "Payment verification failed. Contact support.",
        amount_mismatch: "Payment amount mismatch detected. Contact support.",
        validation_failed: "Payment could not be validated. Try again.",
        processing_failed: "An error occurred processing your payment.",
        payment_not_found: "Payment record not found.",
        missing_transaction: "Transaction ID missing from payment callback.",
      };
      setError(errorMessages[errorParam] || "An error occurred.");
      router.replace("/settings/billing", { scroll: false });
    }
  }, [searchParams, fetchData, router]);

  const handleUpgradeClick = (plan: Plan) => {
    setSelectedPlan(plan);
    setUpgradeDialog(true);
    setError(null);
  };

  const handleUpgrade = async () => {
    if (!selectedPlan) return;

    setUpgrading(true);
    setError(null);

    try {
      const res = await fetch("/api/subscriptions/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlan.id,
          billingCycle,
          gateway: "sslcommerz",
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        let errorMessage = "Upgrade failed";
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorMessage;
        } catch {
          console.error('Non-JSON error response:', errorText);
          errorMessage = "Server error. Please try again.";
        }
        setError(errorMessage);
        setUpgrading(false);
        return;
      }

      const data = await res.json();

      // SSLCommerz redirect for payment
      if (data.requiresRedirect && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      // Free plan upgrade (instant)
      if (data.success) {
        setSuccessMessage(`Upgraded to ${selectedPlan.name}!`);
        setUpgradeDialog(false);
        fetchData();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setUpgrading(false);
    }
  };

  const currentTier = dashboard?.subscription?.plan?.tier || "FREE";
  const currentPlanId = dashboard?.subscription?.planId;

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-3 text-muted-foreground">Loading billing information...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Billing & Subscription</h1>
        <p className="mt-1 text-muted-foreground">
          Manage your subscription plan and billing details.
        </p>
      </div>

      {/* Status alerts */}
      {successMessage && (
        <Alert className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20">
          <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Current subscription card */}
      {dashboard?.subscription && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                  Current Plan
                </CardTitle>
                <CardDescription>
                  Your active subscription details
                </CardDescription>
              </div>
              <Badge className={STATUS_COLORS[dashboard.subscription.status] || ""}>
                {dashboard.subscription.status.replace("_", " ")}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-sm text-muted-foreground">Plan</p>
                <p className="text-lg font-semibold">{dashboard.subscription.plan.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Price</p>
                <p className="text-lg font-semibold">
                  {dashboard.subscription.currentPrice === 0
                    ? "Free"
                    : `${formatPrice(dashboard.subscription.currentPrice)}/${dashboard.subscription.billingCycle === "MONTHLY" ? "mo" : "yr"}`}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  {dashboard.subscription.status === "TRIAL"
                    ? "Trial Ends"
                    : "Renews On"}
                </p>
                <p className="text-lg font-semibold">
                  {dashboard.subscription.status === "TRIAL"
                    ? formatDate(dashboard.subscription.trialEndsAt)
                    : formatDate(dashboard.subscription.currentPeriodEnd)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Auto-Renew</p>
                <p className="text-lg font-semibold">
                  {dashboard.subscription.autoRenew ? "Enabled" : "Disabled"}
                </p>
              </div>
            </div>

            {/* Usage stats */}
            <Separator className="my-6" />
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">Resource Usage</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <UsageBar
                label="Products"
                used={dashboard.usage.productsUsed}
                max={dashboard.featureLimits.maxProducts}
              />
              <UsageBar
                label="Staff Members"
                used={dashboard.usage.staffUsed}
                max={dashboard.featureLimits.maxStaff}
              />
              <UsageBar
                label="Orders"
                used={dashboard.usage.ordersUsed}
                max={dashboard.featureLimits.maxOrders}
              />
            </div>

            {/* Expiry warning */}
            {dashboard.isExpiringSoon && dashboard.remainingDays > 0 && (
              <Alert className="mt-4 border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20">
                <AlertCircle className="h-4 w-4 text-yellow-600" aria-hidden="true" />
                <AlertDescription>
                  Your subscription expires in {dashboard.remainingDays} day{dashboard.remainingDays !== 1 ? "s" : ""}.
                  {dashboard.subscription.autoRenew
                    ? " It will auto-renew via SSLCommerz."
                    : " Enable auto-renew or upgrade to avoid interruption."}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Available plans */}
      <div>
        <h2 className="mb-4 text-xl font-semibold">Available Plans</h2>
        <p className="mb-6 text-sm text-muted-foreground">
          Payment is required for all paid plan upgrades. Powered by SSLCommerz.
        </p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" role="list" aria-label="Subscription plans">
          {plans
            .sort((a, b) => (TIER_ORDER[a.tier] ?? 99) - (TIER_ORDER[b.tier] ?? 99))
            .map((plan) => {
              const isCurrent = plan.id === currentPlanId;
              const isUpgrade = (TIER_ORDER[plan.tier] ?? 0) > (TIER_ORDER[currentTier] ?? 0);
              const isDowngrade = (TIER_ORDER[plan.tier] ?? 0) < (TIER_ORDER[currentTier] ?? 0);
              const monthlyPrice = plan.monthlyPrice;
              const yearlyPrice = plan.yearlyPrice;
              const yearlyMonthly = yearlyPrice > 0 ? Math.round(yearlyPrice / 12) : 0;
              const savingsPercent = monthlyPrice > 0
                ? Math.round(((monthlyPrice * 12 - yearlyPrice) / (monthlyPrice * 12)) * 100)
                : 0;

              return (
                <Card
                  key={plan.id}
                  role="listitem"
                  className={`relative flex flex-col ${isCurrent ? "ring-2 ring-primary" : ""}`}
                >
                  {isCurrent && (
                    <div className="absolute -top-3 left-4">
                      <Badge variant="default" className="text-xs">
                        Current Plan
                      </Badge>
                    </div>
                  )}
                  {plan.badge && !isCurrent && (
                    <div className="absolute -top-3 left-4">
                      <Badge variant="secondary" className="text-xs">
                        {plan.badge}
                      </Badge>
                    </div>
                  )}

                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                    <CardDescription>
                      {monthlyPrice === 0 ? (
                        <span className="text-2xl font-bold text-foreground">Free</span>
                      ) : (
                        <div>
                          <span className="text-2xl font-bold text-foreground">
                            {formatPrice(monthlyPrice)}
                          </span>
                          <span className="text-sm text-muted-foreground">/month</span>
                          {savingsPercent > 0 && (
                            <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                              {formatPrice(yearlyMonthly)}/mo yearly (save {savingsPercent}%)
                            </p>
                          )}
                        </div>
                      )}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex-1">
                    <ul className="space-y-2 text-sm" aria-label={`${plan.name} features`}>
                      <PlanFeature icon={<Zap className="h-4 w-4" aria-hidden="true" />}>
                        {plan.maxProducts === -1 ? "Unlimited" : plan.maxProducts} Products
                      </PlanFeature>
                      <PlanFeature icon={<Calendar className="h-4 w-4" aria-hidden="true" />}>
                        {plan.maxOrders === -1 ? "Unlimited" : plan.maxOrders} Orders/mo
                      </PlanFeature>
                      <PlanFeature icon={<Shield className="h-4 w-4" aria-hidden="true" />}>
                        {plan.maxStaff === -1 ? "Unlimited" : plan.maxStaff} Staff Members
                      </PlanFeature>
                      {plan.posEnabled && (
                        <PlanFeature icon={<Check className="h-4 w-4 text-green-500" aria-hidden="true" />}>
                          POS System
                        </PlanFeature>
                      )}
                      {plan.customDomainEnabled && (
                        <PlanFeature icon={<Check className="h-4 w-4 text-green-500" aria-hidden="true" />}>
                          Custom Domain
                        </PlanFeature>
                      )}
                      {plan.apiAccessEnabled && (
                        <PlanFeature icon={<Check className="h-4 w-4 text-green-500" aria-hidden="true" />}>
                          API Access
                        </PlanFeature>
                      )}
                    </ul>
                  </CardContent>

                  <CardFooter>
                    {isCurrent ? (
                      <Button variant="outline" className="w-full" disabled>
                        Current Plan
                      </Button>
                    ) : isUpgrade ? (
                      <Button
                        className="w-full"
                        onClick={() => handleUpgradeClick(plan)}
                      >
                        <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
                        Upgrade
                      </Button>
                    ) : isDowngrade ? (
                      <Button variant="outline" className="w-full" disabled>
                        Downgrade
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => handleUpgradeClick(plan)}
                      >
                        Switch Plan
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              );
            })}
        </div>
      </div>

      {/* Upgrade confirmation dialog */}
      <Dialog open={upgradeDialog} onOpenChange={setUpgradeDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Upgrade to {selectedPlan?.name}
            </DialogTitle>
            <DialogDescription>
              {selectedPlan && selectedPlan.monthlyPrice > 0
                ? "Complete payment via SSLCommerz to activate your new plan. Your plan will auto-upgrade after successful payment."
                : "Switch to this free plan immediately."}
            </DialogDescription>
          </DialogHeader>

          {selectedPlan && selectedPlan.monthlyPrice > 0 && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Billing Cycle</Label>
                <RadioGroup
                  value={billingCycle}
                  onValueChange={(v) => setBillingCycle(v as "MONTHLY" | "YEARLY")}
                  className="mt-2 space-y-2"
                >
                  <div className="flex items-center space-x-3 rounded-lg border p-3">
                    <RadioGroupItem value="MONTHLY" id="monthly" />
                    <Label htmlFor="monthly" className="flex-1 cursor-pointer">
                      <div className="flex items-center justify-between">
                        <span>Monthly</span>
                        <span className="font-semibold">
                          {formatPrice(selectedPlan.monthlyPrice)}/mo
                        </span>
                      </div>
                    </Label>
                  </div>
                  {selectedPlan.yearlyPrice > 0 && (
                    <div className="flex items-center space-x-3 rounded-lg border p-3">
                      <RadioGroupItem value="YEARLY" id="yearly" />
                      <Label htmlFor="yearly" className="flex-1 cursor-pointer">
                        <div className="flex items-center justify-between">
                          <div>
                            <span>Yearly</span>
                            {selectedPlan.monthlyPrice > 0 && (
                              <Badge variant="secondary" className="ml-2 text-xs">
                                Save{" "}
                                {Math.round(
                                  ((selectedPlan.monthlyPrice * 12 - selectedPlan.yearlyPrice) /
                                    (selectedPlan.monthlyPrice * 12)) *
                                    100
                                )}
                                %
                              </Badge>
                            )}
                          </div>
                          <span className="font-semibold">
                            {formatPrice(selectedPlan.yearlyPrice)}/yr
                          </span>
                        </div>
                      </Label>
                    </div>
                  )}
                </RadioGroup>
              </div>

              <Separator />

              <div className="rounded-lg bg-muted/50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Amount to pay</span>
                  <span className="text-lg font-bold">
                    {formatPrice(
                      billingCycle === "MONTHLY"
                        ? selectedPlan.monthlyPrice
                        : selectedPlan.yearlyPrice
                    )}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <CreditCard className="h-3 w-3" aria-hidden="true" />
                  <span>Payment via SSLCommerz (Visa, MasterCard, bKash, Nagad, etc.)</span>
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setUpgradeDialog(false)} disabled={upgrading}>
              Cancel
            </Button>
            <Button onClick={handleUpgrade} disabled={upgrading}>
              {upgrading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Processing...
                </>
              ) : selectedPlan && selectedPlan.monthlyPrice > 0 ? (
                <>
                  <ArrowRight className="mr-2 h-4 w-4" aria-hidden="true" />
                  Pay {formatPrice(
                    billingCycle === "MONTHLY"
                      ? selectedPlan.monthlyPrice
                      : selectedPlan.yearlyPrice
                  )}
                </>
              ) : (
                "Switch Plan"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UsageBar({ label, used, max }: { label: string; used: number; max: number }) {
  const isUnlimited = max === -1;
  const percentage = isUnlimited ? 0 : max > 0 ? Math.min((used / max) * 100, 100) : 0;
  const isNearLimit = !isUnlimited && percentage >= 80;

  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className={isNearLimit ? "font-medium text-orange-600 dark:text-orange-400" : "text-muted-foreground"}>
          {used} / {isUnlimited ? "∞" : max}
        </span>
      </div>
      <div
        className="mt-1 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={isUnlimited ? undefined : max}
        aria-label={`${label}: ${used} of ${isUnlimited ? "unlimited" : max} used`}
      >
        {!isUnlimited && (
          <div
            className={`h-full rounded-full transition-all ${
              isNearLimit ? "bg-orange-500" : "bg-primary"
            }`}
            style={{ width: `${percentage}%` }}
          />
        )}
      </div>
    </div>
  );
}

function PlanFeature({ children, icon }: { children: React.ReactNode; icon: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2 text-muted-foreground">
      {icon}
      <span>{children}</span>
    </li>
  );
}
