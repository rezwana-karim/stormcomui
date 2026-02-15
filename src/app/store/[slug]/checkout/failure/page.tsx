"use client";

import { useParams, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  XCircle, 
  ArrowLeft, 
  RefreshCcw, 
  CreditCard,
  AlertTriangle,
  HelpCircle,
  Phone
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * Payment failure page for SSLCommerz
 * Displayed when payment fails or is declined
 */
export default function CheckoutFailurePage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const storeSlug = params.slug;
  
  const orderId = searchParams.get("orderId");
  const errorCode = searchParams.get("error") || searchParams.get("error_code");
  const errorMessage = searchParams.get("message") || searchParams.get("error_message");
  const transactionId = searchParams.get("tran_id");

  // Common error messages mapping
  const getErrorDetails = (code: string | null) => {
    const errorMap: Record<string, { title: string; description: string; suggestion: string }> = {
      "DECLINED": {
        title: "Payment Declined",
        description: "Your bank declined this transaction.",
        suggestion: "Please try a different payment method or contact your bank.",
      },
      "INSUFFICIENT_FUNDS": {
        title: "Insufficient Funds",
        description: "Your account does not have sufficient balance.",
        suggestion: "Please ensure adequate funds and try again.",
      },
      "CARD_EXPIRED": {
        title: "Card Expired",
        description: "The card you used has expired.",
        suggestion: "Please use a valid card with a future expiry date.",
      },
      "INVALID_CARD": {
        title: "Invalid Card",
        description: "The card details provided are incorrect.",
        suggestion: "Please verify your card number, expiry date, and CVV.",
      },
      "TIMEOUT": {
        title: "Session Timeout",
        description: "Your payment session has expired.",
        suggestion: "Please start a new checkout session.",
      },
      "NETWORK_ERROR": {
        title: "Network Error",
        description: "A network error occurred during payment.",
        suggestion: "Please check your internet connection and try again.",
      },
      "RISK_DECLINED": {
        title: "Security Check Failed",
        description: "This transaction was flagged by our security system.",
        suggestion: "Please contact support if you believe this is an error.",
      },
      "DEFAULT": {
        title: "Payment Failed",
        description: "We were unable to process your payment.",
        suggestion: "Please try again or use a different payment method.",
      },
    };

    const normalizedCode = code?.toUpperCase().replace(/[- ]/g, "_") || "DEFAULT";
    return errorMap[normalizedCode] || errorMap["DEFAULT"];
  };

  const errorDetails = getErrorDetails(errorCode);

  const handleRetryPayment = () => {
    if (orderId) {
      // Navigate back to checkout with existing order
      router.push(`/store/${storeSlug}/checkout?retry=${orderId}`);
    } else {
      // Navigate to cart to start fresh
      router.push(`/store/${storeSlug}/cart`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50/50 to-background py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Failure Header */}
        <Card className="border-red-200">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-20 h-20 rounded-full bg-red-100 flex items-center justify-center">
              <XCircle className="h-10 w-10 text-red-600" />
            </div>
            <div>
              <CardTitle className="text-2xl text-red-800">{errorDetails.title}</CardTitle>
              <CardDescription className="text-base mt-2">
                {errorDetails.description}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Error Details */}
            <Alert variant="destructive" className="bg-red-50 border-red-200">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>What happened?</AlertTitle>
              <AlertDescription className="mt-2">
                {errorMessage || errorDetails.description}
              </AlertDescription>
            </Alert>

            {/* Transaction Reference */}
            {(transactionId || orderId) && (
              <div className="bg-muted p-4 rounded-lg space-y-2">
                {transactionId && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Transaction ID</span>
                    <span className="font-mono">{transactionId}</span>
                  </div>
                )}
                {orderId && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Order Reference</span>
                    <span className="font-mono">{orderId.slice(0, 8).toUpperCase()}</span>
                  </div>
                )}
              </div>
            )}

            {/* Suggestion */}
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg">
              <div className="flex gap-3">
                <HelpCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800">Suggested Action</p>
                  <p className="text-sm text-amber-700 mt-1">
                    {errorDetails.suggestion}
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-4">
              <Button 
                onClick={handleRetryPayment} 
                className="w-full"
                size="lg"
              >
                <RefreshCcw className="mr-2 h-4 w-4" />
                Try Again
              </Button>
              
              <Button variant="outline" asChild className="w-full" size="lg">
                <Link href={`/store/${storeSlug}/checkout`}>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Use Different Payment Method
                </Link>
              </Button>

              <Button variant="ghost" asChild className="w-full">
                <Link href={`/store/${storeSlug}/cart`}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Return to Cart
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Common Issues */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Common Payment Issues</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4">
              <div className="flex gap-3">
                <CreditCard className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Card Issues</p>
                  <p className="text-xs text-muted-foreground">
                    Verify card details, expiry date, and ensure the card is enabled for online transactions
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <AlertTriangle className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Bank Restrictions</p>
                  <p className="text-xs text-muted-foreground">
                    Some banks require you to enable international/online transactions
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <RefreshCcw className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Session Timeout</p>
                  <p className="text-xs text-muted-foreground">
                    Complete payment within 20 minutes of starting checkout
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Support Footer */}
        <div className="text-center py-4 space-y-2">
          <p className="text-sm text-muted-foreground">
            Still having trouble? Our support team can help.
          </p>
          <Button variant="link" asChild className="text-primary">
            <Link href={`/store/${storeSlug}/contact`}>
              <Phone className="mr-2 h-4 w-4" />
              Contact Support
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
