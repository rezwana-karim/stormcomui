"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle, Loader2 } from "lucide-react";

const ERROR_MESSAGES: Record<string, { title: string; description: string }> = {
  missing_transaction: {
    title: "Missing Transaction",
    description: "No transaction ID was provided by the payment gateway.",
  },
  payment_not_found: {
    title: "Payment Not Found",
    description: "We couldn't find a payment record for this transaction.",
  },
  invalid_signature: {
    title: "Security Verification Failed",
    description: "The payment signature could not be verified.",
  },
  validation_failed: {
    title: "Payment Validation Failed",
    description: "The payment could not be validated with the payment gateway.",
  },
  amount_mismatch: {
    title: "Amount Mismatch",
    description: "The payment amount doesn't match the expected amount.",
  },
  payment_failed: {
    title: "Payment Failed",
    description: "Your payment could not be processed.",
  },
  processing_failed: {
    title: "Processing Error",
    description: "An error occurred while processing your payment.",
  },
};

function PaymentErrorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const reason = searchParams.get("reason") || "processing_failed";
  const txnId = searchParams.get("txn");
  
  const errorInfo = ERROR_MESSAGES[reason] || ERROR_MESSAGES.processing_failed;

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <XCircle className="h-6 w-6 text-red-600" />
          </div>
          <CardTitle className="text-red-600">{errorInfo.title}</CardTitle>
          <CardDescription>{errorInfo.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {txnId && (
            <div className="rounded-lg bg-muted p-3 text-sm">
              <p className="font-medium">Transaction ID:</p>
              <p className="text-muted-foreground font-mono">{txnId}</p>
            </div>
          )}
          <div className="space-y-2">
            <Button
              onClick={() => router.push("/login?callbackUrl=/settings/billing")}
              className="w-full"
              variant="default"
            >
              Go to Billing
            </Button>
            <Button
              onClick={() => router.push("/")}
              className="w-full"
              variant="outline"
            >
              Return Home
            </Button>
          </div>
          <p className="text-xs text-center text-muted-foreground">
            If you believe this is an error, please contact support with your transaction ID.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Public payment error page
 * Displays payment failure details without requiring authentication
 */
export default function PaymentErrorPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    }>
      <PaymentErrorContent />
    </Suspense>
  );
}
