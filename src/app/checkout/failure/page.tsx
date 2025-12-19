/**
 * Checkout Failure Page
 * Displays payment failure information
 */

'use client';

import { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle, ArrowLeft, RefreshCcw } from 'lucide-react';
import Link from 'next/link';

function FailureContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const orderId = searchParams.get('orderId');
  const reason = searchParams.get('reason');
  const message = searchParams.get('message');

  const getErrorMessage = () => {
    if (message) return decodeURIComponent(message);
    
    switch (reason) {
      case 'payment_failed':
        return 'Your payment could not be processed. Please try again or use a different payment method.';
      case 'validation_failed':
        return 'Payment validation failed. Please contact support if you were charged.';
      case 'processing_error':
        return 'An error occurred while processing your payment. Please try again.';
      case 'insufficient_funds':
        return 'Payment declined due to insufficient funds.';
      case 'card_declined':
        return 'Your card was declined. Please try a different payment method.';
      default:
        return 'Payment failed. Please try again or contact support.';
    }
  };

  return (
    <div className="container max-w-2xl py-16">
      <Card className="p-8">
        <div className="text-center space-y-6">
          <div className="flex justify-center">
            <div className="h-20 w-20 rounded-full bg-red-100 flex items-center justify-center">
              <XCircle className="h-12 w-12 text-red-600" />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Payment Failed</h1>
            <p className="text-muted-foreground max-w-md mx-auto">
              {getErrorMessage()}
            </p>
          </div>

          {orderId && (
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Order ID</span>
                <span className="font-mono text-sm">{orderId}</span>
              </div>
            </div>
          )}

          <div className="space-y-2 text-sm text-muted-foreground">
            <p><strong>What happened?</strong></p>
            <p>Your payment was not successful and your order has not been placed.</p>
            <p>No charges have been made to your account.</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button 
              onClick={() => router.back()} 
              className="flex-1"
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
            <Button asChild variant="outline" className="flex-1">
              <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Store
              </Link>
            </Button>
          </div>

          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Need help? Contact our{' '}
              <Link href="/support" className="text-primary hover:underline">
                customer support
              </Link>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function CheckoutFailurePage() {
  return (
    <Suspense fallback={
      <div className="container max-w-2xl py-16">
        <Card className="p-8">
          <div className="text-center">Loading...</div>
        </Card>
      </div>
    }>
      <FailureContent />
    </Suspense>
  );
}
