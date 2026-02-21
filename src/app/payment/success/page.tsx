"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2 } from "lucide-react";

function PaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [countdown, setCountdown] = useState(3);

  const txnId = searchParams.get("txn");
  const upgraded = searchParams.get("upgraded");

  useEffect(() => {
    // If user is authenticated, redirect to billing after countdown
    if (status === "authenticated" && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }

    if (status === "authenticated" && countdown === 0) {
      router.push(`/settings/billing?upgraded=${upgraded || 'true'}&txn=${txnId || ''}`);
    }
  }, [status, countdown, router, upgraded, txnId]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Verifying payment...</p>
        </div>
      </div>
    );
  }

  if (status === "authenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <CardTitle>Payment Successful!</CardTitle>
            <CardDescription>
              Your subscription has been upgraded successfully.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {txnId && (
              <div className="rounded-lg bg-muted p-3 text-sm">
                <p className="font-medium">Transaction ID:</p>
                <p className="text-muted-foreground font-mono">{txnId}</p>
              </div>
            )}
            <p className="text-center text-sm text-muted-foreground">
              Redirecting to billing page in {countdown} second{countdown !== 1 ? 's' : ''}...
            </p>
            <Button
              onClick={() => router.push(`/settings/billing?upgraded=${upgraded || 'true'}&txn=${txnId || ''}`)}
              className="w-full"
            >
              Go to Billing Now
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // User is not authenticated - show login prompt
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-6 w-6 text-green-600" />
          </div>
          <CardTitle>Payment Successful!</CardTitle>
          <CardDescription>
            Your payment has been processed successfully.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {txnId && (
            <div className="rounded-lg bg-muted p-3 text-sm">
              <p className="font-medium">Transaction ID:</p>
              <p className="text-muted-foreground font-mono">{txnId}</p>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Please sign in to view your updated subscription details.
          </p>
          <Button
            onClick={() => router.push(`/login?callbackUrl=${encodeURIComponent('/settings/billing?upgraded=' + (upgraded || 'true') + '&txn=' + (txnId || ''))}`)}
            className="w-full"
          >
            Sign In to Continue
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Public payment success page
 * Handles post-payment redirect from SSLCommerz without requiring authentication.
 * Once the session is verified, redirects to billing page.
 */
export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Verifying payment...</p>
        </div>
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  );
}
